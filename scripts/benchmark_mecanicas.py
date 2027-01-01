"""Review-only comparative mechanics benchmark. No game launching or writes."""
import argparse
import hashlib
import json
import math
import re
from pathlib import Path

SCHEMA = "player.mechanics.review/1"
GAMES = {
    "WEB050": ("economy", "production", "movement", "objective", "save_replay"),
    "WEB022": ("movement", "jump", "collision", "collectible", "checkpoint"),
    "WEB049": ("steering", "traction", "boost", "lap", "race_result"),
    "WEB032": ("turn", "inventory", "exploration", "resource", "save_replay"),
    "WEB047": ("movement", "terrain", "turn", "economy", "objective"),
    "WEB048": ("route", "capacity", "economy", "transfer", "save_replay"),
}
HEX = re.compile(r"[a-f0-9]{64}\Z")
COMMIT = re.compile(r"[a-f0-9]{40}\Z")
TOKEN = re.compile(r"[A-Za-z0-9_.:-]{1,100}\Z")

def require(ok, message):
    if not ok:
        raise ValueError(message)

def digest(value):
    return hashlib.sha256(json.dumps(value, sort_keys=True, separators=(",", ":"),
        ensure_ascii=False, allow_nan=False).encode()).hexdigest()

def exact(obj, keys, label):
    require(isinstance(obj, dict) and set(obj) == set(keys.split()), "invalid " + label)

def number(x):
    return type(x) in (int, float) and math.isfinite(x) and abs(x) <= 1e12

def token(x):
    return isinstance(x, str) and bool(TOKEN.fullmatch(x))

def check_source(src, role, mode):
    exact(src, "kind version revision evidence_sha256 method", "source")
    require(token(src["version"]) and isinstance(src["revision"], str) and
            (COMMIT.fullmatch(src["revision"]) or HEX.fullmatch(src["revision"])), "source revision")
    require(isinstance(src["evidence_sha256"], str) and HEX.fullmatch(src["evidence_sha256"]), "evidence sha")
    require(token(src["method"]), "source method")
    expected = "synthetic" if mode == "synthetic" else ("observed_original" if role == "original" else "measured_player")
    require(src["kind"] == expected, "mixed or unmeasured source")

def check_plan(plan):
    exact(plan, "schema game mode cases epsilon", "plan")
    require(plan["schema"] == "player.mechanics.plan/1" and plan["game"] in GAMES, "game/plan")
    require(plan["mode"] in ("synthetic", "comparison"), "mode")
    require(number(plan["epsilon"]) and 0 < plan["epsilon"] <= 1, "epsilon")
    require(isinstance(plan["cases"], list) and 1 <= len(plan["cases"]) <= 20000, "cases")
    cases = {}
    contexts = set()
    for c in plan["cases"]:
        exact(c, "id mechanic split unit tolerance context", "case")
        require(token(c["id"]) and c["id"] not in cases, "duplicate case")
        require(c["mechanic"] in GAMES[plan["game"]], "unplanned mechanic")
        require(c["split"] in ("train", "heldout") and token(c["unit"]) and token(c["context"]), "case tokens")
        require(number(c["tolerance"]) and 0.000001 <= c["tolerance"] <= 1e12, "tolerance")
        k = (c["mechanic"], c["context"])
        require(k not in contexts, "scenario duplication / leakage")
        contexts.add(k)
        cases[c["id"]] = c
    return cases

def check_run(run, cases, mode, role, split):
    exact(run, "source rows", "run")
    check_source(run["source"], role, mode)
    require(isinstance(run["rows"], list) and len(run["rows"]) <= len(cases), "rows")
    rows = {}
    for row in run["rows"]:
        exact(row, "id value", "row")
        i = row["id"]
        require(i in cases and i not in rows and cases[i]["split"] == split, "row mismatch or leakage")
        require(number(row["value"]), "invalid measured value")
        rows[i] = row["value"]
    return rows

