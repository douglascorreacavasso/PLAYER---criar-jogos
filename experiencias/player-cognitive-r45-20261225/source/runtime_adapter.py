"""PLAYER QA dispatcher extension. No external tasks or native game actions."""
import pathlib,threading,atexit,json,hashlib
from cognitive import Cognitive
ROOT=pathlib.Path(__file__).resolve().parent.parent
LOCK=threading.RLock();STATE=None
def close():
 global STATE
 with LOCK:
  if STATE is not None:STATE.close();STATE=None
atexit.register(close)
def dispatch(profile,command,fields,recipe_call,route_call):
 global STATE
 profile=pathlib.Path(profile).resolve(strict=True)
 if profile!=ROOT/'profile' or type(fields) is not dict:raise ValueError("isolated QA only")
 specs={"cognitive-status":set(),"cognitive-advise":{"text","family","goal"},"cognitive-plan":{"steps"},"cognitive-enqueue":{"steps","learn"},"cognitive-pulse":{"max_jobs"},"cognitive-schedule":{"max_pulses","interval_ms","budget"},"cognitive-close":set(),"cognitive-fast-verified":{"route","contract"}}
 if command not in specs or set(fields)!=specs[command]:raise ValueError("cognitive API fields")
 with LOCK:
  if command=="cognitive-close":close();return {"ok":True}
  if STATE is None:
   assets=ROOT/'cognitive-assets';manifest=json.loads((assets/'manifest.json').read_bytes())
   for rel,expected in manifest.items():
    p=(assets/rel).resolve()
    if not p.is_relative_to(assets) or hashlib.sha256(p.read_bytes()).hexdigest()!=expected:raise ValueError("cognitive manifest mismatch")
   STATE=Cognitive(profile,assets,recipe_call,route_call)
  if command=="cognitive-status":return STATE.status()
  if command=="cognitive-advise":return STATE.advise(**fields)
  if command=="cognitive-plan":return STATE.compile(**fields)
  if command=="cognitive-enqueue":return STATE.enqueue(**fields)
  if command=="cognitive-pulse":return STATE.pulse(**fields)
  if command=="cognitive-schedule":return STATE.schedule(**fields)
  if command=="cognitive-fast-verified":return STATE.fast_verified(**fields)

