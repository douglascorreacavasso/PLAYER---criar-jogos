import unittest
import numpy as np
from ota_texture import generate_from_roi, observe, metrics
from ota.surface_observation import inspect_surface

class TextureTests(unittest.TestCase):
    def setUp(self):
        self.a=np.random.default_rng(7).integers(0,256,(80,96,3),dtype=np.uint8)
        self.roi=(8,8,64,48)
    def test_native_patch(self):
        p,e=inspect_surface(self.a,self.roi,confirmed=True)
        self.assertEqual(p.shape,(48,64,3));self.assertEqual(e['native_size'],[64,48]);self.assertIsNone(e['metric_depth'])
        p[:]=0;self.assertTrue(self.a.any())
    def test_unconfirmed(self):
        with self.assertRaises(ValueError):generate_from_roi(self.a,self.roi)
    def test_bad_roi(self):
        with self.assertRaises(ValueError):inspect_surface(self.a,(-1,0,64,48),confirmed=True)
    def test_seed(self):
        a,e=generate_from_roi(self.a,self.roi,confirmed=True,seed=3)
        b,_=generate_from_roi(self.a,self.roi,confirmed=True,seed=3)
        c,_=generate_from_roi(self.a,self.roi,confirmed=True,seed=4)
        self.assertTrue(np.array_equal(a,b));self.assertFalse(np.array_equal(a,c));self.assertFalse(e['certified'])
        self.assertEqual(e['metrics']['quantile_mae'],0)
        self.assertFalse(np.array_equal(a,self.a[8:56,8:72]))
    def test_structural(self):
        for kind in ('brick','stone','boards','leather'):
            b,e=generate_from_roi(self.a,self.roi,confirmed=True,kind=kind)
            self.assertEqual(b.shape,(48,64,3));self.assertEqual(b.dtype,np.uint8);self.assertEqual(e['map_type'],'observed_appearance_not_albedo')
    def test_mask(self):
        a=np.zeros((80,96,3),np.uint8);a[25:55,30:65]=[180,120,40]
        m,e=observe(a,(20,15,55,50));self.assertGreater(e['foreground_fraction'],.2);self.assertEqual(m.shape,a.shape[:2])
    def test_shape(self):
        with self.assertRaises(ValueError):metrics(self.a,self.a[:40])

if __name__=='__main__':unittest.main(verbosity=2)