def errors(target, actual, cases):
    return {i: abs(actual[i] - target[i]) / cases[i]["tolerance"] for i in sorted(target.keys() & actual.keys())}

def average(xs):
    return math.fsum(xs.values()) / len(xs) if xs else None

def rank_training(plan, measurements):
    """Return pinned choice before heldout data exists; no selection from heldout."""
    cases = check_plan(plan)
    exact(measurements, "original baseline variants", "training")
    mode = plan["mode"]
    target = check_run(measurements["original"], cases, mode, "original", "train")
    base = check_run(measurements["baseline"], cases, mode, "baseline", "train")
    require(isinstance(measurements["variants"], dict) and 1 <= len(measurements["variants"]) <= 20, "variants")
    expected = {i for i, c in cases.items() if c["split"] == "train"}
    require(expected and set(target) == set(base) == expected, "incomplete train")
    baseline_loss = average(errors(target, base, cases))
    ranking = []
    for name, run in sorted(measurements["variants"].items()):
        require(token(name) and name != "baseline", "variant name")
        values = check_run(run, cases, mode, "candidate", "train")
        require(set(values) == expected, "incomplete candidate train")
        require(run["source"]["revision"] != measurements["baseline"]["source"]["revision"], "same candidate revision")
        ranking.append({"variant": name, "loss": average(errors(target, values, cases))})
    winner = min(ranking, key=lambda x: (x["loss"], x["variant"]))
    chosen = winner["variant"] if baseline_loss - winner["loss"] >= plan["epsilon"] else "baseline"
    return {"schema":"player.mechanics.selection/1", "game":plan["game"], "plan_sha256":digest(plan),
            "train_sha256":digest(measurements), "baseline_loss":baseline_loss, "ranking":ranking, "selected":chosen}

def evaluate(plan, training, selection, heldout):
    """Caller must freeze plan+selection before collecting heldout. No trust attestation."""
    cases = check_plan(plan)
    require(selection == rank_training(plan, training), "selection altered")
    exact(heldout, "original baseline selected", "heldout")
    mode = plan["mode"]
    selected = selection["selected"]
    target = check_run(heldout["original"], cases, mode, "original", "heldout")
    base = check_run(heldout["baseline"], cases, mode, "baseline", "heldout")
    cand = check_run(heldout["selected"], cases, mode, "candidate", "heldout")
    for x, y in ((training["original"],heldout["original"]), (training["baseline"],heldout["baseline"]),
                 (training["baseline"] if selected == "baseline" else training["variants"][selected],heldout["selected"])):
        require(x["source"]["revision"] == y["source"]["revision"] and x["source"]["version"] == y["source"]["version"], "version changed")
        require(x["source"]["evidence_sha256"] != y["source"]["evidence_sha256"], "reused capture")
    if selected == "baseline":
        require(cand == base and heldout["selected"] == heldout["baseline"], "baseline selection must replay same evidence")
    expected = {i for i,c in cases.items() if c["split"] == "heldout"}
    paired = set(target) & set(base) & set(cand)
    e0,e1 = errors(target,base,cases),errors(target,cand,cases)
    e0={i:e0[i] for i in sorted(paired)}; e1={i:e1[i] for i in sorted(paired)}
    coverage={}
    for m in GAMES[plan["game"]]:
        tr=[i for i,c in cases.items() if c["mechanic"]==m and c["split"]=="train"]
        te=[i for i,c in cases.items() if c["mechanic"]==m and c["split"]=="heldout"]
        n=sum(i in paired for i in te)
        coverage[m]={"train":len(tr),"heldout_planned":len(te),"heldout_paired":n,
                     "tolerance_pass":sum(i in paired and e1[i]<=1 for i in te),
                     "sufficient":len(tr)>=2 and len(te)>=2 and n==len(te)}
    complete=bool(expected) and paired==expected and all(x["sufficient"] for x in coverage.values())
    a,b=average(e0),average(e1)
    gain=None if a is None else a-b
    regressions=[i for i in sorted(paired) if e1[i]>e0[i]+1e-9]
    status="incomplete_coverage"
    if complete:
        status=("heldout_improvement" if selected!="baseline" and gain>=plan["epsilon"] and not regressions
                else "no_qualified_gain")
    return {"schema":SCHEMA,"game":plan["game"],"mode":mode,"status":status,"selection":selection,
            "heldout_sha256":digest(heldout),"source_provenance":{"training":{k:v["source"] for k,v in training.items() if k!="variants"},
              "selected_train":(training["baseline"] if selected=="baseline" else training["variants"][selected])["source"],
              "heldout":{k:v["source"] for k,v in heldout.items()}},
            "coverage":coverage,"paired":len(paired),"heldout_expected":len(expected),"baseline_loss":a,"selected_loss":b,
            "gain":gain,"regressions":regressions,"epsilon":plan["epsilon"],
            "heldout_contexts":[digest([plan["game"],cases[i]["mechanic"],cases[i]["context"]]) for i in sorted(paired)],"case_errors":[{"id":i,"baseline":e0[i],"selected":e1[i]} for i in sorted(paired)],
            "observations_verified_by_tool":False,"weights_updated":False,"graph_updated":False,
            "original_install_removal_authorized":False,"max_learning_claimed":False,
            "human_review_required":True,"stop":"manual review; never infer maximum from finite scenarios"}

