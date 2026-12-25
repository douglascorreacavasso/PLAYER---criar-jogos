"""PLAYER R6: bounded offline package/bundle audit, never installs or boots Android."""
import hashlib, re, stat, tempfile, zipfile
from pathlib import Path
from xml.etree import ElementTree as ET
from android_runtime import Guard, MAX_APK, SCHEMA

MAX_UPLOAD=256*1024*1024
MAX_EXPANDED=512*1024*1024
MAX_SPLITS=32
ABIS=('x86_64','x86','arm64-v8a','armeabi-v7a')
HEX=re.compile(r'[a-f0-9]{64}\Z')
ID=re.compile(r'[A-Za-z][A-Za-z0-9_]*(?:\.[A-Za-z][A-Za-z0-9_]*)+\Z')
SPLIT=re.compile(r'[A-Za-z0-9_.-]{1,120}\Z')
ANDROID='{http://schemas.android.com/apk/res/android}'

def check(ok,msg):
    if not ok: raise Guard(msg)

def entries(z,limit):
    out={}; total=0
    check(len(z.infolist())<=limit,'zip-too-many-entries')
    for i in z.infolist():
        n=i.filename; clean=n.rstrip('/')
        parts=clean.split('/')
        check(bool(clean) and len(n)<=512 and all(re.fullmatch(r'[A-Za-z0-9_.+@ -]+',p) and p not in ('.','..') for p in parts),'zip-invalid-path')
        key=clean.casefold()
        check(key not in out,'zip-duplicate-entry')
        mode=(i.external_attr>>16)&0o170000
        check(mode in (0,stat.S_IFREG,stat.S_IFDIR) and not(i.flag_bits&1),'zip-special-or-encrypted-entry')
        check(i.compress_type in (zipfile.ZIP_STORED,zipfile.ZIP_DEFLATED),'zip-compression-unsupported')
        total+=i.file_size
        check(total<=MAX_EXPANDED,'zip-expanded-size-limit')
        out[key]=i
    return list(out.values())

def copy_exact(src,target,n,limit):
    check(0<n<=limit,'file-size-limit')
    h=hashlib.sha256()
    with target.open('wb') as f:
        left=n
        while left:
            b=src.read(min(left,65536))
            check(bool(b),'truncated-package')
            f.write(b);h.update(b);left-=len(b)
    return h.hexdigest()

def apk_structure(path,remaining):
    with zipfile.ZipFile(path) as z:
        es=entries(z,12000)
        expanded=sum(i.file_size for i in es)
        check(expanded<=remaining,'nested-zip-expanded-size-limit')
        check(sum(i.filename=='AndroidManifest.xml' and not i.is_dir() for i in es)==1,'apk-manifest-required')
        abis=set()
        for i in es:
            p=i.filename.split('/')
            if p[0]=='lib' and not i.is_dir():
                check(len(p)==3 and p[2].endswith('.so') and p[1] in ABIS,'apk-native-layout-unsupported')
                abis.add(p[1])
        # The native verifier validates APK signing data. ZIP CRC is checked as well.
        check(z.testzip() is None,'apk-crc-failure')
        return sorted(abis),expanded

def parse_manifest(xml):
    check(isinstance(xml,str) and 0<len(xml)<=2*1024*1024 and '<!DOCTYPE' not in xml.upper() and '<!ENTITY' not in xml.upper(),'manifest-invalid')
    m=ET.fromstring(xml)
    check(m.tag=='manifest','manifest-invalid')
    p=m.get('package',''); s=m.get('split','')
    v=m.get(ANDROID+'versionCode',''); major=m.get(ANDROID+'versionCodeMajor','0')
    check(ID.fullmatch(p) and (not s or SPLIT.fullmatch(s)) and re.fullmatch(r'[0-9]{1,10}',v) and re.fullmatch(r'[0-9]{1,10}',major),'manifest-identity-invalid')
    u=m.find('uses-sdk'); minimum=u.get(ANDROID+'minSdkVersion','1') if u is not None else '1'
    check(re.fullmatch(r'[0-9]{1,3}',minimum) and int(minimum)>0,'manifest-sdk-unsupported')
    deps=[x.get(ANDROID+'name','') for x in m.findall('uses-split')]
    cfg=m.get('configForSplit',m.get(ANDROID+'configForSplit',''))
    if cfg: deps.append(cfg)
    check(all(SPLIT.fullmatch(x) for x in deps),'manifest-dependency-invalid')
    required=m.get(ANDROID+'isSplitRequired',m.get('isSplitRequired','false'))=='true'
    required|=any(x.get(ANDROID+'name')=='com.android.vending.splits.required' and x.get(ANDROID+'value')=='true' for x in m.findall('./application/meta-data'))
    application=m.find('application')
    feature=m.get(ANDROID+'isFeatureSplit',m.get('isFeatureSplit','false'))=='true'
    has_code=application.get(ANDROID+'hasCode','true')!='false' if application is not None else True
    return {'config_for_split':cfg,'is_feature':feature,'has_code':has_code,'package':p,'split':s,'version':f'{int(major)}:{int(v)}','min_sdk':int(minimum),'dependencies':sorted(set(deps)),'split_required':required}

def signer_set(output):
    check(isinstance(output,str) and len(output)<=262144,'signature-output-invalid')
    pins=[]
    for line in output.splitlines():
        m=re.fullmatch(r'Signer #[0-9]+ certificate SHA-256 digest: ([a-fA-F0-9]{64})',line.strip())
        if m: pins.append(m[1].lower())
    check(pins and len(pins)==len(set(pins)),'signature-digest-missing-or-ambiguous')
    return sorted(pins)

