"""PLAYER R10: read-only hosted ARM64 infrastructure check, never boot/install."""
import errno, fcntl, hashlib, json, os, pathlib, platform, shutil, stat, subprocess, urllib.request, urllib.parse, xml.etree.ElementTree as ET
OUT=pathlib.Path("r10-receipt.json")
PINS=[["experiencias/player-android-real-sdk-r7/README.md","d922c38cf80e475d1bf3586c2174794a0307c403"],["experiencias/player-android-real-sdk-r7/proof-summary.json","ad17df723cc98694de5f3d111eb9c1f7001ee71c"],["experiencias/player-arm-isa-r8/README.md","94cb89a5bb6b8f25f080b1969a6a8493c3a54de3"],["experiencias/player-arm-vm-planning-r9/README.md","d04ffc2b0a3a4f133d8fc5711dee539169f13b1b"],["experiencias/player-arm-isa-r8/proof.json","c4d6640bbfa67d8911ae262ea1378a7509151a64"]]
BASE="https://dl.google.com/android/repository/"
LIMIT=8*1024*1024
def local(x):return x.split("}")[-1]
def descendants(node,tag):return [c for c in node.iter() if local(c.tag)==tag]
def child(node,name,default=None):
    found=next((c for c in node if local(c.tag)==name),None)
    return found.text if found is not None else default
def hosts(p):
    rows=[]
    for a in descendants(p,"archive"):
        complete=next(iter(descendants(a,"complete")),None)
        if complete is None:continue
        url=child(complete,"url","")
        sha=next(iter(descendants(complete,"checksum")),None)
        rows.append({"host_os":child(a,"host-os"),"host_arch":child(a,"host-arch"),"host_bits":child(a,"host-bits"),"jvm_bits":child(a,"jvm-bits"),"url":url,"size":child(complete,"size"),"checksum":sha.text if sha is not None else None,"checksum_type":sha.get("type") if sha is not None else None})
    return rows
def revision(p):
    r=next(iter(descendants(p,"revision")),None)
    return '.'.join(str(child(r,k,"0")) for k in ("major","minor","micro","preview")) if r is not None else None
def retrieve(path):
    u=BASE+path
    try:
        with urllib.request.urlopen(u,timeout=30) as f:
            if urllib.parse.urlparse(f.geturl()).hostname!="dl.google.com":raise RuntimeError("unexpected-final-host")
            b=f.read(LIMIT+1)
        if len(b)>LIMIT:raise RuntimeError("metadata exceeds limit")
        root=ET.fromstring(b);packages=[]
        for p in descendants(root,"remotePackage"):
            name=p.get("path","")
            if name in ("emulator","platform-tools") or (path.startswith("sys-img") and name in ("system-images;android-35;default;arm64-v8a","system-images;android-28;default;arm64-v8a","system-images;android-24;default;armeabi-v7a")):
                packages.append({"path":name,"revision":revision(p),"archives":hosts(p)})
        return {"url":u,"ok":True,"bytes":len(b),"sha256":hashlib.sha256(b).hexdigest(),"packages":packages}
    except Exception as e:return {"url":u,"ok":False,"error":str(e)[:200]}
def device(name):
    p=pathlib.Path(name); r={"exists":p.exists(),"readable":os.access(p,os.R_OK),"writable":os.access(p,os.W_OK)}
    if r["exists"]:
        s=p.stat();r.update({"char_device":stat.S_ISCHR(s.st_mode),"mode":oct(stat.S_IMODE(s.st_mode))})
    return r
def main():
    checked=[]
    for path,sha in PINS:
        b=pathlib.Path(path).read_bytes()
        actual=hashlib.sha1(b"blob "+str(len(b)).encode()+b"\0"+b).hexdigest()
        checked.append({"file":path,"expected":sha,"actual":actual,"ok":sha==actual})
    assert all(x["ok"] for x in checked),"source lineage mismatch"
    devs={p:device(p) for p in ("/dev/kvm","/dev/vhost-vsock","/dev/net/tun","/dev/dri/renderD128","/dev/binder","/dev/ashmem")}
    kvm={"api_version":None,"open_ok":False}
    try:
        fd=os.open("/dev/kvm",os.O_RDWR|os.O_CLOEXEC)
        try:kvm["open_ok"]=True;kvm["api_version"]=fcntl.ioctl(fd,0xAE00,0)
        finally:os.close(fd)
    except OSError as e:kvm["error"]=errno.errorcode.get(e.errno,str(e.errno))
    sdk_dirs=[pathlib.Path(os.environ[x]) for x in ("ANDROID_HOME","ANDROID_SDK_ROOT") if os.environ.get(x)]
    for d in (pathlib.Path("/usr/local/lib/android/sdk"),):
        if d not in sdk_dirs:sdk_dirs.append(d)
    installed={}
    for n,rel in (("emulator","emulator/emulator"),("adb","platform-tools/adb"),("sdkmanager","cmdline-tools/latest/bin/sdkmanager")):
        p=shutil.which(n) or next((str(d/rel) for d in sdk_dirs if (d/rel).is_file()),None)
        installed[n]={"found":bool(p),"elf_machine":None}
        if p:
            with open(p,"rb") as f:b=f.read(20)
            if b[:4]==b"\x7fELF" and len(b)>=20:installed[n]["elf_machine"]=int.from_bytes(b[18:20],"little" if b[5]==1 else "big")
    idx=[retrieve(x) for x in ("repository2-1.xml","repository2-3.xml","sys-img/android/sys-img2-1.xml")]
    explicit=[]
    for i in idx:
        for pkg in i.get("packages",[]):
            if pkg["path"]=="emulator":
                explicit.extend(a for a in pkg["archives"] if a["host_os"]=="linux" and (str(a["host_arch"]).lower() in ("arm64","aarch64") or "linux_aarch64" in a["url"].lower() or "linux-arm64" in a["url"].lower()))
    arm=platform.machine().lower() in ("arm64","aarch64")
    report={"schema":"player.arm.r10.host-preflight/1","arm_host":arm,"machine":platform.machine(),"uname_release":platform.release(),"cpu_count":os.cpu_count(),"runner_os":os.environ.get("RUNNER_OS"),"runner_arch":os.environ.get("RUNNER_ARCH"),"image_os":os.environ.get("ImageOS"),"image_version":os.environ.get("ImageVersion"),"free_disk_bytes":shutil.disk_usage(".").free,"mem_available_kib":next((int(x.split()[1]) for x in pathlib.Path("/proc/meminfo").read_text().splitlines() if x.startswith("MemAvailable:")),None),"lineage":checked,"devices":devs,"kvm":kvm,"sdk_preinstalled":installed,"metadata":idx,"explicit_linux_arm64_emulator_archives":explicit,"booted":False,"adb_called":False,"apk_installed":False,"packages_downloaded":0,"privilege_changes":0,"state":"review-further" if arm and (kvm["api_version"]==12) and (explicit or installed["emulator"]["elf_machine"]==183) else "blocked-preflight"}
    OUT.write_text(json.dumps(report,indent=2)+"\n")
    print(json.dumps(report,indent=2))
    assert arm,"unexpected host architecture"
if __name__=="__main__":main()
