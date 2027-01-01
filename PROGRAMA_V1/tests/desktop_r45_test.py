"""Real local HTTP process and data retention regression; frozen build tested in CI."""
import json, os, subprocess, sys, tempfile, unittest
from pathlib import Path

ROOT=Path(__file__).resolve().parents[1]
class DesktopTest(unittest.TestCase):
    def test_assets_and_data_reopen(self):
        with tempfile.TemporaryDirectory(prefix='player-recipe-qa-', dir=ROOT.parent) as tmp:
            root=Path(tmp);env={**os.environ,"PLAYER_DATA_DIR":str(root/"data"),"PLAYER_RECIPE_GRAPH":"1"}
            reports=[]
            for n in range(2):
                report=root/f"report-{n}.json"
                subprocess.run([sys.executable,str(ROOT/"desktop.py"),"--self-test",str(report)],env=env,check=True,timeout=60)
                reports.append(json.loads(report.read_text(encoding="utf-8")))
            self.assertEqual([r["status"] for r in reports],["PASS","PASS"])
            self.assertEqual([r["existingProject"] for r in reports],[False,True])
            self.assertEqual(reports[0]["assets"],reports[1]["assets"])
            self.assertEqual(reports[1]["projectRevision"],1)
            for report in reports:
                self.assertTrue(report["recipeGraph"]["status"]["ok"])
                self.assertEqual(report["recipeGraph"]["microtest"]["outcome"],"PASSED_MICROTEST")
                self.assertFalse(report["recipeGraph"]["microtest"]["nativeValidated"])
            self.assertEqual(reports[0]["recipeGraph"]["status"]["sourceDigest"],reports[1]["recipeGraph"]["status"]["sourceDigest"])
    def test_selftest_requires_explicit_data_dir(self):
        with tempfile.TemporaryDirectory() as tmp:
            env=dict(os.environ);env.pop("PLAYER_DATA_DIR",None)
            result=subprocess.run([sys.executable,str(ROOT/"desktop.py"),"--self-test",str(Path(tmp)/"report.json")],env=env,capture_output=True,timeout=10)
            self.assertNotEqual(result.returncode,0)
            self.assertFalse((Path(tmp)/"report.json").exists())
if __name__=="__main__":unittest.main()
