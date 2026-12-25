import unittest
from arm_adb_contract import plan_arm_adb

def plan(**kw):
    p={'authority':'owned-isolated-arm-host','serial':'emulator-5554','port':19111,'requested_abi':'arm64-v8a','min_sdk':28};p.update(kw);return plan_arm_adb(**p)
def obs(**kw):
    a={'state':'device','sys.boot_completed':'1','ro.product.cpu.abilist':'arm64-v8a,armeabi-v7a','ro.build.version.sdk':'35'};a.update(kw);return a
class Contract(unittest.TestCase):
 def test_loopback_and_scope(self):
  x=plan();self.assertEqual(x['state'],'read-only-probe-plan');self.assertFalse(x['may_install']);self.assertFalse(x['transport_executed'])
  self.assertEqual(len(x['read_only_commands']),4)
  for c in x['read_only_commands']:self.assertEqual(c[:7],['adb','-H','127.0.0.1','-P','19111','-s','emulator-5554'])
 def test_observation_not_proof(self):self.assertEqual(plan(observed=obs())['state'],'observations-compatible-not-verified')
 def test_abi_is_explicit(self):self.assertEqual(plan(requested_abi='armeabi-v7a',observed=obs(**{'ro.product.cpu.abilist':'arm64-v8a'}))['state'],'observations-incompatible')
 def test_min_api(self):self.assertEqual(plan(observed=obs(**{'ro.build.version.sdk':'24'}))['state'],'observations-incompatible')
 def test_boot(self):self.assertEqual(plan(observed=obs(**{'sys.boot_completed':'0'}))['state'],'observations-incompatible')
 def test_unauthorized(self):self.assertEqual(plan(observed=obs(state='unauthorized'))['state'],'observations-incompatible')
 def test_reject_bad_input(self):
  for kw in [{'authority':'automatic'},{'serial':'host.example:5555'},{'serial':'-s'},{'port':True},{'requested_abi':'x86'},{'min_sdk':0},{'observed':obs(**{'ro.product.cpu.abilist':'ARM64'})},{'observed':obs(**{'ro.build.version.sdk':'28;bad'})},{'observed':obs(**{'extra':'x'})}]:
   with self.subTest(kw=kw):
    with self.assertRaises(ValueError):plan(**kw)
if __name__=='__main__':unittest.main()
