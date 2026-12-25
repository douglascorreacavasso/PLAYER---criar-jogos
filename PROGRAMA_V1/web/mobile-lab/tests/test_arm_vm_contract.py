import unittest
from arm_vm_contract import plan_arm_vm,REQUIRED_IMAGES,REQUIRED_GUEST

def artifact(build='aosp-1'):
 return {'sha256':'a'*64,'source':'official-aosp','board':'virt','abi':'arm64-v8a','build_id':build}
def plan(**kw):
 d={'backend':'cuttlefish-qemu','authority':'owned-isolated-vm',
    'host':{'qemu_system':True,'vhost_vsock':True,'network_backend':True,'host_package':True,'free_ram_mib':8192,'free_disk_mib':20000},
    'artifacts':{k:artifact() for k in REQUIRED_IMAGES},
    'guest':{k:True for k in REQUIRED_GUEST},
    'budget':{'ram_mib':4096,'disk_mib':12000,'vcpus':2,'boot_timeout_s':180,'network_mode':'isolated-local-adb-only','persistent_base':False}}
 d.update(kw);return plan_arm_vm(**d)
class VmContract(unittest.TestCase):
 def test_complete_is_only_plan(self):
  p=plan();self.assertEqual(p['state'],'plan-ready-for-reviewed-boot-not-verified')
  self.assertFalse(p['boot_executed']);self.assertFalse(p['adb_executed']);self.assertFalse(p['apk_install_allowed'])
 def test_gsi_only(self):
  p=plan(artifacts={'system':artifact()})
  self.assertEqual(p['state'],'blocked-planning');self.assertEqual(len(p['missing_artifacts']),len(REQUIRED_IMAGES)-1)
 def test_missing_vsock(self):
  h={'qemu_system':True,'vhost_vsock':False,'network_backend':True,'host_package':True,'free_ram_mib':8192,'free_disk_mib':20000}
  self.assertEqual(plan(host=h)['missing_host'],['vhost_vsock'])
 def test_custom_board_not_equated_to_cuttlefish(self):
  h={'qemu_system':True,'vhost_vsock':False,'network_backend':False,'host_package':False,'free_ram_mib':8192,'free_disk_mib':20000}
  self.assertEqual(plan(backend='own-aosp-virt',host=h)['state'],'plan-ready-for-reviewed-boot-not-verified')
 def test_missing_graphics(self):
  p=plan(guest={k:True for k in REQUIRED_GUEST if k!='graphics'});self.assertEqual(p['missing_guest_evidence'],['graphics'])
 def test_budget_not_met(self):
  h={'qemu_system':True,'vhost_vsock':True,'network_backend':True,'host_package':True,'free_ram_mib':4096,'free_disk_mib':5000}
  self.assertEqual(plan(host=h)['missing_host'],['ram_budget_plus_host_reserve','disk_budget'])
 def test_artifact_mismatch(self):
  a={k:artifact() for k in REQUIRED_IMAGES};a['vendor']=artifact('other')
  with self.assertRaisesRegex(ValueError,'mixed artifact'):plan(artifacts=a)
 def test_wrong_board(self):
  a=artifact();a['board']='ranchu'
  with self.assertRaisesRegex(ValueError,'board'):plan(artifacts={'system':a})
 def test_wrong_authority(self):
  with self.assertRaises(ValueError):plan(authority='automatic')
 def test_unbounded_network(self):
  b={'ram_mib':4096,'disk_mib':12000,'vcpus':2,'boot_timeout_s':180,'network_mode':'internet','persistent_base':False}
  with self.assertRaises(ValueError):plan(budget=b)
if __name__=='__main__':unittest.main()
