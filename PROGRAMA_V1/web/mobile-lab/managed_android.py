"""PLAYER-managed Android AOSP runtime. No automatic SDK download, license acceptance or accounts.
Real native tools only when installed in explicit SDK roots; project sessions are disposable.
"""
from __future__ import annotations
import argparse,base64,hashlib,json,os,platform,re,secrets,shutil,socket,struct,subprocess,tempfile,threading,time
from pathlib import Path
from collections import deque
from android_bundle_audit import SdkInspector,audit,ABIS
from android_runtime import AndroidSession,Backend,Guard,SCHEMA,TOOLS,exact,package
GIB=1024**3
MIB=1024**2
RAM_MB=2048
CORES=2
MIN_FREE_RAM=4096*MIB
MIN_FREE_DISK=12*GIB
MIN_RUNNING_RAM=1024*MIB
MIN_RUNNING_DISK=2*GIB
CACHE_CAP=8*GIB
BOOT_LIMIT=150
PROJECT=re.compile(r'[A-Za-z][A-Za-z0-9_-]{0,39}\Z')
SDK_IMAGE=re.compile(r'android-(2[8-9]|3[0-6])\Z')
ROOT_MARK='PLAYER-ANDROID-CACHE-v1'
SESSION_MARK='PLAYER-ANDROID-SESSION-v1'
SDK_INSTALL_COMPONENTS=['emulator','platform-tools','cmdline-tools;19.0','build-tools;36.0.0','system-images;android-35;default;x86_64']
WIN_NO_WINDOW=getattr(subprocess,'CREATE_NO_WINDOW',0)
def abs_dir(p):
 q=Path(p)
 if not q.is_absolute():raise Guard('explicit-absolute-root-required')
 if q.is_symlink() or getattr(q,'is_junction',lambda:False)():raise Guard('symlink-root-refused')
 return q.resolve()
def props(path):
 if not path.is_file() or path.stat().st_size>65536:return {}
 return dict(line.split('=',1) for line in path.read_text(encoding='utf8',errors='replace').splitlines() if '=' in line and not line.startswith('#'))
def tool_direct(root,name):
 if name not in TOOLS:raise Guard('unknown-sdk-tool')
 if name in ('adb','emulator'):rels=[Path('platform-tools' if name=='adb' else 'emulator')/name]
 elif name=='apksigner':rels=[d.relative_to(root)/name for d in sorted((root/'build-tools').glob('*'),reverse=True) if d.is_dir()]
 else:
  # SDK Manager installs pinned command-line tools under a version directory.
  # Prefer local latest, then highest numeric revision, never PATH.
  rels=[Path('cmdline-tools/latest/bin')/name]
  versions=[d for d in (root/'cmdline-tools').glob('*') if d.is_dir() and re.fullmatch(r'[0-9]+(?:\.[0-9]+)*',d.name)]
  for d in sorted(versions,key=lambda x:tuple(map(int,x.name.split('.'))),reverse=True):rels.append(d.relative_to(root)/'bin'/name)
 for rel in rels:
  for ext in ('.exe','.bat','') if os.name=='nt' else ('',):
   t=root/(str(rel)+ext)
   if t.is_file() and t.resolve().is_relative_to(root.resolve()):return str(t)
 return None
def host_abi():
 return {'amd64':'x86_64','x86_64':'x86_64','arm64':'arm64-v8a','aarch64':'arm64-v8a'}.get(platform.machine().lower())
def images(root,abi):
 out=[]
 if not abi:return out
 for p in (root/'system-images').glob('android-*/default/'+abi):
  if not SDK_IMAGE.fullmatch(p.parent.parent.name) or p.is_symlink() or not p.resolve().is_relative_to(root.resolve()):continue
  meta=props(p/'source.properties')
  if meta.get('SystemImage.TagId')!='default' or meta.get('SystemImage.Abi')!=abi:continue
  if not (p/'system.img').is_file():continue
  if not (p/'package.xml').is_file():continue
  out.append({'package':f'system-images;{p.parent.parent.name};default;{abi}','api':int(p.parent.parent.name.split('-')[1]),'abi':abi,'path':p})
 return sorted(out,key=lambda x:x['api'],reverse=True)
