import copy
import importlib.util
import json
import pathlib
import subprocess
import sys
import tempfile
import unittest

ROOT=pathlib.Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/"scripts"))
import benchmark_mecanicas as b

def fixture(game="WEB022", mode="synthetic", round_id="r1", no_gain=False):
    # Actual deterministic numerical laboratory (not a commercial game).
    cases=[]
    for m in b.GAMES[game]:
        for split in ("train","heldout"):
            for n in (1,2):
                cases.append({"id":f"{m}.{split}.{n}", "mechanic":m, "split":split,
                              "unit":"ticks", "tolerance":1, "context":f"{round_id}.{split}.{n}"})
    plan={"schema":"player.mechanics.plan/1","game":game,"mode":mode,"cases":cases,"epsilon":0.1}
    def capture(role,split,rate):
        # run a discrete movement laboratory using candidate rate; do not hardcode error.
        rows=[]
        for i,c in enumerate(cases):
            if c["split"]!=split: continue
            distance=(i%4+2)*3
            x=t=0
            while x<distance: x+=rate;t+=1
            rows.append({"id":c["id"],"value":t})
        revision={"original":"a","baseline":"b","good":"c","other":"d"}[role]*40
        src={"kind":"synthetic" if mode=="synthetic" else ("observed_original" if role=="original" else "measured_player"),
             "version":"fixture-1","revision":revision,
             "evidence_sha256":b.digest([game,round_id,role,split,rows]),"method":"numeric_lab"}
        return {"source":src,"rows":rows}
    rates={"original":3,"baseline":3 if no_gain else 1,"good":3,"other":2}
    train={"original":capture("original","train",3),"baseline":capture("baseline","train",rates["baseline"]),
           "variants":{n:capture(n,"train",rates[n]) for n in ("good","other")}}
    sel=b.rank_training(plan,train)
    held={"original":capture("original","heldout",3),"baseline":capture("baseline","heldout",rates["baseline"]),
          "selected":capture(sel["selected"],"heldout",rates[sel["selected"]])}
    return plan,train,sel,held

