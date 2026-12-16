import unittest
import numpy as np
import perception_r12 as P

class Tests(unittest.TestCase):
    def setUp(self):
        self.rgb=np.full((64,64,3),35,np.uint8)
        self.m=P.reviewed_support((64,64),[[(.2,.2),(.8,.2),(.8,.8),(.2,.8)]])
    def test_dark_support(self):
        self.rgb[self.m]=5
        o=P.observe(self.rgb,self.m)
        np.testing.assert_array_equal(o['solid'],self.m)
        self.assertFalse(o['fx'].any());self.assertIsNone(o['light_direction'])
    def test_hole(self):
        m=P.reviewed_support((64,64),[[(.1,.1),(.9,.1),(.9,.9),(.1,.9)],[(.4,.4),(.6,.4),(.6,.6),(.4,.6)]])
        self.assertFalse(m[32,32]);self.assertTrue(m[16,16])
    def test_fx_no_shadow(self):
        self.rgb[5,5]=[245,160,15];self.rgb[20,20]=[250,200,10]
        o=P.observe(self.rgb,self.m,np.ones_like(self.m))
        self.assertTrue(o['fx'][5,5]);self.assertFalse(o['solid'][5,5]);self.assertTrue(o['fx'][20,20]);self.assertEqual(o['shadow_cue'][20,20],0)
        a=P.composite(self.rgb,o);b=P.composite(self.rgb,o,shade=np.zeros_like(self.m,float))
        np.testing.assert_array_equal(a[5,5],b[5,5]);np.testing.assert_array_equal(a[20,20],b[20,20])
        self.assertTrue((a[32,32]!=b[32,32]).any())
    def test_known_direction(self):
        rng=np.random.default_rng(7);n=rng.normal(size=(40,40,3));n/=np.linalg.norm(n,axis=-1,keepdims=True)
        light=np.array([.4,.5,.7]);light/=np.linalg.norm(light);y=.5+.25*(n@light)
        result=P.fit_direction(n,y,np.ones(y.shape,bool));self.assertGreater(np.dot(result['direction'],light),.99999)
    def test_unknown_direction(self):
        n=np.zeros((40,40,3));n[...,2]=1
        self.assertIsNone(P.fit_direction(n,np.ones((40,40))*.5,np.ones((40,40),bool)))
    def test_audit(self):
        a=self.m.copy();a[:32]=False
        self.assertGreater(P.silhouette_audit(a,self.m)['missing'],0)
        self.assertEqual(P.silhouette_audit(self.m,self.m)['iou'],1)
    def test_invalid(self):
        with self.assertRaises(ValueError):P.observe(self.rgb,np.zeros_like(self.m))
        with self.assertRaises(ValueError):P.reviewed_support((64,64),[[(0,0),(2,0),(1,1)]])
if __name__=='__main__':unittest.main(verbosity=2)
