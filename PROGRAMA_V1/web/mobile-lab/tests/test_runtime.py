"""Native adapter fixture tests; fake ADB subprocess responses are not Android executions."""
import hashlib,io,json,re,subprocess,sys, tempfile,threading,unittest,zipfile
from pathlib import Path
from http.client import HTTPConnection
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from android_runtime import *
from runtime_server import LocalRuntime,API
P='com.test.player.demo';EXISTING='com.test.original';SIGNER='b'*64
def apk(manifest=True):
 out=io.BytesIO()
 with zipfile.ZipFile(out,'w') as z:
  if manifest:z.writestr('AndroidManifest.xml','synthetic contract fixture, NOT an Android APK')
  z.writestr('classes.dex','synthetic')
 return out.getvalue()
class Fake:
 def __init__(self):self.calls=[];self.serial='emulator-5554';self.qemu='1';self.name='PLAYER_Test';self.boot_code='12345678-1234-1234-1234-123456789abc';self.booted='1';self.apps={EXISTING};self.store=True;self.ok_signature=True;self.manifest=P;self.owners=set();self.error_install=False;self.error_uninstall=False;self.launcher=None
 def tool(self,k):return 'fixture-'+k
 def doctor(self):return {'available':{k:True for k in TOOLS},'sdk_system_images':False,'notice':'FIXTURE'}
 def run(self,a,timeout=15):
  self.calls.append(a)
  def r(s='',n=0):return subprocess.CompletedProcess(a,n,s,'')
  if a[0]=='fixture-apkanalyzer':return r(self.manifest+'\n')
  if a[0]=='fixture-apksigner':return r('Signer #1 certificate SHA-256 digest: '+SIGNER+'\n',0 if self.ok_signature else 1)
  if a==['fixture-adb','devices','-l']:return r('List of devices attached\n'+self.serial+' device product:sdk\nphysical123 device\n')
  assert a[:3]==['fixture-adb','-s','emulator-5554'],a
  c=a[3:]
  if c==['shell','getprop','ro.kernel.qemu']:return r(self.qemu)
  if c==['emu','avd','name']:return r(self.name+'\nOK\n')
  if c==['shell','getprop','sys.boot_completed']:return r(self.booted)
  if c==['shell','cat','/proc/sys/kernel/random/boot_id']:return r(self.boot_code)
  if c==['shell','getprop','ro.build.version.sdk']:return r('35')
  if c==['shell','pm','list','packages','-3','--user','0']:return r('\n'.join('package:'+k for k in sorted(self.apps)))
  if c[:5]==['shell','pm','list','packages','-3'] and '-i' in c:return r('package:'+c[-1]+'  installer=com.android.vending' if c[-1] in self.owners else '')
  if c[:5]==['shell','pm','path','--user','0']:
   return r('package:/data/app/base.apk\n') if c[-1] in self.apps or (c[-1]==STORE and self.store) else r('',1)
  if c[:5]==['shell','cmd','package','resolve-activity','--brief']:return r(self.launcher or c[-1]+'/.MainActivity\n')
  if c[:4]==['shell','am','start','-W']:return r('Status: ok\n')
  if c[0]=='install':
   if self.error_install:return r('Failure',1)
   self.apps.add(self.manifest);return r('Success\n')
  if c[0]=='uninstall':
   if self.error_uninstall:return r('Failure',1)
   self.apps.remove(c[1]);return r('Success\n')
  self.fail=a;raise AssertionError(a)