class Benchmark(unittest.TestCase):
    def test_six(self):
        for game in b.GAMES:
            with self.subTest(game=game):
                p,t,s,h=fixture(game)
                r=b.evaluate(p,t,s,h)
                self.assertEqual(s["selected"],"good")
                self.assertGreater(r["baseline_loss"],0)
                self.assertEqual(r["selected_loss"],0)
                self.assertEqual(r["status"],"heldout_improvement")
                self.assertEqual(r["paired"],10)
                self.assertFalse(r["weights_updated"])
                self.assertFalse(r["graph_updated"])
                self.assertFalse(r["original_install_removal_authorized"])
                self.assertFalse(r["observations_verified_by_tool"])
                print(game,r["baseline_loss"],r["selected_loss"],r["paired"])
    def test_missing(self):
        p,t,s,h=fixture();h["selected"]["rows"].pop()
        self.assertEqual(b.evaluate(p,t,s,h)["status"],"incomplete_coverage")
    def test_leakage(self):
        p,t,s,h=fixture();p["cases"][2]["context"]=p["cases"][0]["context"]
        with self.assertRaises(ValueError):b.rank_training(p,t)
    def test_duplicate(self):
        p,t,s,h=fixture();h["selected"]["rows"].append(h["selected"]["rows"][0])
        with self.assertRaises(ValueError):b.evaluate(p,t,s,h)
    def test_selection_pinned(self):
        p,t,s,h=fixture();s["selected"]="other"
        with self.assertRaises(ValueError):b.evaluate(p,t,s,h)
    def test_bad_source(self):
        p,t,s,h=fixture();h["original"]["source"]["kind"]="document"
        with self.assertRaises(ValueError):b.evaluate(p,t,s,h)
    def test_no_reuse(self):
        p,t,s,h=fixture();h["original"]["source"]["evidence_sha256"]=t["original"]["source"]["evidence_sha256"]
        with self.assertRaises(ValueError):b.evaluate(p,t,s,h)
    def test_revision(self):
        p,t,s,h=fixture();h["selected"]["source"]["revision"]="e"*40
        with self.assertRaises(ValueError):b.evaluate(p,t,s,h)
    def test_regression(self):
        p,t,s,h=fixture();h["selected"]["rows"][0]["value"]=1e3
        r=b.evaluate(p,t,s,h);self.assertTrue(r["regressions"])
        self.assertEqual(r["status"],"no_qualified_gain")
    def test_null_and_nan(self):
        p,t,s,h=fixture()
        for x in (None,float("nan"),True,float("inf")):
            mutated=copy.deepcopy(h);mutated["selected"]["rows"][0]["value"]=x
            with self.assertRaises(ValueError):b.evaluate(p,t,s,mutated)
    def test_baseline_when_no_gain(self):
        p,t,s,h=fixture(no_gain=True)
        self.assertEqual(s["selected"],"baseline")
        self.assertEqual(b.evaluate(p,t,s,h)["status"],"no_qualified_gain")
        h["selected"]["rows"][0]["value"]=99
        with self.assertRaises(ValueError):b.evaluate(p,t,s,h)
    def test_plateau_not_synthetic(self):
        reviews=[b.evaluate(*fixture(round_id=f"r{i}",no_gain=True)) for i in range(3)]
        self.assertEqual(b.progress(reviews)["WEB022"]["status"],"comparison_pending")
    def test_plateau_guard_fixture(self):
        # Test the asserted mode contract only; these are NOT original observations.
        reviews=[b.evaluate(*fixture(mode="comparison",round_id=f"r{i}",no_gain=True)) for i in range(3)]
        self.assertEqual(b.progress(reviews)["WEB022"]["status"],"plateau_candidate_review_only")
        self.assertFalse(b.progress(reviews)["WEB022"]["removal_authorized"])
        self.assertEqual(b.progress([reviews[0]]*3)["WEB022"]["status"],"continue_or_review")
    def test_cli_no_writes(self):
        p,t,s,h=fixture()
        with tempfile.TemporaryDirectory() as tmp:
            paths=[pathlib.Path(tmp)/name for name in ("plan.json","train.json","selection.json","heldout.json")]
            for path,obj in zip(paths,(p,t,s,h)):path.write_text(json.dumps(obj),encoding="utf-8")
            before={x.name:x.read_bytes() for x in paths}
            args=[sys.executable,"-B",str(ROOT/"scripts/benchmark_mecanicas.py"),str(paths[0]),str(paths[1])]
            self.assertEqual(json.loads(subprocess.check_output(args,text=True)),s)
            self.assertEqual(json.loads(subprocess.check_output(args+["--selection",str(paths[2]),"--heldout",str(paths[3])],text=True)),b.evaluate(p,t,s,h))
            self.assertEqual({x.name:x.read_bytes() for x in pathlib.Path(tmp).iterdir()},before)

    def test_web032_partial_comparison_receipt(self):
        # Real measured numeric traces, limited scope; no raw original assets/saves.
        doc=ROOT/"docs"/"benchmark"
        read=lambda name:json.loads((doc/("WEB032-"+name+"-r1.json")).read_text(encoding="utf-8"))
        p,t,s,h=(read(x) for x in ("plan","calibration","selection","heldout"))
        expected=read("receipt")
        self.assertEqual(b.rank_training(p,t),s)
        self.assertEqual(b.evaluate(p,t,s,h),expected)
        self.assertEqual(expected["status"],"incomplete_coverage")
        self.assertEqual(expected["paired"],10)
        self.assertEqual(expected["heldout_expected"],14)
        self.assertEqual(expected["gain"],0)
        self.assertEqual(expected["regressions"],[])
        self.assertFalse(expected["original_install_removal_authorized"])
        self.assertFalse(expected["max_learning_claimed"])
        self.assertFalse(expected["observations_verified_by_tool"])
        self.assertFalse(expected["weights_updated"])
        self.assertFalse(expected["graph_updated"])
        self.assertEqual(b.progress([expected])["WEB032"]["status"],"continue_or_review")

if __name__=="__main__":unittest.main()

