"""Candidate lifecycle logic, synthetic subprocess fixture only; actual HTTP preflight with no SDK."""
import json,os,subprocess,sys,tempfile,threading,unittest
from http.client import HTTPConnection
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from managed_android import *
from runtime_server import LocalRuntime,API
class P:
 def __init__(self):self.code=None
 def poll(self):return self.code
 def terminate(self):self.code=-15
 def kill(self):self.code=-9
 def wait(self,*a):return self.code
class FixtureNative:
 """Never calls a subprocess; lifecycle fixtures are not a real emulator."""
 def __init__(self):
  self.calls=[];self.procs=[];self.adb=None;self.emu=None;self.time=100.;self.disk_free=100*GIB;self.memory=10*GIB;self.license=True;self.accel=True;self.keep_port=False;self.bad_boot=False;self.fail_create=False;self.fail_launch=False;self.env=None;self.name=None
 def mem(self):return self.memory
 def disk(self,p):return self.disk_free
 def license_record(self,roots):return self.license
 def adb_port(self):return 19111
 def emu_port(self):return 5554
 def listening(self,p):
  if self.keep_port and p==5554:return True
  return p==19111 and self.adb is not None and self.adb.poll() is None or p in (5554,5555) and self.emu is not None and self.emu.poll() is None
 def clock(self):return self.time
 def sleep(self,t):self.time+=t
 def launch(self,a,env,log):
  self.calls.append((list(a),dict(env)))
  if 'nodaemon' not in a and self.fail_launch:raise Guard('native-process-start-failed')
  p=P();self.procs.append(p)
  if 'nodaemon' in a:self.adb=p
  else:self.emu=p
  return p
 def run(self,a,env=None,timeout=20,binary=False):
  self.calls.append((list(a),dict(env or {})))
  def r(x='',code=0):return subprocess.CompletedProcess(a,code,x,b'' if binary else '')
  if a[-1]=='-accel-check':return r('accel:\n0\nKVM installed and usable\naccel:\n' if self.accel else 'accel:\n1\nunavailable',0 if self.accel else 1)
  if a[-1]=='version':return r('Android Debug Bridge version 1.0.41\n')
  if 'create' in a and 'avd' in a:
   if self.fail_create:return r('fail',1)
   self.name=a[a.index('--name')+1];p=Path(a[a.index('--path')+1]);p.mkdir(parents=True)
   return r('created fixture')
  assert a[1:5]==['-H','127.0.0.1','-P','19111'],a
  d=a[5:]
  if d==['devices','-l']:return r('List of devices attached\nemulator-5554 device\nphysical999 device\n')
  assert d[:2]==['-s','emulator-5554'],a
  c=d[2:]
  if c==['shell','getprop','ro.kernel.qemu']:return r('1')
  if c==['emu','avd','name']:return r(self.name+'\nOK\n')
  if c==['shell','getprop','sys.boot_completed']:return r('0' if self.bad_boot else '1')
  if c==['shell','cat','/proc/sys/kernel/random/boot_id']:return r('12345678-1234-1234-1234-123456789abc')
  if c==['shell','getprop','ro.build.version.sdk']:return r('35')
  if c==['shell','pm','list','packages','-3','--user','0']:return r('package:com.example.fixture\n')
  if c[:5]==['shell','pm','path','--user','0']:return r('',1)
  if c==['emu','kill']:
   self.emu.code=0;return r('OK')
  if c==['exec-out','screencap','-p']:return r(b'fixture-not-an-image')
  raise AssertionError(a)
def fixture_sdk(p):
 # Placeholder files, never executed. This only represents installed-tool layout to the fake Native.
 for rel in ('platform-tools/adb','emulator/emulator','cmdline-tools/latest/bin/avdmanager','cmdline-tools/latest/bin/apkanalyzer','cmdline-tools/latest/bin/sdkmanager','build-tools/36/apksigner'):
  x=p/rel;x.parent.mkdir(parents=True,exist_ok=True);x.write_text('not executable, synthetic fixture')
 im=p/'system-images/android-35/default'/host_abi();im.mkdir(parents=True)
 (im/'source.properties').write_text('SystemImage.TagId=default\nSystemImage.Abi='+host_abi()+'\n')
 (im/'system.img').write_bytes(b'fixture');(im/'package.xml').write_text('<fixture/>')