class FixtureTests(unittest.TestCase):
 def setUp(self):
  self.f=Fake();self.s=AndroidSession('emulator-5554','PLAYER_Test',True,backend=self.f)
 def tearDown(self):self.s.close()
 def assertGuard(self,code,fn,*a):
  with self.assertRaises(Guard) as e:fn(*a)
  self.assertEqual(str(e.exception),code)
 def stage(self,raw=None,pkg=P):
  raw=apk() if raw is None else raw
  return self.s.stage(io.BytesIO(raw),len(raw),pkg,sha(raw),'own-or-authorized')['apk']
 def test_disposable_guard(self):
  with self.assertRaises(Guard):AndroidSession('physical123','PLAYER_Test',True,backend=self.f)
  x=AndroidSession(backend=self.f)
  try:self.assertGuard('disposable-avd-approval-required',x.connect);self.assertEqual(self.f.calls,[])
  finally:x.close()
 def test_target_name_and_boot_guards(self):
  self.f.qemu='0';self.assertGuard('not-an-emulator',self.s.connect);self.f.qemu='1'
  self.f.name='OtherAVD';self.assertGuard('avd-name-mismatch',self.s.connect);self.f.name='PLAYER_Test'
  self.f.booted='0';self.assertGuard('boot-incomplete',self.s.connect);self.f.booted='1'
  self.s.connect();self.f.boot_code='00000000-1234-1234-1234-123456789abc'
  self.assertGuard('avd-restarted-reconnect-process',self.s.list_apps)
 def test_temporary_apk_lifecycle(self):
  self.s.connect();info=self.stage()
  self.assertNotIn(P,self.f.apps);self.assertTrue(info['signature_validated']);self.assertFalse(info['publisher_identity_verified'])
  self.assertGuard('install-confirmation-required',self.s.install,info['id'],info['sha256'],info['signers'],False)
  self.assertGuard('install-pin-mismatch',self.s.install,info['id'],info['sha256'],['c'*64],True)
  r=self.s.install(info['id'],info['sha256'],info['signers'],True);self.assertEqual(r['state'],'verified-installed');self.assertEqual(list(Path(self.s.temp.name).iterdir()),[])
  self.assertEqual(self.s.launch(P,True)['state'],'started')
  x=self.s.list_apps();self.assertTrue(next(a for a in x['apps'] if a['package']==P)['temporary_managed'])
  self.assertGuard('uninstall-protected-or-unconfirmed',self.s.uninstall,EXISTING,True)
  self.assertEqual(self.s.uninstall(P,True)['state'],'verified-removed');self.assertNotIn(P,self.f.apps)
  self.assertIn(EXISTING,self.f.apps);self.assertEqual([r['action'] for r in self.s.receipts],['connect','stage','install','launch','uninstall']);self.assertTrue(all(r['transport_kind']=='synthetic-fixture' and r['android_real_transport'] is False for r in self.s.receipts))
 def test_bad_apk_and_signer_cleanup(self):
  raw=apk()
  self.assertGuard('apk-authorization-required',self.s.stage,io.BytesIO(raw),len(raw),P,sha(raw),'unknown')
  self.assertGuard('apk-sha-mismatch',self.s.stage,io.BytesIO(raw),len(raw),P,'c'*64,'own-or-authorized')
  self.assertGuard('apk-inspection-failed',self.stage,b'not a zip')
  self.f.manifest='com.test.notmatch';self.assertGuard('apk-manifest-package-mismatch',self.stage)
  self.f.manifest=P;self.f.ok_signature=False;self.assertGuard('adb-or-sdk-rejected',self.stage)
  self.assertEqual(list(Path(self.s.temp.name).iterdir()),[])
 def test_preexisting_and_rejection(self):
  self.f.manifest=EXISTING;self.s.connect();data=self.stage(pkg=EXISTING)
  self.assertGuard('preexisting-or-installed-package',self.s.install,data['id'],data['sha256'],data['signers'],True)
  self.s.discard(data['id']);self.f.manifest=P;data=self.stage();self.f.error_install=True
  self.assertGuard('adb-or-sdk-rejected',self.s.install,data['id'],data['sha256'],data['signers'],True)
  self.assertNotIn(P,self.s.owned);self.assertEqual(sum('install' in a for a in self.f.calls),1)
 def test_store_scope_adopt(self):
  self.s.connect()
  self.assertGuard('store-adoption-not-eligible',self.s.adopt_store,P,True)
  self.assertGuard('invalid-query',self.s.store,'search','x; shell')
  self.assertGuard('invalid-package',self.s.store,'details','x; shell')
  self.f.store=False;self.assertGuard('play-store-not-installed-in-avd',self.s.store,'details',P)
  self.f.store=True
  r=self.s.store('details',P);self.assertFalse(r['installed'])
  self.assertNotIn(P,self.f.apps)
  self.f.apps.add(P)
  self.assertGuard('installer-identity-unverified',self.s.adopt_store,P,True)
  self.f.owners.add(P);self.assertEqual(self.s.adopt_store(P,True)['state'],'verified-installed')
  self.assertEqual(self.s.uninstall(P,True)['state'],'verified-removed')
 def test_blocked_receipt_via_dispatch(self):
  self.assertGuard('connect-avd-first',self.s.dispatch,'launch',{'package':P,'confirmed':True})
  r=self.s.receipts[-1];self.assertEqual(r['state'],'blocked');self.assertEqual(r['reason'],'connect-avd-first');self.assertFalse(r['android_real_transport'])
 def test_reopen_cache_selection(self):
  item=self.stage();x=self.s.dispatch('staged',{})
  self.assertEqual(x['items'],[item]);self.s.dispatch('discard-stage',{'id':item['id']});self.assertEqual(self.s.dispatch('staged',{})['items'],[])
 def test_changed_temp_file(self):
  self.s.connect();info=self.stage()
  f=Path(self.s.temp.name)/(info['id']+'.apk');f.write_bytes(apk(False))
  # malformed file refuses before adb install; prior helper raises ValueError.
  with self.assertRaises((Guard,ValueError)):self.s.install(info['id'],info['sha256'],info['signers'],True)
  self.assertFalse(any('install' in a for a in self.f.calls))
 def test_launch_and_uninstall_errors(self):
  self.s.connect();info=self.stage();self.s.install(info['id'],info['sha256'],info['signers'],True)
  self.f.launcher='com.other.app/.MainActivity\n';self.assertGuard('launcher-component-unverified',self.s.launch,P,True)
  self.f.error_uninstall=True;self.assertGuard('adb-or-sdk-rejected',self.s.uninstall,P,True)
  self.assertIn(P,self.s.owned)
