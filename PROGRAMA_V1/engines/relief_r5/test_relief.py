import unittest
import numpy as np
import cv2
import player_relief_r5 as P
cv2.setNumThreads(1)
class ReliefTests(unittest.TestCase):
    def setUp(self):
        y,x=np.indices((96,96));g=(90+30*np.cos(x*.6)+20*np.cos(y*.45)).astype(np.uint8);self.rgb=np.stack([g,np.uint8(g*.7),np.uint8(g*.5)],-1);self.m=P.build(self.rgb,'brick',128)
    def test_mesh_closed_and_positive(self):
        v,f,uv=P.mesh(self.m,64,32);self.assertEqual(len(v),1986);self.assertEqual(len(f),3968)
        e=np.sort(np.concatenate([f[:,[0,1]],f[:,[1,2]],f[:,[2,0]]]),axis=1);self.assertTrue(np.all(np.unique(e,axis=0,return_counts=True)[1]==2));self.assertGreater(np.ptp(np.linalg.norm(v,axis=1)),.005)
        a=v[f];self.assertGreater(np.min(np.einsum('ij,ij->i',np.cross(a[:,1]-a[:,0],a[:,2]-a[:,0]),a.mean(1))),0)
    def test_light_and_shadow(self):
        a,i=P.render(self.m,96);b,_=P.render(self.m,96,light=[.7,.5,.4]);c,_=P.render(self.m,96,shadow=False)
        self.assertGreater(np.abs(a.astype(float)-b).mean(),1);self.assertGreater(np.abs(a.astype(float)-c).mean(),.1);self.assertTrue(np.any(i['visibility'][i['mask']]<.5))
    def test_relief_changes_geometry(self):
        _,a=P.render(self.m,96);_,b=P.render(self.m,96,displacement=False);k=a['mask']&b['mask'];self.assertGreater(np.abs(a['depth'][k]-b['depth'][k]).mean(),.001)
    def test_refine_gate(self):
        _,_,e,_=P.refine(self.rgb,self.m,2);self.assertTrue(all(a>=b for a,b in zip(e,e[1:])))
    def test_floor_and_rotation(self):
        a,_=P.render(self.m,96,ground=True);b,_=P.render(self.m,96,rotation=.6,ground=True);self.assertGreater(np.abs(a.astype(float)-b).mean(),1)
    def test_validation(self):
        with self.assertRaises(ValueError):P.build(self.rgb,'invalid',128)
if __name__=='__main__':unittest.main(verbosity=2)
