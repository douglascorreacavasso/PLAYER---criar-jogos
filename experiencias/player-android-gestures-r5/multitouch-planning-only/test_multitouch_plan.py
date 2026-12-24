import unittest
from multitouch_plan import make_plan,Guard
class Plan(unittest.TestCase):
 def p(self,**kw):
  d=dict(width=1080,height=1920,frame_id='fixture',age_ms=2,points=[[[300,800],[450,900]],[[800,1100],[650,1000]]],duration_ms=600,confirmed=True);d.update(kw);return make_plan(**d)
 def test_two_contacts_and_release(self):
  r=self.p();self.assertFalse(r['native_transport']);self.assertEqual(r['timeline'][0]['touches'][0]['identifier'],0);self.assertEqual(r['timeline'][0]['touches'][1]['identifier'],1);self.assertTrue(all(t['pressure']==0 for t in r['timeline'][-1]['touches']))
 def test_time(self):
  r=self.p();ts=[x['t_ms'] for x in r['timeline']];self.assertEqual(ts[0],0);self.assertEqual(ts[-2],600);self.assertEqual(ts[-1],640);self.assertEqual(ts,sorted(set(ts)))
 def test_naturally_oriented_view(self):
  for d in [dict(orientation='landscape'),dict(width=1920,height=1080)]:
   with self.assertRaises(Guard):self.p(**d)
 def test_stale(self):
  with self.assertRaises(Guard):self.p(age_ms=20001)
 def test_no_confirmation(self):
  with self.assertRaises(Guard):self.p(confirmed=False)
 def test_out_of_bounds(self):
  with self.assertRaises(Guard):self.p(points=[[[300,800],[1080,900]],[[800,1100],[650,1000]]])
 def test_contact_overlap(self):
  with self.assertRaises(Guard):self.p(points=[[[300,800],[450,900]],[[800,1100],[450,900]]])
 def test_duration_and_type(self):
  for d in [dict(duration_ms=0),dict(duration_ms=2001),dict(duration_ms=True)]:
   with self.assertRaises(Guard):self.p(**d)
if __name__=='__main__':unittest.main(verbosity=2)