class ActualHTTP(unittest.TestCase):
 def setUp(self):
  self.s=AndroidSession();self.server=LocalRuntime(self.s,token='qa-token-ephemeral');self.t=threading.Thread(target=self.server.serve_forever,daemon=True);self.t.start()
 def tearDown(self):self.server.shutdown();self.t.join(3);self.server.server_close();self.s.close()
 def call(self,method,path,body=None,headers=None):
  c=HTTPConnection('127.0.0.1',self.server.server_port,timeout=4)
  try:
   c.request(method,path,body=body,headers=headers or {});r=c.getresponse();return r.status,r.read()
  finally:c.close()
 def h(self):return {'Content-Type':'application/json','Authorization':'Bearer qa-token-ephemeral'}
 def test_actual_entrypoint(self):
  status,body=self.call('GET','/mobile-lab/index.html');self.assertEqual(status,200);self.assertIn(b'android-runtime-ui.js',body);self.assertIn(b'runtime-connect',body)
  self.assertEqual(self.call('GET','/player-rip42/index.html')[0],200)
  self.assertEqual(self.call('GET','/mobile-lab/android_runtime.py')[0],404)
 def test_actual_doctor_and_refusal(self):
  n,b=self.call('POST',API+'doctor',b'{}',self.h());x=json.loads(b);self.assertEqual(n,200);self.assertEqual(x['state'],'probe-only');self.assertFalse(x['connected'])
  n,b=self.call('POST',API+'connect',b'{}',self.h());self.assertEqual(n,422);self.assertEqual(json.loads(b)['error'],'disposable-avd-approval-required')
  self.assertEqual(len(self.s.receipts),1);self.assertEqual(self.s.receipts[0]['state'],'blocked');self.assertFalse(self.s.receipts[0]['android_real_transport'])
 def test_actual_api_boundaries(self):
  self.assertEqual(self.call('POST',API+'doctor',b'{}',{'Content-Type':'application/json'})[0],401)
  self.assertEqual(self.call('POST',API+'doctor',b'{}',{**self.h(),'Origin':'https://example.invalid'})[0],403)
  self.assertEqual(self.call('POST',API+'doctor',b'{}',{**self.h(),'Host':'example.invalid'})[0],403)
  self.assertEqual(self.call('POST',API+'doctor',b'{"x":1,"x":2}',self.h())[0],422)
  self.assertEqual(self.call('POST',API+'doctor',b'{"extra":true}',self.h())[0],422)
  self.assertEqual(self.call('GET',API+'connect')[0],405)
if __name__=='__main__':unittest.main(verbosity=2)
