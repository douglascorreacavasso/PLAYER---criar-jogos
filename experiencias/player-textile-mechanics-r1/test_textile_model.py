import unittest,json,math,pathlib, numpy as np
from textile_model import shirt_grid,deform,dye,metrics
class Proof(unittest.TestCase):
 def setUp(self):self.uv,self.v,self.t=shirt_grid()
 def test_topology_original(self):
  self.assertTrue(len(self.v)>500);self.assertTrue(np.array_equal(self.uv,self.v[:,:2]));self.assertGreater(len(self.t),800)
 def test_all_modes_finite_and_same_uv_count(self):
  for mode in ('flat','rigid_yaw','planar_twist','accordion','roll'):
   q=deform(self.v,mode,.8);self.assertEqual(q.shape,self.v.shape);self.assertTrue(np.isfinite(q).all())
 def test_rigid_preserves_edges(self):
  m=metrics(self.v,deform(self.v,'rigid_yaw',.6),self.t);self.assertLess(m['max_edge_strain'],1e-12);self.assertGreater(m['depth_span'],.5)
 def test_rigid_projection_area_cosine(self):
  rest=metrics(self.v,self.v,self.t)['projected_tri_area_sum'];m=metrics(self.v,deform(self.v,'rigid_yaw',.6),self.t)
  self.assertAlmostEqual(m['projected_tri_area_sum']/rest,math.cos(.6*math.pi/2),places=12)
 def test_twist_preserves_pivot_radius_but_not_edges(self):
  q=deform(self.v,'planar_twist',.5);self.assertTrue(np.allclose(np.linalg.norm(q[:,:2],axis=1),np.linalg.norm(self.v[:,:2],axis=1)));self.assertEqual(float(np.ptp(q[:,2])),0)
  self.assertGreater(metrics(self.v,q,self.t)['max_edge_strain'],.1)
 def test_twist_differential_angle(self):
  pts=np.array([[.2,0,0],[.8,0,0]]);q=deform(pts,'planar_twist',.2)
  a=np.arctan2(q[:,1],q[:,0]);self.assertGreater(abs(a[0]-a[1]),.2)
 def test_accordion_width_and_depth(self):
  q=deform(self.v,'accordion',.85);self.assertLess(np.ptp(q[:,0]),.5*np.ptp(self.v[:,0]));self.assertGreater(np.ptp(q[:,2]),.1)
 def test_roll_bent_depth_and_near_preserved_edges(self):
  q=deform(self.v,'roll',.8);m=metrics(self.v,q,self.t);self.assertGreater(m['depth_span'],.2);self.assertLess(m['max_edge_strain'],.02)
 def test_zero_identity(self):
  for mode in ('rigid_yaw','planar_twist','accordion','roll'):self.assertTrue(np.array_equal(deform(self.v,mode,0),self.v))
 def test_dye_front_layer_and_repeatability(self):
  uv=np.array([[0.,0.],[0.,.1],[.1,.1]]);w=np.array([[0,0,1],[0,0,0],[.1,.1,0]])
  p=np.ones((3,3));a,i=dye(uv,w,p,[0,0],.2,[1,0,0]);b,j=dye(uv,w,p,[0,0],.2,[1,0,0]);self.assertIn(0,i);self.assertNotIn(1,i);self.assertTrue(np.array_equal(a,b));self.assertTrue(np.array_equal(i,j));self.assertTrue(np.array_equal(a[1],p[1]))
 def test_dye_keeps_material_identity_on_unfold(self):
  q=deform(self.v,'accordion',.9);base=np.ones((len(q),3));p,i=dye(self.uv,q,base,[0,0],.2,[0,.2,1])
  self.assertGreater(len(i),0);self.assertTrue(np.array_equal(self.uv,self.v[:,:2]));self.assertGreater(np.count_nonzero(p!=base),0)
 def test_invalid_inputs(self):
  for v in (float('nan'),2):
   with self.assertRaises(ValueError):deform(self.v,'roll',v)
  with self.assertRaises(ValueError):deform(self.v,'nonsense',.3)
  with self.assertRaises(ValueError):dye(self.uv,self.v,np.ones((len(self.v),3)),[0,0],-1,[1,0,0])
if __name__=='__main__':
 suite=unittest.defaultTestLoader.loadTestsFromTestCase(Proof);result=unittest.TextTestRunner(verbosity=2).run(suite)
 u,v,t=shirt_grid();m={k:metrics(v,deform(v,k,.7),t) for k in ('flat','rigid_yaw','planar_twist','accordion','roll')}
 pathlib.Path('mechanics-proof.json').write_text(json.dumps({'tests':result.testsRun,'failures':len(result.failures),'errors':len(result.errors),'vertices':len(v),'triangles':len(t),'metrics':m,'scope':'synthetic authored geometry; not calibrated game replication'},indent=2),encoding='utf8')
 raise SystemExit(0 if result.wasSuccessful() else 1)