def progress(reviews):
    """Summarize prospective rounds; missing, repeated or synthetic never qualifies plateau."""
    summary={}
    for game in GAMES:
        rounds=[r for r in reviews if r.get("game")==game and r.get("schema")==SCHEMA]
        real=[r for r in rounds if r.get("mode")=="comparison"]
        recent=real[-3:]
        seen=set()
        valid=len(recent)==3
        revisions=set()
        for r in recent:
            contexts=r.get("heldout_contexts",[])
            revisions.add(r["source_provenance"]["heldout"]["original"]["revision"])
            valid=valid and bool(contexts) and len(set(contexts))==len(contexts) and not seen.intersection(contexts)
            valid=valid and r.get("status")=="no_qualified_gain" and not r.get("regressions")
            valid=valid and all(c["sufficient"] and c["heldout_paired"]==c["tolerance_pass"] for c in r["coverage"].values())
            seen.update(contexts)
        status=("plateau_candidate_review_only" if valid and len(revisions)==1 else
                "comparison_pending" if not real else "continue_or_review")
        summary[game]={"rounds":len(rounds),"comparison_rounds":len(real),"status":status,
                       "latest_coverage":real[-1]["coverage"] if real else {},
                       "max_learning_claimed":False,"removal_authorized":False}
    return summary

def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("plan",type=Path,nargs="?");p.add_argument("training",type=Path,nargs="?")
    p.add_argument("--progress",type=Path,nargs="+")
    p.add_argument("--selection",type=Path);p.add_argument("--heldout",type=Path)
    a=p.parse_args()
    def read(path): return json.loads(path.read_text(encoding="utf-8"))
    if a.progress:
        require(not any((a.plan,a.training,a.selection,a.heldout)),"progress is separate")
        reviews=[]
        for path in a.progress:
            bundle=read(path)
            exact(bundle,"plan training selection heldout","progress bundle")
            reviews.append(evaluate(bundle["plan"],bundle["training"],bundle["selection"],bundle["heldout"]))
        print(json.dumps(progress(reviews),ensure_ascii=False,sort_keys=True,indent=2))
        return
    require(a.plan and a.training,"missing plan/train")
    plan, training=read(a.plan),read(a.training)
    require(bool(a.selection)==bool(a.heldout),"selection and heldout must be supplied together")
    r=evaluate(plan,training,read(a.selection),read(a.heldout)) if a.heldout else rank_training(plan,training)
    print(json.dumps(r,ensure_ascii=False,sort_keys=True,indent=2,allow_nan=False))

if __name__=="__main__":
    main()
