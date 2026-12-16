import unittest
import numpy as np
from volume_r13 import build,audit,emission
from render_r13 import render
from light_fx_r13 import fit_point,sparks_at

class Tests(unittest.TestCase):
    def setUp(self):
        y,x=np.indices((80,80));self.mask=(x-40)**2+(y-40)**2<30**2;self.rgb=np.stack([100+20*np.sin(x*.6),90+20*np.sin(x*.6),80+20*np.sin(x*.6)],-1).astype(np.uint8)
    def test_all_volumes(self):
        for kind in ('shield','pillar','banner','disk'):
            v,f,c,s=build(self.rgb,self.mask,kind,80);self.assertGreater(s['volume_relative'],0);self.assertEqual(audit(v,f),{'nonmanifold_edges':0,'degenerate_faces':0})
    def test_relight(self):
        v,f,c,_=build(self.rgb,self.mask,'disk',80);a,m=render(v,f,c,clay=True,size=100,light=(.7,.7,.5));b,n=render(v,f,c,clay=True,size=100,light=(-.7,.7,.5));np.testing.assert_array_equal(m,n);self.assertGreater(np.abs(a.astype(float)-b).mean(),1)
    def test_rotation(self):
        v,f,c,_=build(self.rgb,self.mask,'shield',80);_,m=render(v,f,c,size=100);_,n=render(v,f,c,size=100,angle=70);self.assertGreater(np.count_nonzero(m!=n),100)
    def test_emission(self):
        self.rgb[:]=[35,30,20];self.rgb[3:5,3:5]=[255,180,20];a,c,s=emission(self.rgb,self.mask,np.ones_like(self.mask));self.assertGreater(a[3,3],.12);self.assertFalse(self.mask[3,3]);self.assertEqual(len(s),1)
        self.assertNotEqual(sparks_at(s,0,80),sparks_at(s,.3,80));self.assertEqual(sparks_at(s,0,80),sparks_at(s,0,80))
    def test_point(self):
        x,y=np.meshgrid(np.linspace(-1,1,24),np.linspace(-1,1,24));p=np.stack([x.ravel(),y.ravel(),np.zeros(x.size)],-1);n=np.zeros_like(p);n[:,2]=1;true=np.array([.5,.7,1.7]);d=true-p;val=.1+.6*d[:,2]/np.linalg.norm(d,axis=1)**3;q=np.array([true,[0,0,2],[-.5,.7,1.7],[.5,-.7,1.7],[.5,.7,2.3]]);fit=fit_point(p,n,val,q);np.testing.assert_allclose(fit['position'],true);self.assertLess(fit['heldout_rmse'],1e-10);self.assertIsNone(fit_point(p,n,np.full(len(p),.4),q))
    def test_invalid(self):
        with self.assertRaises(ValueError):build(self.rgb,self.mask,'unknown',80)
if __name__=='__main__':unittest.main(verbosity=2)