def available_memory():
 try:
  import psutil
  return int(psutil.virtual_memory().available)
 except (ImportError,OSError):
  if os.name=='nt':
   try:
    import ctypes
    class M(ctypes.Structure):
     _fields_=[('length',ctypes.c_ulong),('load',ctypes.c_ulong)]+[(n,ctypes.c_ulonglong) for n in ('total','avail','page_total','page_avail','virtual_total','virtual_avail','ext_avail')]
    m=M();m.length=ctypes.sizeof(m)
    if ctypes.windll.kernel32.GlobalMemoryStatusEx(ctypes.byref(m)):return int(m.avail)
   except Exception:pass
  else:
   try:
    x=re.search(r'^MemAvailable:\s+(\d+)\s+kB',Path('/proc/meminfo').read_text(),re.M)
    if x:return int(x[1])*1024
   except OSError:pass
 return None
def existing_parent(path):
 p=path
 while not p.exists() and p!=p.parent:p=p.parent
 return p
def free_disk(path):return shutil.disk_usage(existing_parent(path)).free
def safe_scope(path,parent,prefix,marker,value):
 path=Path(path);parent=Path(parent).resolve()
 if path.is_symlink() or getattr(path,'is_junction',lambda:False)() or path.resolve().parent!=parent or not path.name.startswith(prefix):raise Guard('cleanup-path-outside-scope')
 m=path/marker
 if m.is_symlink() or not m.is_file() or m.stat().st_size>1000 or m.read_text()!=value:raise Guard('cleanup-marker-mismatch')
 return path
def free_port(p=None):
 with socket.socket(socket.AF_INET,socket.SOCK_STREAM) as s:
  try:s.bind(('127.0.0.1',p or 0));return s.getsockname()[1]
  except OSError:return None
def is_listening(p):
 try:
  with socket.create_connection(('127.0.0.1',p),timeout=.15):return True
 except OSError:return False
def emulator_port():
 for port in range(5554,5680,2):
  if free_port(port) and free_port(port+1):return port
 raise Guard('emulator-port-unavailable')
def strict_png(data):
 # This parses only a live ADB screencap, not arbitrary supplied PNGs nor synthetic renders.
 if not isinstance(data,bytes) or not 33<=len(data)<=5*MIB or data[:8]!=b'\x89PNG\r\n\x1a\n' or data[12:16]!=b'IHDR' or data[-12:]!=b'\x00\x00\x00\x00IEND\xaeB\x60\x82':raise Guard('screen-capture-invalid')
 w,h=struct.unpack('>II',data[16:24])
 if not 1<=w<=2160 or not 1<=h<=3840 or w*h>4_500_000:raise Guard('screen-size-limit')
 return w,h
class Native:
 def run(self,argv,env=None,timeout=20,binary=False):
  try:
   return subprocess.run(argv,stdin=subprocess.DEVNULL,shell=False,capture_output=True,env=env,timeout=timeout,check=False,text=not binary,encoding=None if binary else 'utf8',errors=None if binary else 'replace',creationflags=WIN_NO_WINDOW)
  except (OSError,subprocess.TimeoutExpired):raise Guard('native-process-timeout-or-failure') from None
 def launch(self,argv,env,log):
  try:return subprocess.Popen(argv,stdin=subprocess.DEVNULL,stdout=log,stderr=subprocess.STDOUT,env=env,shell=False,creationflags=WIN_NO_WINDOW,start_new_session=os.name!='nt')
  except OSError:raise Guard('native-process-start-failed') from None
 def license_record(self,roots):
  return any((r/'licenses'/'android-sdk-license').is_file() and (r/'licenses'/'android-sdk-license').stat().st_size>0 for r in roots)
 def mem(self):return available_memory()
 def disk(self,p):return free_disk(p)
 def adb_port(self):return free_port()
 def emu_port(self):return emulator_port()
 def listening(self,p):return is_listening(p)
 def clock(self):return time.monotonic()
 def sleep(self,s):time.sleep(s)
