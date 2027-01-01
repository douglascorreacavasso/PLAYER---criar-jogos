"""FOTRIZ integration using original native MOTRIZ engines, loopback only."""
import os,sys,json,tempfile,threading,urllib.request,urllib.error,subprocess,pathlib,hashlib,copy
from unittest.mock import patch
P=pathlib.Path(__file__).resolve().parents[1];sys.path.insert(0,str(P))
def request():
 return {"schema":"player.visual.factory/1","palette":["#152D25","#49846A","#EAD5A1"],"seed":123,"style":"natureza","explore":True,"lanes":{"piso":{"mode":"madeira","finish":"fosco"},"parede":{"mode":"pedra","finish":"acetinado"},"detalhe":{"mode":"tecido","finish":"natural"}}}
with tempfile.TemporaryDirectory(prefix="player_factory_qa_") as td:
 os.environ["PLAYER_DATA_DIR"]=td
 import servidor,visual_factory_service as F,visual_material_service as V
 h=servidor.ThreadingHTTPServer(("127.0.0.1",0),servidor.Tratador);t=threading.Thread(target=h.serve_forever,daemon=True);t.start()
 try:
  def post(data,origin=None):
   headers={"Content-Type":"application/json"}
   if origin:headers["Origin"]=origin
   r=urllib.request.Request(f"http://127.0.0.1:{h.server_port}/api/player/visual/factory",json.dumps(data).encode(),headers)
   with urllib.request.urlopen(r,timeout=30) as res:return json.load(res)["result"]
  q=request();a=post(q);assert a==post(q)
  assert a["complete"] and not a["applied"] and not a["trained"] and not a["render_guarantee"]
  assert a["manifest"]["direction"]["score"]>=a["manifest"]["direction"]["baseline"]
  assert a["manifest"]["motors"]==V.PINS
  assert [x["role"] for x in a["surfaces"]]==list(F.ROLES)
  assert len({x["albedo_sha256"] for x in a["surfaces"]})==3
  for item in a["surfaces"]:
   assert item["recipe"]["visualMotriz"]["palette"]==a["manifest"]["direction"]["palette"]
   assert item["recipe"]["visualMotriz"]["engines"]==V.PINS
  assert hashlib.sha256(json.dumps(a["manifest"],sort_keys=True,separators=(",",":")).encode()).hexdigest()==a["pack_sha256"]
  q2=copy.deepcopy(q);q2["lanes"]["piso"]["finish"]="envernizado";b=post(q2)
  assert a["surfaces"][0]["albedo_sha256"]==b["surfaces"][0]["albedo_sha256"] and a["surfaces"][0]["recipe"]["rough"]>b["surfaces"][0]["recipe"]["rough"]
  assert a["surfaces"][1:]==b["surfaces"][1:] and a["pack_sha256"]!=b["pack_sha256"]
  bads=[dict(q,seed=True),dict(q,lanes={"piso":{"mode":"madeira","finish":"natural"}}),dict(q,shell="x"),dict(q,palette=["#FFFFFF","#ffffff"])]
  for bad in bads:
   try:post(bad);raise AssertionError("invalid accepted")
   except urllib.error.HTTPError as exc:assert exc.code==400
  try:post(q,"https://outside.invalid");raise AssertionError("foreign origin accepted")
  except urllib.error.HTTPError as exc:assert exc.code==403
  original=V.propose
  def fail_on_wall(raw):
   if raw["mode"]=="pedra":raise ValueError("injected wall failure")
   return original(raw)
  with patch.object(V,"propose",fail_on_wall):
   try:F.run(q);raise AssertionError("partial pack accepted")
   except ValueError:pass
  assert F.run(q)==a
  F.GATE.acquire()
  try:
   try:post(q);raise AssertionError("busy gate ignored")
   except urllib.error.HTTPError as exc:assert exc.code==503
  finally:F.GATE.release()
  assert not list(pathlib.Path(td).rglob("*.json")),"preview wrote project"
 finally:h.shutdown();h.server_close();t.join(5)
 native=r"""
const M=require(process.argv[1]),fs=require('fs'),crypto=require('crypto');
const [a,b]=JSON.parse(fs.readFileSync(0,'utf8'));const hashes=[];
for(const x of a.surfaces){
 const m=M.importRecipe(x.recipe);
 const rgba=M.render(m,64,'albedo'),rgb=Buffer.from(rgba.filter((_,i)=>i%4!==3)),raw=Buffer.from(m.reference.pyramid[64],'hex');
 if(!rgb.equals(raw)||crypto.createHash('sha256').update(rgb).digest('hex')!==x.albedo_sha256)throw Error('Native renderer differs');
 hashes.push({role:x.role,albedoSHA:x.albedo_sha256,roughSHA:crypto.createHash('sha256').update(Buffer.from(M.render(m,64,'roughness'))).digest('hex')});
}
const floorB=M.importRecipe(b.surfaces[0].recipe),other=crypto.createHash('sha256').update(Buffer.from(M.render(floorB,64,'roughness'))).digest('hex');
if(other===hashes[0].roughSHA)throw Error('Finish lacks renderer effect');
console.log(JSON.stringify({exactNativeAlbedo:hashes,alternateFloorRoughnessSHA:other}));
"""
 p=subprocess.run(["node","-e",native,str(P/"web"/"texturas_core.js")],input=json.dumps([a,b]),text=True,capture_output=True)
 assert p.returncode==0,p.stderr
 print(json.dumps({"factoryPackSHA":a["pack_sha256"],"native":json.loads(p.stdout),"sameSeed":True,"preservedOtherLanes":True,"noProjectWrite":True,"partialFailClosed":True,"busyGate":True,"negativeHTTP":5,"physicalOrAestheticCertified":False}))