class SdkInspector:
    def __init__(self,sdk):
        self.manifest=sdk.tool('apkanalyzer');self.signature=sdk.tool('apksigner')
        check(self.manifest and self.signature,'sdk-apkanalyzer-and-apksigner-required')
        self.sdk=sdk
    def __call__(self,path):
        def run(args):
            r=self.sdk.native.run(args,env=self.sdk.baseenv(),timeout=30)
            check(r.returncode==0,'sdk-manifest-or-signature-verification-failed')
            return r.stdout
        metadata=parse_manifest(run([self.manifest,'manifest','print',str(path)]))
        metadata['signers']=signer_set(run([self.signature,'verify','--print-certs',str(path)]))
        return metadata

def plan(parts,host,inventory):
    native=[set(p['abis']) for p in parts if p['abis']]
    common=set.intersection(*native) if native else set(ABIS)
    eligible=[]
    min_sdk=max(p['min_sdk'] for p in parts)
    for abi in ABIS:
        if abi not in common: continue
        apis=sorted({int(i['api']) for i in inventory if i['abi']==abi and int(i['api'])>=min_sdk},reverse=True)
        eligible.append({'abi':abi,'matching_images':apis,'host_isa_matches':abi==host,
                         'state':'image-present-not-boot-tested' if apis else 'matching-image-not-found'})
    return {'common_conventional_abis':sorted(common),'native_library_parts':len(native),
            'min_sdk':min_sdk,'backends':eligible,
            'state':'abi-split-selection-required' if native and not common else 'planning-only',
            'host_abi':host,'cross_isa':'not-validated-no-proprietary-translation',
            'limits':'Conventional lib paths only; no proof of install, boot, transitive delivery modules or runtime compatibility.'}

def audit(stream,n,kind,pkg,digest,rights,pins,inspect,host,inventory):
    check(kind in ('apk','apkm','xapk','apks'),'bundle-kind-unsupported')
    check(ID.fullmatch(pkg or '') and HEX.fullmatch(digest or '') and rights=='own-or-authorized','bundle-identity-or-authorization-invalid')
    expected=sorted(set((pins or '').lower().split(','))) if pins else []
    check(all(HEX.fullmatch(x) for x in expected),'invalid-expected-signer-pins')
    limit=MAX_APK if kind=='apk' else MAX_UPLOAD
    try:
        with tempfile.TemporaryDirectory(prefix='player-bundle-audit-') as td:
            root=Path(td); outer=root/'input'
            check(copy_exact(stream,outer,n,limit)==digest,'bundle-sha-mismatch')
            files=[]
            if kind=='apk':
                dst=root/'part-0.apk';outer.rename(dst);files=[(dst,digest)]
            else:
                with zipfile.ZipFile(outer) as z:
                    for i in entries(z,256):
                        if i.is_dir():continue
                        low=i.filename.lower()
                        if low.endswith('.apk'):
                            check(len(files)<MAX_SPLITS,'too-many-apk-parts')
                            dst=root/f'part-{len(files)}.apk'
                            with z.open(i) as f: h=copy_exact(f,dst,i.file_size,MAX_APK)
                            files.append((dst,h))
                        elif low in ('manifest.json','info.json','toc.pb','icon.png') and i.file_size<=1024*1024:
                            with z.open(i) as f: f.read()
                        else: raise Guard('unsupported-bundle-member-or-external-assets')
            check(bool(files),'no-apk-parts')
            parts=[]; remaining=MAX_EXPANDED
            for file,h in files:
                abi,expanded=apk_structure(file,remaining);remaining-=expanded;m=inspect(file)
                check(m['package']==pkg,'package-mismatch')
                check(bool(m['signers']) and all(HEX.fullmatch(s) for s in m['signers']),'signature-digest-missing-or-ambiguous')
                m['abis']=abi;m['sha256']=h;parts.append(m)
            by={p['split']:p for p in parts}
            check(len(by)==len(parts) and '' in by,'base-or-duplicate-split-invalid')
            base=by['']
            check(kind!='apk' or len(parts)==1,'single-apk-invalid')
            check(not base['split_required'] or len(parts)>1,'required-splits-missing')
            for p in parts:
                check(p['version']==base['version'],'split-version-mismatch')
                check(sorted(p['signers'])==sorted(base['signers']),'split-signer-mismatch')
                check(not expected or sorted(p['signers'])==expected,'expected-signer-mismatch')
            done=set()
            def visit(name,active):
                check(name in by and name not in active,'missing-or-cyclic-split-dependency')
                if name in done:return
                for dep in by[name]['dependencies']:visit(dep,active|{name})
                done.add(name)
            for name in by:visit(name,set())
            from android_split_selection import alternatives
            return {'feature_abi_selection':alternatives(parts),'schema':SCHEMA,'state':'audited-not-installed','kind':kind,'sha256':digest,
                    'package':pkg,'parts':parts,'publisher_pins_matched':bool(expected),
                    'selection':plan(parts,host,inventory),'temporary_cache_retained':False,
                    'notice':'Verified signatures do not identify publisher without independent pins. Explicit manifest dependencies only; no ADB install, no device launch.'}
    except (zipfile.BadZipFile,ET.ParseError,RuntimeError,UnicodeError,KeyError,TypeError,ValueError,IndexError):
        raise Guard('malformed-package-or-manifest') from None