class SDK:
 def __init__(self,runtime_root,source,java=None,native=None):
  self.root=abs_dir(runtime_root);self.source=abs_dir(source) if source else None
  self.target=self.root/'sdk'
  self.java=abs_dir(java) if java else None;self.native=native or Native()
  if self.source and (self.source==self.root or self.source.is_relative_to(self.root) or self.root.is_relative_to(self.source)):raise Guard('sdk-source-and-cache-must-be-separate')
  # only existing managed image or existing external official SDK, never PATH
 def tool(self,name):
  if not self.target.is_symlink():
   t=tool_direct(self.target,name)
   if t:return t
  return tool_direct(self.source,name) if self.source else None
 def sdkroot(self):
  # An emulator and its AOSP image must be from the same SDK root.
  candidates=[self.target]+([self.source] if self.source else [])
  for r in candidates:
   if not r.is_symlink() and tool_direct(r,'emulator') and images(r,host_abi()):return r
  for r in candidates:
   if tool_direct(r,'emulator'):return r
  return self.target
 def image(self):
  a=images(self.sdkroot(),host_abi());return a[0] if a else None
 def baseenv(self,session=None,port=None):
  e=os.environ.copy()
  for k in ('ANDROID_ADB_SERVER_PORT','ADB_SERVER_SOCKET','ADB_SERVER_PORT','ADB_SERVER_HOST','ADB_VENDOR_KEYS','ADB_MDNS_AUTO_CONNECT','ANDROID_AVD_HOME','ANDROID_EMULATOR_HOME','ANDROID_USER_HOME','ANDROID_SDK_HOME'):
   e.pop(k,None)
  e['ANDROID_HOME']=e['ANDROID_SDK_ROOT']=str(self.sdkroot())
  if self.java:e['JAVA_HOME']=str(self.java)
  if session:
   u=session/'android-user';avd=session/'avd';emu=session/'emulator-home'
   e.update(ANDROID_USER_HOME=str(u),ANDROID_AVD_HOME=str(avd),ANDROID_EMULATOR_HOME=str(emu),HOME=str(session),USERPROFILE=str(session),ADB_VENDOR_KEYS=str(u/'adbkey'),ADB_MDNS_AUTO_CONNECT='0')
   if port:e.update(ANDROID_ADB_SERVER_PORT=str(port),ADB_SERVER_SOCKET='tcp:127.0.0.1:'+str(port))
  return e
 def preflight(self):
  abi=host_abi();a=self.image();available={k:bool(self.tool(k)) for k in TOOLS}
  m=self.native.mem();d=self.native.disk(self.root)
  license_present=self.native.license_record([self.target]+([self.source] if self.source else []))
  # Existing license filename is only a hint, not authorization to accept terms or prove every package licensed.
  blockers=[]
  if not abi:blockers.append('unsupported-host-architecture')
  if not license_present:blockers.append('sdk-license-record-not-found')
  if not all(available[k] for k in ('adb','emulator','avdmanager','apkanalyzer','apksigner')):blockers.append('required-sdk-tools-missing')
  if a and not tool_direct(self.sdkroot(),'avdmanager'):blockers.append('image-sdk-missing-local-avdmanager')
  if a and not tool_direct(self.sdkroot(),'adb'):blockers.append('image-sdk-missing-local-platform-tools')
  if a is None:blockers.append('aosp-default-image-not-installed')
  if m is None or m<MIN_FREE_RAM:blockers.append('available-ram-below-4GiB-or-unknown')
  if d<MIN_FREE_DISK:blockers.append('cache-disk-free-below-12GiB')
  adb_verified=False
  if available['adb']:
   try:
    v=self.native.run([self.tool('adb'),'version'],timeout=6);adb_verified=v.returncode==0 and 'Android Debug Bridge version' in v.stdout
   except Guard:pass
   if not adb_verified:blockers.append('adb-version-not-verified')
  accel='not-checked'
  emu=tool_direct(self.sdkroot(),'emulator')
  if emu:
   try:
    r=self.native.run([emu,'-accel-check'],timeout=15)
    # Require documented success code zero in emulator's diagnostic format; no CPU fallback.
    accel='available' if r.returncode==0 and re.search(r'(?m)^0\s*$',r.stdout) and re.search(r'usable|installed|WHPX|KVM|HVF',r.stdout,re.I) else 'not-proven'
   except Guard:accel='not-proven'
  if accel!='available':blockers.append('hardware-acceleration-not-proven')
  return {'schema':SCHEMA,'state':'ready-to-create-managed-avd' if not blockers else 'managed-preflight-blocked','blockers':blockers,'tools':available,'adb_version_probe_verified':adb_verified,'host_abi':abi,'image':{k:v for k,v in a.items() if k!='path'} if a else None,'acceleration':accel,'existing_sdk_license_file_detected':license_present,'license_acceptance_verified':False,'free_ram_gib':round(m/GIB,2) if m is not None else None,'free_disk_gib':round(d/GIB,2),'budget':{'ram_mb':RAM_MB,'cores':CORES,'data_partition_mb':1536,'minimum_free_disk_gib':12,'session_cache_cap_gib':8},'provision_plan':{'packages':['emulator','platform-tools','cmdline-tools;19.0','build-tools;36.0.0',f'system-images;android-35;default;{abi or "unconfirmed"}'],'sdkmanager_required':True,'missing_components':bool(not emu or not a),'download_automatic':False,'license_acceptance_automatic':False,'google_play':False,'requires_official_sdkmanager_catalog_and_current_license_confirmation':True},'android_real_transport':False}
