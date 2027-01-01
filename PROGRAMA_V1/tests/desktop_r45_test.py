"""Real local HTTP process and data retention regression; frozen build tested in CI."""
import hashlib, json, os, subprocess, sys, tempfile, unittest
from pathlib import Path

ROOT=Path(__file__).resolve().parents[1]
class DesktopTest(unittest.TestCase):
    def test_assets_and_data_reopen(self):
        with tempfile.TemporaryDirectory() as tmp:
            root=Path(tmp);env={**os.environ,"PLAYER_DATA_DIR":str(root/"data"),"PLAYER_RECIPE_GRAPH":"0"}
            reports=[]
            for n in range(2):
                report=root/f"report-{n}.json"
                subprocess.run([sys.executable,str(ROOT/"desktop.py"),"--self-test",str(report)],env=env,check=True,timeout=60)
                reports.append(json.loads(report.read_text(encoding="utf-8")))
            self.assertEqual([r["status"] for r in reports],["PASS","PASS"])
            self.assertEqual([r["existingProject"] for r in reports],[False,True])
            self.assertEqual(reports[0]["assets"],reports[1]["assets"])
            self.assertEqual(reports[1]["projectRevision"],1)
            for r in reports:
                self.assertEqual(r["recipeGraph"]["status"],"ABSTAINED_DISABLED_SOURCE")
                self.assertEqual(r["recipeGraph"]["httpStatus"],503)
                self.assertFalse(r["recipeGraph"]["nativeValidated"])
                self.assertIsNone(r["recipeGraph"]["microtest"])
    def test_selftest_requires_explicit_data_dir(self):
        with tempfile.TemporaryDirectory() as tmp:
            env=dict(os.environ);env.pop("PLAYER_DATA_DIR",None)
            result=subprocess.run([sys.executable,str(ROOT/"desktop.py"),"--self-test",str(Path(tmp)/"report.json")],env=env,capture_output=True,timeout=10)
            self.assertNotEqual(result.returncode,0)
            self.assertFalse((Path(tmp)/"report.json").exists())
    def test_selftest_fail_closed_without_gui(self):
        with tempfile.TemporaryDirectory() as tmp:
            root=Path(tmp); invalid=root/"invalid-data";invalid.write_text("not directory",encoding="utf-8")
            env={**os.environ,"PLAYER_DATA_DIR":str(invalid),"PLAYER_RECIPE_GRAPH":"0"}
            report=root/"failure.json"
            proc=subprocess.run([sys.executable,str(ROOT/"desktop.py"),"--self-test",str(report)],env=env,capture_output=True,timeout=10)
            self.assertEqual(proc.returncode,1)
            proof=json.loads(report.read_text(encoding="utf-8"))
            self.assertEqual(proof["status"],"FAIL")
            self.assertIn(proof["errorType"],("FileExistsError","NotADirectoryError"))
            invalid_report=root/"malformed.json"
            proc=subprocess.run([sys.executable,str(ROOT/"desktop.py"),"--self-test",str(invalid_report),"unexpected"],env=env,capture_output=True,timeout=10)
            self.assertEqual(proc.returncode,2)
            self.assertFalse(invalid_report.exists())
    def test_recipe_source_enabled_real_worker(self):
        # Source-only guard requires a temporary child of the isolated checkout.
        with tempfile.TemporaryDirectory(prefix="desktop-recipe-qa-",dir=ROOT.parent) as tmp:
            root=Path(tmp)
            env={**os.environ,"PLAYER_DATA_DIR":str(root/"data"),"PLAYER_RECIPE_GRAPH":"1"}
            reports=[]
            for n in range(2):
                report=root/f"strict-{n}.json"
                subprocess.run([sys.executable,str(ROOT/"desktop.py"),"--self-test",str(report)],env=env,check=True,timeout=60)
                reports.append(json.loads(report.read_text(encoding="utf-8")))
            self.assertEqual([r["existingProject"] for r in reports],[False,True])
            receipts=[]
            for r in reports:
                self.assertEqual(r["status"],"PASS")
                service=r["recipeGraph"]["status"]
                micro=r["recipeGraph"]["microtest"]
                self.assertTrue(service["ok"])
                self.assertEqual(service["cacheCount"],0)
                self.assertFalse(service["nativeValidated"])
                self.assertFalse(service["neuralWeightsUpdated"])
                self.assertEqual(micro["outcome"],"PASSED_MICROTEST")
                self.assertFalse(micro["nativeValidated"])
                self.assertEqual(micro["route"],"cold")
                receipt=micro["receiptHash"]
                self.assertEqual(len(receipt),64)
                self.assertTrue((root/"data"/"recipe-graph"/"receipts"/(receipt+".json")).is_file())
                receipts.append(receipt)
            self.assertNotEqual(receipts[0],receipts[1])

    def test_recipe_source_pins_exact(self):
        root=ROOT/"recipe_engine"
        pins=json.loads((root/"source-pins.json").read_text(encoding="utf-8"))
        self.assertEqual(len(pins),12)
        for name,digest in pins.items():
            with self.subTest(name=name):
                self.assertEqual(hashlib.sha256((root/name).read_bytes()).hexdigest(),digest)

if __name__=="__main__":unittest.main()
