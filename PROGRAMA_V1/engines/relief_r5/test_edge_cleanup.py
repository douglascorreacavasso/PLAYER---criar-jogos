import unittest
import cv2
import numpy as np
import player_relief_r5 as P
from edge_cleanup import clean_lateral, render_clean, FIELDS
cv2.setNumThreads(1)

class EdgeTests(unittest.TestCase):
    def setUp(self):
        y,x=np.indices((96,96));g=np.uint8(110+35*np.cos(x*.4)+20*np.cos(y*.3))
        self.m=P.build(np.stack([g,g,g],-1),'brick',128)
    def test_unchanged_outside_band(self):
        lo,la=P.uvgrid(128);keep=(np.abs(lo)<=1.04)|(np.abs(lo)>=1.78)|(np.abs(la)>=1.28)
        q=clean_lateral(self.m)
        for k in FIELDS:
            np.testing.assert_array_equal(q[k][keep],self.m[k][keep])
            self.assertTrue(np.isfinite(q[k]).all())
        self.assertEqual(q['depth'],self.m['depth'])
        self.assertTrue(np.any(q['height']!=self.m['height']))
    def test_idempotence(self):
        q=clean_lateral(self.m);self.assertIs(clean_lateral(q),q)
    def test_mesh_topology_preserved(self):
        q=clean_lateral(self.m);v,f,uv=P.mesh(q,64,32);v0,f0,uv0=P.mesh(self.m,64,32)
        np.testing.assert_array_equal(f,f0);np.testing.assert_array_equal(uv,uv0)
        e=np.sort(np.concatenate([f[:,[0,1]],f[:,[1,2]],f[:,[2,0]]]),axis=1)
        self.assertTrue(np.all(np.unique(e,axis=0,return_counts=True)[1]==2))
    def test_antialias_and_light(self):
        q=clean_lateral(self.m);a=render_clean(q,64);b=render_clean(q,64,rotation=.25,light=[.75,.55,.42])
        self.assertEqual(a.shape,(64,64,3));self.assertEqual(a.dtype,np.uint8)
        self.assertGreater(np.abs(a.astype(float)-b).mean(),1)

if __name__=='__main__':unittest.main(verbosity=2)