class ManagedBackend(Backend):
 def __init__(self,sdk,session,port,adb_process):
  self.sdk=sdk;self.session=session;self.port=port;self.process=adb_process;self.native_transport=type(sdk.native) is Native
 def tool(self,name):return self.sdk.tool(name)
 def env(self):return self.sdk.baseenv(self.session,self.port)
 def scoped(self,a):
  adb=self.tool('adb')
  if a and a[0]==adb:
   if self.process.poll() is not None or not self.sdk.native.listening(self.port):raise Guard('isolated-adb-stopped')
   return [a[0],'-H','127.0.0.1','-P',str(self.port),*a[1:]]
  return a
 def run(self,a,timeout=15):return self.sdk.native.run(self.scoped(a),env=self.env(),timeout=timeout)
 def capture(self,a,timeout=15):return self.sdk.native.run(self.scoped(a),env=self.env(),timeout=timeout,binary=True)
 def doctor(self):return self.sdk.preflight()
class ManagedController:
 def __init__(self,root,source,project='mobile-test',java=None,native=None):
  if type(project) is not str or not PROJECT.fullmatch(project):raise Guard('invalid-project-id')
  self.sdk=SDK(root,source,java,native)
  self.project=project;self.lock=threading.RLock();self.session=None;self.backend=None
  self.owned_path=None;self.owned_value=None;self.proc=None;self.adbproc=None;self.logs=[];self.screen=None
  self.serial=None;self.avd=None;self.adbport=None;self.avdport=None;self.events=deque(maxlen=128);self.seq=0
  self.active=False;self.stop_event=None;self.watch=None
 def event(self,action,state,**kw):
  self.seq+=1;x={'schema':SCHEMA,'project':self.project,'seq':self.seq,'action':action,'state':state,**kw};self.events.append(x);return x
 def doctor(self):
  r=self.sdk.preflight()
  return {'schema':SCHEMA,'state':'probe-only','target_configured':True,'connected':self.active,'available':{'available':r['tools'],'sdk_system_images':bool(r['image'])},'catalog_candidate':{'package':'com.crazylabs.tie.dye.art','title':'Tie Dye','publisher':'CrazyLabs LTD','identity':'título provável; exigir APK autorizado'},'managed':True,'preflight':r,'notice':'Runtime AOSP gerenciado; nenhuma Google Play, nenhum login, nenhum APK de fonte desconhecida.'}
 def prepare_folder(self):
  root=self.sdk.root
  if root.exists():
   if not root.is_dir() or (root/'.player-android-cache').is_symlink() or not (root/'.player-android-cache').is_file() or (root/'.player-android-cache').stat().st_size>500 or (root/'.player-android-cache').read_text()!=ROOT_MARK:raise Guard('cache-root-not-owned-by-player')
  else:
   if not root.parent.is_dir():raise Guard('cache-parent-not-existing')
   root.mkdir(mode=0o700);(root/'.player-android-cache').write_text(ROOT_MARK)
  p=root/('project-'+self.project)
  p.mkdir(mode=0o700,exist_ok=True)
  if p.is_symlink() or getattr(p,'is_junction',lambda:False)() or p.resolve().parent!=root.resolve():raise Guard('project-scope-invalid')
  s=Path(tempfile.mkdtemp(dir=p,prefix='session-'))
  self.owned_value=SESSION_MARK+' '+secrets.token_hex(16);self.owned_path=s
  (s/'.player-session').write_text(self.owned_value)
  for sub in ('android-user','avd','emulator-home'): (s/sub).mkdir(mode=0o700)
  return s
 def result(self,a,env=None,timeout=20):
  r=self.sdk.native.run(a,env=env,timeout=timeout)
  if r.returncode!=0:raise Guard('managed-native-rejected')
  return r.stdout
 def scope_size(self):
  if not self.owned_path:return 0
  size=0
  for root,dirs,files in os.walk(self.owned_path,followlinks=False):
   for f in files:
    p=Path(root)/f
    if not p.is_symlink():size+=p.stat().st_size
    if size>CACHE_CAP:return size
  return size
 def budget_ok(self):
  m=self.sdk.native.mem()
  return m is not None and m>=MIN_RUNNING_RAM and self.sdk.native.disk(self.sdk.root)>=MIN_RUNNING_DISK and self.scope_size()<=CACHE_CAP
 def watch_loop(self):
  while self.stop_event and not self.stop_event.wait(15):
   try:ok=self.budget_ok()
   except (Guard,OSError):ok=False
   if not ok:
    with self.lock:
     self.event('budget','stop-requested-resource-limit')
     self.stop(True)
    return
 def start(self,confirmed):
  if confirmed is not True:raise Guard('managed-start-confirmation-required')
  if self.active or self.owned_path:raise Guard('managed-session-already-present')
  pf=self.sdk.preflight()
  if pf['blockers']:raise Guard('managed-preflight-blocked:'+','.join(pf['blockers']))
  image=self.sdk.image();s=self.prepare_folder();self.avd='PLAYER_'+secrets.token_hex(6);self.adbport=self.sdk.native.adb_port();self.avdport=self.sdk.native.emu_port();self.serial='emulator-'+str(self.avdport)
  try:
   if not self.adbport:raise Guard('isolated-adb-port-unavailable')
   env=self.sdk.baseenv(s,self.adbport)
   avdm=tool_direct(self.sdk.sdkroot(),'avdmanager');adb=self.sdk.tool('adb');emu=tool_direct(self.sdk.sdkroot(),'emulator')
   # AVD creation in private ANDROID_AVD_HOME; no -f, no global PATH/licenses.
   self.result([avdm,'create','avd','--name',self.avd,'--package',image['package'],'--path',str(s/'avd'/(self.avd+'.avd')),'--device','pixel_2'],env,60)
   folder=s/'avd'/(self.avd+'.avd')
   if not folder.is_dir() or folder.is_symlink() or not folder.resolve().is_relative_to(s.resolve()):raise Guard('avd-not-created-in-private-scope')
   self.logs=[(s/'adb.log').open('ab'),(s/'emulator.log').open('ab')]
   # Own foreground daemon process on isolated loopback socket, never default adb server.
   self.adbproc=self.sdk.native.launch([adb,'-L','tcp:'+str(self.adbport),'server','nodaemon'],env,self.logs[0])
   end=self.sdk.native.clock()+8
   while not self.sdk.native.listening(self.adbport):
    if self.adbproc.poll() is not None or self.sdk.native.clock()>end:raise Guard('isolated-adb-start-unverified')
    self.sdk.native.sleep(.25)
   self.backend=ManagedBackend(self.sdk,s,self.adbport,self.adbproc)
   self.proc=self.sdk.native.launch([emu,'-avd',self.avd,'-port',str(self.avdport),'-no-window','-no-audio','-no-snapshot','-no-boot-anim','-camera-back','none','-camera-front','none','-memory',str(RAM_MB),'-cores',str(CORES),'-partition-size','1536','-gpu','auto','-accel','on'],env,self.logs[1])
   self.session=AndroidSession(self.serial,self.avd,True,backend=self.backend,temp_base=s)
   end=self.sdk.native.clock()+BOOT_LIMIT
   while self.sdk.native.clock()<end:
    if self.proc.poll() is not None:raise Guard('managed-emulator-exited')
    if not self.budget_ok():raise Guard('managed-budget-exceeded')
    try:
     rec=self.session.connect();self.active=True
     self.stop_event=threading.Event();self.watch=threading.Thread(target=self.watch_loop,daemon=True,name='player-android-budget');self.watch.start()
     return self.event('managed-start','verified-avd',android_real_transport=self.session.real_transport,sdk=rec['sdk'],google_play=False,budget=pf['budget'])
    except Guard as e:
     if str(e) not in ('avd-not-ready','boot-incomplete','adb-or-sdk-rejected','boot-id-unavailable','sdk-api-unverified','tool-failed-or-timeout'):raise
    self.sdk.native.sleep(1)
   raise Guard('managed-boot-timeout')
  except BaseException:
   try:self.stop(True)
   except (Guard,OSError):pass
   raise
 def terminate_owned(self,p):
  if p is None:return True
  try:
   if p.poll() is None:
    p.terminate()
    try:p.wait(5)
    except subprocess.TimeoutExpired:p.kill();p.wait(5)
   return p.poll() is not None
  except (OSError,subprocess.TimeoutExpired):return False
 def stop(self,confirmed):
  if confirmed is not True:raise Guard('managed-stop-confirmation-required')
  if not self.owned_path:return self.event('managed-stop','no-session')
  self.active=False
  if self.stop_event:self.stop_event.set()
  # Only call emulator kill if its private AVD name is verified through our daemon.
  if self.backend and self.serial and self.avd and self.proc is not None and self.proc.poll() is None:
   try:
    p=[self.sdk.tool('adb'),'-s',self.serial];r=self.backend.run(p+['emu','avd','name'])
    names=[x.strip() for x in r.stdout.splitlines() if x.strip() and x.strip()!='OK']
    if r.returncode==0 and names==[self.avd]:self.backend.run(p+['emu','kill'],timeout=10)
   except Guard:pass
  a=self.terminate_owned(self.proc);b=self.terminate_owned(self.adbproc)
  if self.session:
   for rec in self.session.receipts:self.events.append(rec)
   self.session.close();self.session=None
  for f in self.logs:
   try:f.close()
   except OSError:pass
  self.logs=[]
  # Never remove while emulator/ADB ports still listen or own process exit not established.
  ports=[p for p in [self.adbport,self.avdport,(self.avdport+1) if self.avdport else None] if p]
  end=self.sdk.native.clock()+15
  while a and b and any(self.sdk.native.listening(p) for p in ports) and self.sdk.native.clock()<end:self.sdk.native.sleep(.25)
  if not a or not b or any(self.sdk.native.listening(p) for p in ports):
   return self.event('managed-stop','cleanup-withheld',notice='Processos/portas não comprovados livres; cache preservado.')
  path=safe_scope(self.owned_path,self.sdk.root/('project-'+self.project),'session-','.player-session',self.owned_value)
  # Windows crash/child logger may hold a file briefly after the emulator wrapper exits.
  # Keep the ownership marker intact until every other entry has been removed.
  end=self.sdk.native.clock()+20
  while True:
   try:
    for child in path.iterdir():
     if child.name=='.player-session':continue
     if child.is_symlink() or getattr(child,'is_junction',lambda:False)():raise Guard('cleanup-link-refused')
     if not child.resolve().is_relative_to(path.resolve()):raise Guard('cleanup-scope-refused')
     if child.is_dir():shutil.rmtree(child)
     else:child.unlink()
    (path/'.player-session').unlink();path.rmdir()
    break
   except PermissionError:
    if self.sdk.native.clock()>=end:return self.event('managed-stop','cleanup-withheld',notice='Arquivo temporariamente bloqueado; marcador preservado.')
    self.sdk.native.sleep(.5)
  self.owned_path=None;self.proc=None;self.adbproc=None;self.backend=None;self.screen=None
  return self.event('managed-stop','private-session-removed',remaining_cache_sdk_preserved=True)
 def get_screen(self):
  if not self.active or not self.session:raise Guard('managed-avd-not-active')
  p=self.session.ready()
  r=self.backend.capture(p+['exec-out','screencap','-p'])
  if r.returncode!=0:raise Guard('screen-capture-failed')
  w,h=strict_png(r.stdout);stamp=secrets.token_hex(12);self.screen=(stamp,w,h,time.monotonic())
  return {'schema':SCHEMA,'state':'live-screen','id':stamp,'width':w,'height':h,'png_base64':base64.b64encode(r.stdout).decode('ascii'),'stored':False,'android_real_transport':self.session.real_transport}
 def tap(self,d):
  if not self.active or not self.session or not self.screen:raise Guard('fresh-screen-required')
  ident,w,h,captured=self.screen
  if d['confirmed'] is not True or d['screen_id']!=ident or time.monotonic()-captured>20 or type(d['x']) is not int or type(d['y']) is not int or not 0<=d['x']<w or not 0<=d['y']<h:raise Guard('invalid-or-stale-screen-coordinate')
  self.screen=None;p=self.session.ready()
  r=self.backend.run(p+['shell','input','tap',str(d['x']),str(d['y'])])
  if r.returncode!=0:raise Guard('tap-unverified')
  return {'schema':SCHEMA,'state':'tap-sent','android_real_transport':self.session.real_transport,'notice':'Entrada enviada; ainda não prova resposta do app.'}
 def swipe(self,d):
  if not self.active or not self.session or not self.screen:raise Guard('fresh-screen-required')
  ident,w,h,captured=self.screen
  coords=[d[k] for k in ('x1','y1','x2','y2')]
  duration=d['duration_ms']
  if d['confirmed'] is not True or d['screen_id']!=ident or time.monotonic()-captured>20 or any(type(x) is not int for x in coords) or not all(0<=coords[i]<(w if i%2==0 else h) for i in range(4)) or type(duration) is not int or not 100<=duration<=2000 or (coords[0]-coords[2])**2+(coords[1]-coords[3])**2<25:raise Guard('invalid-or-stale-screen-swipe')
  self.screen=None;p=self.session.ready()
  start=time.monotonic()
  r=self.backend.run(p+['shell','input','touchscreen','swipe',*[str(x) for x in coords],str(duration)],timeout=10)
  elapsed=round((time.monotonic()-start)*1000)
  if r.returncode!=0:raise Guard('swipe-unverified')
  return self.event('screen-swipe','swipe-sent',android_real_transport=self.session.real_transport,path=coords,duration_ms=duration,transport_elapsed_ms=elapsed,notice='Comando enviado; trajetoria real do app exige prova independente.')
 def dispatch(self,action,d):
  with self.lock:
   routes={'doctor':('',self.doctor),'managed-preflight':('',self.sdk.preflight),'managed-start':('confirmed',lambda:self.start(d['confirmed'])),'managed-stop':('confirmed',lambda:self.stop(d['confirmed'])),'screen':('',self.get_screen),'screen-tap':('screen_id x y confirmed',lambda:self.tap(d)),'screen-swipe':('screen_id x1 y1 x2 y2 duration_ms confirmed',lambda:self.swipe(d))}
   if action in routes:
    if not exact(d,routes[action][0]):raise Guard('invalid-managed-request')
    return routes[action][1]()
   if action=='screen-multitouch':raise Guard('multi-touch-not-homologated')
   if action=='gesture-capabilities' and exact(d,''):return {'schema':SCHEMA,'state':'gesture-capabilities','tap':True,'swipe':True,'multitouch':False,'multitouch_reason':'ADB input exposes only one pointer; official emulator gRPC requires separate authenticated transport.'}
   if action=='receipts' and exact(d,''):return {'schema':SCHEMA,'state':'session-receipts','receipts':list(self.events)+(list(self.session.receipts) if self.session else []),'notice':'Nenhum frame ou dado pessoal persistido nos recibos.'}
   if action in ('store-details','store-search','adopt-store'):raise Guard('aosp-apk-only-no-store')
   if not self.active or not self.session:raise Guard('managed-avd-not-active')
   return self.session.dispatch(action,d)
 def bundle_audit(self,stream,n,kind,pkg,digest,rights,pins):
  # Audit is deliberately independent of an active disposable AVD.
  roots=[self.sdk.target]+([self.sdk.source] if self.sdk.source else [])
  inventory=[img for root in roots if not root.is_symlink() for abi in ABIS for img in images(root,abi)]
  return audit(stream,n,kind,pkg,digest,rights,pins,SdkInspector(self.sdk),host_abi(),inventory)
 def stage(self,*a):
  if not self.active or not self.session:raise Guard('managed-avd-not-active')
  return self.session.stage(*a)
 def close(self):
  with self.lock:
   if self.owned_path:self.stop(True)
def main():
 p=argparse.ArgumentParser(description=__doc__);p.add_argument('--runtime-root',required=True);p.add_argument('--sdk-source');p.add_argument('--java-home')
 a=p.parse_args()
 try:
  s=SDK(a.runtime_root,a.sdk_source,a.java_home);print(json.dumps(s.preflight(),ensure_ascii=False,indent=2))
 except Guard as e:print(json.dumps({'schema':SCHEMA,'state':'blocked','error':str(e)}));return 2
 return 0
if __name__=='__main__':raise SystemExit(main())
