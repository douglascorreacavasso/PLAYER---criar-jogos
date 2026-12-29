"""Frozen binary visual endpoint proof with marked QA sandbox only."""
from pathlib import Path
import os, json, urllib.request, hashlib, sys
from player_version import TAG

def run_visual_self_test(report, start_server, stop_server):
    p=Path(os.environ.get("PLAYER_DATA_DIR","")).resolve()
    if os.environ.get("PLAYER_QA_MODE")!="motriz-visual-r1" or not (p/".player-qa-profile").is_file():
        raise RuntimeError("Dedicated QA profile required")
    http,thread,url=start_server()
    try:
        request={"schema":"player.visual.motriz/1","palette":["#152D25","#49846A","#EAD5A1"],"seed":3,"mode":"pedra","style":"natureza","explore":True}
        def post():
            req=urllib.request.Request(url+"/api/player/visual/material",json.dumps(request).encode(),{"Content-Type":"application/json"})
            with urllib.request.urlopen(req,timeout=15) as r:return json.load(r)
        q=post()
        assert q["ok"] and q==post()
        recipe=q["result"]["recipe"]
        digest=hashlib.sha256(bytes.fromhex(recipe["reference"]["pyramid"]["64"])).hexdigest()
        assets={}
        for path in ("texturas_mesa.js","texturas_core.js"):
            with urllib.request.urlopen(url+"/"+path,timeout=10) as r: assets[path]=hashlib.sha256(r.read()).hexdigest()
        assert not list(p.rglob("*.json"))
        Path(report).write_text(json.dumps({"status":"PASS","version":TAG,"frozen":bool(getattr(sys,"frozen",False)),"digest":digest,"assets":assets,"engines":recipe["visualMotriz"]["engines"]},indent=2),encoding="utf8")
    finally: stop_server(http,thread)
