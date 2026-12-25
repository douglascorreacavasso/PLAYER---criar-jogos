import hashlib,io,zipfile,unittest,threading,http.client,json,tempfile
from pathlib import Path
from types import SimpleNamespace
from android_runtime import Guard
from android_bundle_audit import audit,parse_manifest,signer_set,SdkInspector
from runtime_server import LocalRuntime,API
from managed_android import ManagedController

PIN='a'*64
PKG='test.player.fixture'
def zipbytes(entries):
 b=io.BytesIO()
 with zipfile.ZipFile(b,'w',compression=zipfile.ZIP_DEFLATED) as z:
  for name,data in entries:z.writestr(name,data)
 return b.getvalue()
def apk(split='',abi='',version=1,deps='',pin=PIN,required=False):
 m=f'<manifest xmlns:android="http://schemas.android.com/apk/res/android" package="{PKG}" split="{split}" android:versionCode="{version}" android:isSplitRequired="{str(required).lower()}"><uses-sdk android:minSdkVersion="28"/>{deps}</manifest>'
 es=[('AndroidManifest.xml',m),('fixture-pin',pin)]
 if abi:es.append((f'lib/{abi}/fixture.so',b'own synthetic fixture'))
 return zipbytes(es)
def inspector(path):
 with zipfile.ZipFile(path) as z:
  out=parse_manifest(z.read('AndroidManifest.xml').decode());out['signers']=[z.read('fixture-pin').decode()]
 return out
def verify(data,kind='xapk',pkg=PKG,pins=PIN,rights='own-or-authorized',digest=None,host='x86_64',inventory=None):
 return audit(io.BytesIO(data),len(data),kind,pkg,digest or hashlib.sha256(data).hexdigest(),rights,pins,inspector,host,inventory or [])
def bundle(*parts):return zipbytes([(f'p{i}.apk',p) for i,p in enumerate(parts)])
class TestBundle(unittest.TestCase):
 def test_formats(self):
  for kind in ['xapk','apkm','apks']:
   with self.subTest(kind=kind):
    x=verify(bundle(apk(),apk('feature','arm64-v8a')),kind,inventory=[{'abi':'arm64-v8a','api':35}])
    self.assertEqual(x['state'],'audited-not-installed');self.assertEqual(x['selection']['common_conventional_abis'],['arm64-v8a'])
    self.assertFalse(x['selection']['backends'][0]['host_isa_matches']);self.assertEqual(x['selection']['backends'][0]['matching_images'],[35])
    self.assertTrue(x['publisher_pins_matched']);self.assertFalse(x['temporary_cache_retained'])
 def test_single(self):self.assertEqual(verify(apk(abi='armeabi-v7a'),'apk')['selection']['common_conventional_abis'],['armeabi-v7a'])
 def test_abi_alternatives(self):self.assertEqual(verify(bundle(apk(),apk('a','arm64-v8a'),apk('b','armeabi-v7a')))['selection']['state'],'abi-split-selection-required')
 def test_pin_optional(self):self.assertFalse(verify(bundle(apk()),pins=None)['publisher_pins_matched'])
 def test_dependencies(self):
  self.assertEqual(len(verify(bundle(apk(),apk('feature'),apk('config',deps='<uses-split android:name="feature"/>')))['parts']),3)
 def test_native_parser(self):
  self.assertEqual(signer_set('Signer #1 certificate SHA-256 digest: '+PIN),[PIN])
  with self.assertRaises(Guard):signer_set('unverified')
 def test_rejections(self):
  cases=[
   (bundle(apk()),{'digest':'b'*64},'bundle-sha-mismatch'),
   (bundle(apk()),{'rights':'unknown'},'authorization-invalid'),
   (bundle(apk()),{'pkg':'wrong.player.app'},'package-mismatch'),
   (bundle(apk()),{'pins':'b'*64},'expected-signer-mismatch'),
   (bundle(apk()),{'pins':'no'},'invalid-expected-signer'),
   (bundle(apk(),apk('x',pin='b'*64)),{},'split-signer-mismatch'),
   (bundle(apk(),apk('x',version=2)),{},'split-version-mismatch'),
   (bundle(apk('x')),{},'base-or-duplicate'),
   (bundle(apk(),apk()),{},'base-or-duplicate'),
   (bundle(apk(),apk('x',deps='<uses-split android:name="missing"/>')),{},'missing-or-cyclic'),
   (bundle(apk(),apk('x',deps='<uses-split android:name="x"/>')),{},'missing-or-cyclic'),
   (bundle(apk(required=True)),{},'required-splits-missing'),
   (zipbytes([('../base.apk',apk())]),{},'zip-invalid-path'),
   (zipbytes([('base.apk',apk()),('BASE.APK',apk())]),{},'zip-duplicate'),
   (zipbytes([('base.apk',apk()),('assets.obb',b'abc')]),{},'unsupported-bundle-member'),
   (bundle(apk(abi='mips')),{},'apk-native-layout'),
   (b'not-zip',{},'malformed-package'),
   (bundle(apk()),{'kind':'unknown'},'bundle-kind-unsupported')]
  for data,kwargs,err in cases:
   with self.subTest(err=err):
    with self.assertRaisesRegex(Guard,err):verify(data,**kwargs)
 def test_sdk_failure(self):
  with self.assertRaisesRegex(Guard,'sdk-apkanalyzer'):SdkInspector(SimpleNamespace(tool=lambda _:None))
 def test_native_sdk_wrapper(self):
  class Fake:
   def tool(self,n):return n
   def baseenv(self):return {}
   def run(self,args,**kwargs):
    text='<manifest xmlns:android="http://schemas.android.com/apk/res/android" package="'+PKG+'" android:versionCode="1"/>' if args[0]=='apkanalyzer' else 'Signer #1 certificate SHA-256 digest: '+PIN
    return SimpleNamespace(returncode=0,stdout=text)
   native=property(lambda self:self)
  with tempfile.TemporaryDirectory() as t:
   self.assertEqual(SdkInspector(Fake())(Path(t)/'fixture.apk')['signers'],[PIN])
