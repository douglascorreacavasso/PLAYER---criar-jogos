"""R8 separate native Linux ISA proof and official emulator package inventory.
No Android guest, no ADB, no APK or network. Run with explicit verified tools.
"""
import argparse,hashlib,json,os,platform,struct,subprocess,tempfile,zipfile
from pathlib import Path

def sha(path,algorithm='sha256'):
    with path.open('rb') as f:return hashlib.file_digest(f,algorithm).hexdigest()

def make_elf(path,wide,a,b):
    ident=b'\x7fELF'+bytes([2 if wide else 1,1,1,0])+bytes(8)
    off=256;base=0x400000 if wide else 0x10000
    if wide:
        ins=[0xD2800000|(a<<5),0xD2800001|(b<<5),0x8B010000,0xD2800BA8,0xD4000001]
        eh=struct.pack('<16sHHIQQQIHHHHHH',ident,2,183,1,base+off,64,0,0,64,56,1,0,0,0)
        ph=struct.pack('<IIQQQQQQ',1,5,0,base,base,off+len(ins)*4,off+len(ins)*4,4096)
    else:
        ins=[0xE3A00000|a,0xE3A01000|b,0xE0800001,0xE3A07001,0xEF000000]
        eh=struct.pack('<16sHHIIIIIHHHHHH',ident,2,40,1,base+off,52,0,0x05000000,52,32,1,0,0,0)
        ph=struct.pack('<IIIIIIII',1,0,base,base,off+len(ins)*4,off+len(ins)*4,5,4096)
    payload=(eh+ph).ljust(off,b'\0')+struct.pack('<'+'I'*len(ins),*ins)
    path.write_bytes(payload);path.chmod(0o700)
    return hashlib.sha256(payload).hexdigest()

def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('--qemu-dir',type=Path,required=True)
    p.add_argument('--emulator-zip',type=Path,required=True)
    p.add_argument('--report',type=Path)
    args=p.parse_args()
    qemu=args.qemu_dir.resolve()
    q64=qemu/'qemu-aarch64';q32=qemu/'qemu-arm'
    for q in (q64,q32):
        if not q.is_file():raise SystemExit('Explicit QEMU user binary missing')
    check=[]
    def record(name,passed,**meta):
        check.append({'name':name,'pass':bool(passed),**meta})
        if not passed:raise RuntimeError(name)
    with zipfile.ZipFile(args.emulator_zip) as z:
        p=z.read('emulator/source.properties').decode('utf8')
        engines=sorted(x for x in z.namelist() if '/qemu/' in x and '/qemu-system-' in x and not x.endswith('/'))
        marker=b"System image must match the host architecture."
        launcher=z.read('emulator/emulator')
        record('official-launcher-host-architecture-message',marker in launcher)
        record('ARM-engine-presence-does-not-prove-launch-policy',any('qemu-system-aarch64' in x for x in engines))
    record('known-official-emulator-archive-sha256',sha(args.emulator_zip)=='a4405349d8a9c52136ab7861e5331dc40e85574bd91cb8889a298a2ff4c52e26')
    with tempfile.TemporaryDirectory(prefix='player-r8-own-elf-') as temp:
        root=Path(temp);fixtures={}
        for name,tool,wide,cpu in [('arm64',q64,True,'cortex-a53'),('armv7',q32,False,'cortex-a15')]:
            for index,(a,b) in enumerate([(17,25),(1,9),(255,2)]):
                f=root/(name+'-'+str(index));digest=make_elf(f,wide,a,b)
                result=subprocess.run([str(tool),'-cpu',cpu,str(f)],stdin=subprocess.DEVNULL,capture_output=True,timeout=5)
                record(name+'-add-'+str(index),result.returncode==(a+b)%256,expected=(a+b)%256,observed=result.returncode,elf_sha256=digest)
                fixtures[(name,index)]=f
        for tool,name,other in [(q64,'arm64','armv7'),(q32,'armv7','arm64')]:
            result=subprocess.run([str(tool),str(fixtures[(other,0)])],stdin=subprocess.DEVNULL,capture_output=True,timeout=5)
            record(name+'-reject-wrong-ELF-ISA',result.returncode!=42 and b'ELF' in result.stderr,observed=result.returncode,stderr=result.stderr.decode(errors='replace').replace(str(fixtures[(other,0)]),'<fixture>').strip()[-200:])
    result={'schema':'player.arm.r8.isa-proof/1','checks':check,'passed':sum(x['pass'] for x in check),'total':len(check),
            'host':platform.machine(),'kvm_exists':Path('/dev/kvm').exists(),
            'emulator':{'archive_sha1':sha(args.emulator_zip,'sha1'),'archive_sha256':sha(args.emulator_zip),'properties':p,'engine_entries':engines},
            'qemu_versions':{q.name:subprocess.run([str(q),'--version'],capture_output=True,text=True,timeout=5).stdout.splitlines()[0] for q in (q64,q32)},
            'qemu_binary_sha256':{q.name:sha(q) for q in (q64,q32)},
            'claim':'Linux user-mode arithmetic fixture only. No Android boot, app, package installation, ADB or performance validation.',
            'android_booted':False,'adb_called':False,'apk_installed':False,'fixture_deleted':True}
    output=json.dumps(result,ensure_ascii=False,indent=2)
    if args.report:args.report.write_text(output,encoding='utf8')
    print(output)
if __name__=='__main__':main()
