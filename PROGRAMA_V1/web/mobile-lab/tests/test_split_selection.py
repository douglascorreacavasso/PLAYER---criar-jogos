import unittest
from android_split_selection import alternatives

def part(name,abi='',target='',feature=False,code=False,deps=()):
 return {'split':name,'abis':[abi] if abi else [],'config_for_split':target,'is_feature':feature,'has_code':code,'dependencies':list(deps)}
def fixture():
 return [part(''),part('feature',feature=True),part('feature.config.arm64_v8a','arm64-v8a','feature',deps=['feature']),part('feature.config.armeabi_v7a','armeabi-v7a','feature',deps=['feature'])]
class Selection(unittest.TestCase):
 def test_explicit_two(self):self.assertEqual(len(alternatives(fixture())['proposals']),2)
 def test_feature_identity_required(self):
  p=fixture();p[1]['is_feature']=False;self.assertEqual(alternatives(p)['state'],'no-explicit-feature-abi-group')
 def test_no_name_guess(self):
  p=fixture();p[2]['split']='unknown';p[3]['split']='unrelated';self.assertEqual(alternatives(p)['state'],'no-explicit-feature-abi-group')
 def test_no_code_in_variant(self):
  p=fixture();p[2]['has_code']=True;p[3]['has_code']=True;self.assertEqual(alternatives(p)['state'],'no-explicit-feature-abi-group')
 def test_other_part_depends_on_excluded(self):
  p=fixture()+[part('extra',deps=['feature.config.arm64_v8a'])];self.assertEqual([x['abi'] for x in alternatives(p)['proposals']],['arm64-v8a'])
 def test_conflicting_unclassified_part(self):
  p=fixture()+[part('unknown','x86_64')];self.assertEqual(alternatives(p)['state'],'no-consistent-explicit-selection')
 def test_other_group_requires_same_abi(self):
  p=fixture()+[part('other',feature=True),part('other.config.armeabi_v7a','armeabi-v7a','other',deps=['other'])];self.assertEqual([x['abi'] for x in alternatives(p)['proposals']],['armeabi-v7a'])
if __name__=='__main__':unittest.main()
