"""Prepare a bounded, explicit authorized image manifest. No scraping or game execution.
Usage: prepare_manifest.py SOURCE_ROOT MANIFEST_JSON PRIVATE_OUTPUT WEB_SOURCE_ROOT
Manifest: records[{id,relative_file,sha256,authorized,provenance,kind,level,train_rect,hold_rect}]
Rectangles are normalized [x0,y0,x1,y1], disjoint; crop files stay private.
"""
from pathlib import Path
from PIL import Image
import json,hashlib,re,sys
root,manifest,out,web=(Path(x).resolve() for x in sys.argv[1:5])
if not root.is_dir() or not manifest.is_file() or not web.is_dir() or root==out or root in out.parents:raise SystemExit("Use separate workspace")
out.mkdir(parents=True,exist_ok=True)
if (out/'inputs.json').exists():raise ValueError('checkpoint exists; choose a fresh workspace')
records=json.loads(manifest.read_text(encoding="utf-8-sig"))["records"]
if not isinstance(records,list) or not 1<=len(records)<=64:raise ValueError("bounded input 1..64")
kinds={"stone","brick","wood","metal","concrete","tile","fabric","marble","granite","slate","bark","cork","leather","denim","rubber","copper","brass","rusted_steel","brushed_aluminum","porcelain","carbon_fiber"}
seen=set();obs=[]
def rect(r,w,h):
 if len(r)!=4 or not all(type(x) in (int,float) and 0<=x<=1 for x in r) or not (r[0]<r[2] and r[1]<r[3]):raise ValueError("invalid crop")
 q=[round(v*d) for v,d in zip(r,(w,h,w,h))]
 if min(q[2]-q[0],q[3]-q[1])<16:raise ValueError("crop too small")
 return q
for x in records:
 id=x["id"]
 if not re.fullmatch(r"[A-Za-z0-9_-]{1,60}",id) or id in seen or x.get("authorized") is not True or not x.get("provenance") or x["kind"] not in kinds or type(x["level"]) is not int or not 1<=x["level"]<=10:raise ValueError("invalid manifest entry")
 seen.add(id);p=(root/x["relative_file"]).resolve()
 if root not in p.parents or not p.is_file() or p.suffix.lower() not in {".png",".jpg",".jpeg",".webp",".jfif"} or p.stat().st_size>20*1024*1024:raise ValueError("invalid source")
 sha=hashlib.sha256(p.read_bytes()).hexdigest()
 if sha!=x["sha256"]:raise ValueError("source hash mismatch")
 with Image.open(p) as im:
  if im.width*im.height>16_000_000:raise ValueError("source image too large")
  a=rect(x["train_rect"],im.width,im.height);h=rect(x["hold_rect"],im.width,im.height)
  if max(a[0],h[0])<min(a[2],h[2]) and max(a[1],h[1])<min(a[3],h[3]):raise ValueError("training and holdout rectangles overlap")
  for n,r in [("train",a),("hold",h)]:
   img=im.crop(r).convert("RGBA").resize((64,64),Image.Resampling.LANCZOS)
   if img.getchannel("A").getextrema()!=(255,255):raise ValueError("opaque surface required")
   img.save(out/(id+"-"+n+".png"));(out/(id+"-"+n+".rgba")).write_bytes(img.tobytes())
 obs.append({"id":id,"source_id":id,"source_hash":sha,"kind":x["kind"],"level":x["level"],"region":"operator-declared material region","train_rect_px":a,"hold_rect_px":h,"scope":"declared authorized image region; visual descriptor only, physical properties unverified"})
native=[web/"texturas_core.js",*[web/"engines"/s for s in ["texture_reference.js","inverse_material.js","texture_png.js"]]]
result={"schema":"player-autominer-input-v1","observations":obs,"references_total":len(records),"diagram_or_ui":0,"native_hashes":{p.name:hashlib.sha256(p.read_bytes()).hexdigest() for p in native}}
target=out/"inputs.json"
if target.exists() and json.loads(target.read_text())!=result:raise ValueError("existing checkpoint differs; use fresh workspace")
target.write_text(json.dumps(result,indent=2),encoding="utf8")
print("authorized observations prepared:",len(obs))

