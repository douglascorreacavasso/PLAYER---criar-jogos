"""Real-tool R7 proof; requires explicit official SDK, never installs or launches an Android."""
import argparse,hashlib,http.client,io,json,os,struct,subprocess,sys,tempfile,threading,zipfile
from pathlib import Path
HERE=Path(__file__).resolve().parent
sys.path.insert(0,str(HERE.parent))
from managed_android import ManagedController
from runtime_server import LocalRuntime,API
from android_bundle_audit import signer_set

PACKAGE='org.player.fixture.r7'
def run(args):
    r=subprocess.run([str(a) for a in args],stdin=subprocess.DEVNULL,stdout=subprocess.PIPE,stderr=subprocess.PIPE,text=True,timeout=30)
    if r.returncode:raise RuntimeError(f'{Path(args[0]).name} exit {r.returncode}: {r.stderr[-1200:]}')
    return r.stdout

def simple_elf_object(path,abi):
    """Four-byte, return-only own fixture function. Not an Android application or runtime proof."""
    wide=abi=='arm64-v8a';bits=64 if wide else 32
    ident=b'\x7fELF'+bytes([2 if wide else 1,1,1,0])+bytes(8)
    text=b'\xc0\x03\x5f\xd6' if wide else b'\x1e\xff\x2f\xe1'
    ehsize,shsize,symsize=(64,64,24) if wide else (52,40,16)
    names=b'\0.text\0.symtab\0.strtab\0.shstrtab\0';strings=b'\0player_r7_fixture\0'
    sym=struct.pack('<IBBHQQ',1,0x12,0,1,0,4) if wide else struct.pack('<IIIBBH',1,0,4,0x12,0,1)
    data=bytearray(ehsize);sections=[]
    def add(name,typ,flags,payload,align=1,link=0,info=0,entsize=0):
        data.extend(b'\0'*((-len(data))%align));off=len(data);data.extend(payload)
        fmt='<IIQQQQIIQQ' if wide else '<IIIIIIIIII'
        sections.append(struct.pack(fmt,names.index(name.encode()),typ,flags,0,off,len(payload),link,info,align,entsize))
    add('.text',1,6,text,4)
    add('.symtab',2,0,bytes(symsize)+sym,8 if wide else 4,3,1,symsize)
    add('.strtab',3,0,strings);add('.shstrtab',3,0,names)
    data.extend(b'\0'*((-len(data))%(8 if wide else 4)));shoff=len(data)
    data.extend(bytes(shsize));data.extend(b''.join(sections))
    if wide:hdr=struct.pack('<16sHHIQQQIHHHHHH',ident,1,183,1,0,0,shoff,0,ehsize,0,0,shsize,5,4)
    else:hdr=struct.pack('<16sHHIIIIIHHHHHH',ident,1,40,1,0,0,shoff,0x05000000,ehsize,0,0,shsize,5,4)
    data[:ehsize]=hdr;path.write_bytes(data)

def make_manifest(split='',abi='',version=7,package=PACKAGE):
    attrs=f' split="{split}"' if split else ''
    deps=''
    if split=='feature':attrs+=' android:isFeatureSplit="true"'
    if abi:attrs+=' configForSplit="feature"';deps='<uses-split android:name="feature"/>'
    return f'''<manifest xmlns:android="http://schemas.android.com/apk/res/android" package="{package}" android:versionCode="{version}" android:versionName="7.0"{attrs}><uses-sdk android:minSdkVersion="28" android:targetSdkVersion="35"/>{deps}<application android:hasCode="false" android:label="PLAYER R7 own fixture"/></manifest>'''

def package_zip(parts):
    b=io.BytesIO()
    with zipfile.ZipFile(b,'w',zipfile.ZIP_DEFLATED) as z:
        for p in parts:z.write(p,p.name)
    return b.getvalue()