class FixtureLifecycle(unittest.TestCase):
 def setUp(self):
  self.t=tempfile.TemporaryDirectory();self.root=Path(self.t.name)
  self.source=self.root/'official-source-fixture';self.source.mkdir();fixture_sdk(self.source)
  self.cache=self.root/'cache';self.n=FixtureNative();self.c=ManagedController(self.cache,self.source,'Test',native=self.n)
 def tearDown(self):
  self.n.keep_port=False
  if self.c.owned_path:self.c.stop(True)
  self.t.cleanup()
 def guard(self,part,fn,*a):
  with self.assertRaises(Guard) as e:fn(*a)
  self.assertIn(part,str(e.exception))
 def test_preflight_no_write_and_license_guard(self):
  self.assertEqual(self.c.sdk.preflight()['state'],'ready-to-create-managed-avd')
  self.assertFalse(self.cache.exists())
  self.n.license=False;self.guard('sdk-license-record-not-found',self.c.start,True)
  self.assertFalse(self.cache.exists());self.assertEqual(len(self.n.procs),0)
 def test_budget_and_accel_guards(self):
  self.n.memory=2*GIB;self.guard('available-ram-below',self.c.start,True)
  self.n.memory=10*GIB;self.n.disk_free=GIB;self.guard('cache-disk-free-below',self.c.start,True)
  self.n.disk_free=100*GIB;self.n.accel=False;self.guard('hardware-acceleration-not-proven',self.c.start,True)
  self.assertEqual(len(self.n.procs),0);self.assertFalse(self.cache.exists())
 def test_full_lifecycle_fixture_and_scope(self):
  self.guard('managed-start-confirmation',self.c.start,False)
  r=self.c.start(True);self.assertEqual(r['state'],'verified-avd');self.assertFalse(r['android_real_transport'])
  self.assertTrue(self.c.active);s=self.c.owned_path
  self.assertTrue(Path(self.c.session.temp.name).is_relative_to(s))
  a=[x for x,e in self.n.calls if 'nodaemon' in x][0];self.assertEqual(a[1:],['-L','tcp:19111','server','nodaemon'])
  a=[x for x,e in self.n.calls if '-no-window' in x][0];self.assertIn('-no-snapshot',a);self.assertIn('-no-audio',a);self.assertIn('-accel',a);self.assertEqual(a[a.index('-memory')+1],'2048');self.assertEqual(a[a.index('-cores')+1],'2')
  env=[e for x,e in self.n.calls if '-no-window' in x][0];self.assertTrue(Path(env['ANDROID_AVD_HOME']).is_relative_to(s));self.assertEqual(env['ANDROID_ADB_SERVER_PORT'],'19111');self.assertEqual(env['PATH'],os.environ['PATH'])
  self.guard('aosp-apk-only-no-store',self.c.dispatch,'store-details',{'package':'com.example.x','confirmed':True})
  self.guard('screen-capture-invalid',self.c.get_screen)
  self.guard('managed-stop-confirmation',self.c.stop,False)
  r=self.c.stop(True);self.assertEqual(r['state'],'private-session-removed');self.assertFalse(s.exists());self.assertTrue(self.source.exists());self.assertTrue(all(p.poll() is not None for p in self.n.procs))
  self.assertTrue((self.cache/'.player-android-cache').exists())
 def test_boot_timeout_cleanup(self):
  self.n.bad_boot=True;self.guard('managed-boot-timeout',self.c.start,True)
  self.assertIsNone(self.c.owned_path);self.assertTrue(all(p.poll() is not None for p in self.n.procs));self.assertTrue(self.source.exists())
 def test_launch_fail_owned_process_cleanup(self):
  self.n.fail_launch=True;self.guard('native-process-start-failed',self.c.start,True)
  self.assertIsNone(self.c.owned_path);self.assertTrue(all(p.poll() is not None for p in self.n.procs))
 def test_cleanup_withheld_if_port_stays(self):
  self.c.start(True);s=self.c.owned_path;self.n.keep_port=True
  self.assertEqual(self.c.stop(True)['state'],'cleanup-withheld');self.assertTrue(s.exists())
  self.n.keep_port=False;self.assertEqual(self.c.stop(True)['state'],'private-session-removed')
 def test_unmarked_cache_not_taken_over(self):
  self.cache.mkdir();(self.cache/'user-content').write_text('preserve')
  self.guard('cache-root-not-owned-by-player',self.c.start,True)
  self.assertEqual((self.cache/'user-content').read_text(),'preserve')
 def test_fresh_screen_guard_and_no_images(self):
  self.guard('fresh-screen-required',self.c.tap,{'screen_id':'x','x':0,'y':0,'confirmed':True})
  self.guard('screen-capture-invalid',strict_png,b'not a PNG')
 def test_safe_scope_does_not_delete_unrelated(self):
  self.guard('cleanup-path-outside-scope',safe_scope,self.source,self.cache,'session-','.player-session','x')
class ActualHTTP(unittest.TestCase):
 def test_real_cloud_preflight_and_local_ui(self):
  with tempfile.TemporaryDirectory() as tmp:
   root=Path(tmp)/'cache';c=ManagedController(root,None,'qa')
   server=LocalRuntime(c,token='qa-key');t=threading.Thread(target=server.serve_forever,daemon=True);t.start()
   def req(method,path,data=None,extra=None):
    h={'Authorization':'Bearer qa-key','Content-Type':'application/json'};h.update(extra or {})
    conn=HTTPConnection('127.0.0.1',server.server_port,timeout=4)
    try:conn.request(method,path,body=json.dumps(data) if data is not None else None,headers=h);r=conn.getresponse();return r.status,r.read()
    finally:conn.close()
   try:
    n,body=req('GET','/mobile-lab/index.html');self.assertEqual(n,200);self.assertIn(b'Android AOSP real',body);self.assertIn(b'runtime-live-screen',body);self.assertNotIn(b'id="runtime-store"',body)
    n,b=req('POST',API+'managed-preflight',{});self.assertEqual(n,200);x=json.loads(b);self.assertEqual(x['state'],'managed-preflight-blocked');self.assertFalse(x['android_real_transport'])
    n,b=req('POST',API+'managed-start',{'confirmed':True});self.assertEqual(n,422);self.assertIn('managed-preflight-blocked',json.loads(b)['error'])
    n,b=req('POST',API+'store-details',{'package':'com.example.x','confirmed':True});self.assertIn('aosp-apk-only',json.loads(b)['error'])
    self.assertEqual(req('POST',API+'managed-preflight',{},extra={'Origin':'https://example.invalid'})[0],403)
    self.assertFalse(root.exists())
   finally:server.shutdown();t.join(3);server.server_close();c.close()
if __name__=='__main__':unittest.main(verbosity=2)