class FakeRuntime:
 lock=threading.RLock()
 def bundle_audit(self,s,n,k,p,d,r,pins):return verify(s.read(n),k,p,pins,r,d)
class TestHttp(unittest.TestCase):
 def setUp(self):
  self.server=LocalRuntime(FakeRuntime(),0,token='fixture-token')
  self.thread=threading.Thread(target=self.server.serve_forever,daemon=True);self.thread.start()
 def tearDown(self):
  self.server.shutdown();self.server.server_close();self.thread.join()
 def request(self,updates=None):
  b=bundle(apk(),apk('feature','arm64-v8a'));h={'Authorization':'Bearer fixture-token','Content-Type':'application/octet-stream','X-APK-Kind':'xapk','X-APK-Package':PKG,'X-APK-SHA256':hashlib.sha256(b).hexdigest(),'X-APK-Authorization':'own-or-authorized','X-APK-Signers':PIN};h.update(updates or {})
  c=http.client.HTTPConnection('127.0.0.1',self.server.server_port,timeout=5)
  try:c.request('POST',API+'bundle-audit',body=b,headers=h);r=c.getresponse();return r.status,json.loads(r.read())
  finally:c.close()
 def test_http(self):self.assertEqual(self.request()[1]['state'],'audited-not-installed')
 def test_wrong_token(self):self.assertEqual(self.request({'Authorization':'Bearer invalid'})[0],401)
 def test_wrong_origin(self):self.assertEqual(self.request({'Origin':'https://other.example'})[0],403)
 def test_wrong_mime(self):self.assertEqual(self.request({'Content-Type':'application/json'})[0],422)
 def test_wrong_hash(self):self.assertEqual(self.request({'X-APK-SHA256':'b'*64})[0],422)
if __name__=='__main__':unittest.main()