def main():
    p=argparse.ArgumentParser(description=__doc__);p.add_argument('--sdk',required=True,type=Path);p.add_argument('--report',type=Path);a=p.parse_args()
    sdk=a.sdk.resolve();bt=sdk/'build-tools/36.0.0';androidjar=sdk/'platforms/android-35/android.jar';an=sdk/'cmdline-tools/19.0/bin/apkanalyzer'
    for file in (bt/'aapt2',bt/'apksigner',bt/'zipalign',bt/'lld-bin/lld',androidjar,an):
        if not file.is_file():raise SystemExit('Explicit official SDK tooling missing')
    checks=[];proof={}
    def check(name,value):
        checks.append({'name':name,'pass':bool(value)})
        if not value:raise AssertionError(name)
    with tempfile.TemporaryDirectory(prefix='player-r7-real-') as td:
        root=Path(td);key=root/'fixture.jks';key2=root/'alternate.jks'
        for k in (key,key2):run(['keytool','-genkeypair','-storetype','PKCS12','-keystore',k,'-storepass','fixture-only-r7','-keypass','fixture-only-r7','-alias','fixture','-keyalg','RSA','-keysize','2048','-validity','30','-dname','CN=PLAYER R7 disposable fixture'])
        def signed(name,key=key,split='',abi='',version=7,package=PACKAGE):
            manifest=root/(name+'.xml');manifest.write_text(make_manifest(split,abi,version,package))
            raw=root/(name+'.raw.apk');aligned=root/(name+'.aligned.apk');final=root/(name+'.apk')
            run([bt/'aapt2','link','--manifest',manifest,'-I',androidjar,'-o',raw])
            if abi:
                obj=root/(name+'.o');so=root/(name+'.so');simple_elf_object(obj,abi)
                run([bt/'lld-bin/lld','-flavor','gnu','-m','aarch64linux' if abi=='arm64-v8a' else 'armelf_linux_eabi','-shared','-soname','libplayer_fixture.so','-o',so,obj])
                h=so.read_bytes();check('real-ELF-'+name,h[:4]==b'\x7fELF' and struct.unpack_from('<H',h,16)[0]==3 and struct.unpack_from('<H',h,18)[0]==(183 if abi=='arm64-v8a' else 40))
                proof[name+'_elf_sha256']=hashlib.sha256(h).hexdigest()
                with zipfile.ZipFile(raw,'a',zipfile.ZIP_STORED) as z:z.write(so,'lib/'+abi+'/libplayer_fixture.so')
            run([bt/'zipalign','-P','16','-f','4',raw,aligned])
            run([bt/'apksigner','sign','--ks',key,'--ks-pass','pass:fixture-only-r7','--key-pass','pass:fixture-only-r7','--out',final,aligned])
            run([bt/'apksigner','verify','--print-certs',final])
            return final
        base=signed('base');feature=signed('feature',split='feature')
        arm64=signed('arm64',split='feature.config.arm64_v8a',abi='arm64-v8a')
        armv7=signed('armv7',split='feature.config.armeabi_v7a',abi='armeabi-v7a')
        alt=signed('alt',key2,split='feature')
        ver=signed('wrong-version',split='feature',version=8)
        other=signed('wrong-package',package='org.player.other.fixture')
        pin=signer_set(run([bt/'apksigner','verify','--print-certs',base]))[0]
        proof['fixture_certificate_sha256']=pin
        proof['fixture_apk_sha256']={f.name:hashlib.sha256(f.read_bytes()).hexdigest() for f in (base,feature,arm64,armv7,alt,ver,other)}
        bad=root/'tampered.apk'
        with zipfile.ZipFile(base) as src,zipfile.ZipFile(bad,'w',zipfile.ZIP_DEFLATED) as dst:
            for i in src.infolist():dst.writestr(i.filename,src.read(i)+b'R7-tamper' if i.filename=='AndroidManifest.xml' else src.read(i))
        # Signature check independently demonstrates tampering; signed source remains unchanged.
        q=subprocess.run([str(bt/'apksigner'),'verify',str(bad)],capture_output=True,text=True);check('tampered-rejected-by-native-verifier',q.returncode!=0)
        runtime=ManagedController(str(root/'player-cache'),str(sdk),'r7-proof')
        server=LocalRuntime(runtime,0,token='r7-loopback-disposable-fixture')
        thread=threading.Thread(target=server.serve_forever,daemon=True);thread.start()
        def request(blob,kind='apks',expected=pin):
            h={'Authorization':'Bearer r7-loopback-disposable-fixture','Content-Type':'application/octet-stream','X-APK-Kind':kind,'X-APK-Package':PACKAGE,'X-APK-SHA256':hashlib.sha256(blob).hexdigest(),'X-APK-Authorization':'own-or-authorized','X-APK-Signers':expected}
            c=http.client.HTTPConnection('127.0.0.1',server.server_port,timeout=90)
            try:c.request('POST',API+'bundle-audit',body=blob,headers=h);r=c.getresponse();return r.status,json.loads(r.read())
            finally:c.close()
        try:
            code,single=request(base.read_bytes(),'apk');check('actual-signed-apk-http',code==200 and single['publisher_pins_matched'] and single['state']=='audited-not-installed')
            code,multi=request(package_zip([base,feature,arm64,armv7]));check('actual-signed-four-part-bundle-http',code==200 and len(multi['parts'])==4)
            check('real-cert-pins-equal',all(p['signers']==[pin] for p in multi['parts']))
            check('real-binary-manifest-version',all(p['version']=='0:7' for p in multi['parts']))
            check('real-min-sdk',multi['selection']['min_sdk']==28)
            check('mutually-exclusive-ABI-detected',multi['selection']['state']=='abi-split-selection-required')
            props=multi['feature_abi_selection']['proposals'];check('two-real-explicit-proposals',len(props)==2)
            by={p['abi']:p for p in props}
            for abi,otherabi in [('arm64-v8a','armeabi-v7a'),('armeabi-v7a','arm64-v8a')]:
                check('select-'+abi,set(by[abi]['include'])=={'','feature','feature.config.'+abi.replace('-','_')} and by[abi]['exclude']==['feature.config.'+otherabi.replace('-','_')])
            check('image-availability-not-fabricated',runtime.sdk.image() is None and not runtime.active)
            for label,data,err,kind,expected in [
                ('native-missing-explicit-feature',package_zip([base,arm64]),'missing-or-cyclic-split-dependency','apks',pin),
                ('native-mismatched-signer',package_zip([base,alt]),'split-signer-mismatch','apks',''),
                ('native-mismatched-version',package_zip([base,ver]),'split-version-mismatch','apks',pin),
                ('native-mismatched-package',other.read_bytes(),'package-mismatch','apk',pin),
                ('native-wrong-publisher-pin',base.read_bytes(),'expected-signer-mismatch','apk','b'*64),
                ('native-tamper',bad.read_bytes(),'sdk-manifest-or-signature-verification-failed','apk',pin)]:
                status,receipt=request(data,kind,expected);check(label,status==422 and receipt['error']==err)
            proof['real_bundle_sha256']=hashlib.sha256(package_zip([base,feature,arm64,armv7])).hexdigest()
            proof['part_metadata']=multi['parts'];proof['selection']=multi['feature_abi_selection']
            check('temporary-cache-not-retained',not runtime.sdk.root.exists() and not runtime.active and multi['temporary_cache_retained'] is False)
        finally:server.shutdown();server.server_close();thread.join()
    result={'schema':'player.android.real-sdk-proof/1','checks':checks,'passed':sum(x['pass'] for x in checks),'total':len(checks),'proof':proof,'booted':False,'adb_called':False,'commercial_apps':0,'temporary_fixture_deleted':True,'native_sdk':{'aapt2':run([bt/'aapt2','version']).strip(),'apksigner':run([bt/'apksigner','version']).strip()}}
    text=json.dumps(result,ensure_ascii=False,indent=2)
    if a.report:a.report.write_text(text,encoding='utf8')
    print(text)
if __name__=='__main__':main()
