import argparse,json,tempfile,unittest,zipfile
from pathlib import Path
from unittest.mock import patch
import sys
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
import android_adapter as a

class AdapterTests(unittest.TestCase):
    def fixture(self,root,names):
        p=Path(root)/"fixture.apk"
        with zipfile.ZipFile(p,"w") as z:
            for n in names:z.writestr(n,b"arbitrary synthetic text, not a real APK")
        return p
    def test_inspect_and_hash(self):
        with tempfile.TemporaryDirectory() as d:
            p=self.fixture(d,["AndroidManifest.xml","classes.dex"])
            _,h=a.apk_info(p);self.assertEqual(len(h),64)
    def test_reject_non_manifest(self):
        with tempfile.TemporaryDirectory() as d:
            p=self.fixture(d,["foo"])
            with self.assertRaisesRegex(ValueError,"Estrutura"):a.apk_info(p)
    def test_reject_traversal(self):
        with tempfile.TemporaryDirectory() as d:
            p=self.fixture(d,["AndroidManifest.xml","../foo"])
            with self.assertRaisesRegex(ValueError,"insegura"):a.apk_info(p)
    def test_physical_denied(self):
        with patch.object(a,"call") as c:
            with self.assertRaisesRegex(ValueError,"emulator"):a.current_device("adb","R3PHYSICAL")
            c.assert_not_called()
    def test_bad_package_denied(self):
        with self.assertRaises(ValueError):a.verify_package("a.b;evil")
    def test_explicit_sha_and_approval(self):
        with tempfile.TemporaryDirectory() as d:
            p=self.fixture(d,["AndroidManifest.xml"])
            args=argparse.Namespace(package="com.example.fixture",apk=p,confirm_apk_sha256="0"*64,approve_emulator_install=True,serial="emulator-5554")
            with patch.object(a,"call") as c:
                with self.assertRaisesRegex(ValueError,"SHA"):a.run_apk(args)
                args.confirm_apk_sha256=a.apk_info(p)[1];args.approve_emulator_install=False
                with self.assertRaisesRegex(ValueError,"explícito"):a.run_apk(args)
                c.assert_not_called()
    def test_no_overwrite_guard(self):
        with tempfile.TemporaryDirectory() as d:
            p=self.fixture(d,["AndroidManifest.xml"])
            args=argparse.Namespace(package="com.example.fixture",apk=p,confirm_apk_sha256=a.apk_info(p)[1],approve_emulator_install=True,serial="emulator-5554")
            class R:
                returncode=0;stdout="com.example.fixture"
            class L:
                returncode=0;stdout="package:com.example.fixture"
            with patch.object(a,"tool",side_effect=lambda n:n),patch.object(a,"current_device",return_value=(["adb","-s",args.serial],{})),patch.object(a,"verify_installed",return_value=True),patch.object(a,"call",side_effect=[R(),L()]) as c:
                with self.assertRaisesRegex(ValueError,"já instalado"):a.run_apk(args)
                self.assertEqual(c.call_count,2)
if __name__=="__main__":unittest.main(verbosity=2)
