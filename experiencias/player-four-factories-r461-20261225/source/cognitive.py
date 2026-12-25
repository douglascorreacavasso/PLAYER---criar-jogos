"""Bounded PLAYER learning-only cognitive scheduler. No OS actions or game modification."""
import sqlite3,json,time,uuid,hashlib,re,math,os,threading,socket,psutil
from pathlib import Path
from knowledge import *
from factory_pipeline import FactoryPipeline
ID=re.compile(r"^[A-Za-z0-9_-]{1,48}$")
class Cognitive:
 def __init__(self,profile,assets,recipe_call,route_call):
  self.root=Path(profile).resolve();self.assets=Path(assets).resolve()
  self.recipe_call=recipe_call;self.route_call=route_call
  self.live_routes={};self.live_hits=0;self.pending_fast=[];self.fast_recovered=0
  self.model=load_model(self.assets/"model.json");self.model_sha=hashbytes((self.assets/"model.json").read_bytes())
  self.cache=json.loads((self.assets/"source-cache.json").read_bytes())
  self.lockpath=self.root/"cognitive-r4.lock"
  self.host=hashbytes(socket.gethostname().encode())
  self.locktoken=canonical({"pid":os.getpid(),"created":psutil.Process(os.getpid()).create_time(),"host":self.host,"nonce":uuid.uuid4().hex})
  self.mutex=threading.RLock()
  self.db=sqlite3.connect(self.root/"cognitive-r4.sqlite",timeout=5,isolation_level=None,check_same_thread=False)
  self.db.row_factory=sqlite3.Row;self.db.execute("PRAGMA journal_mode=WAL");self.db.execute("PRAGMA synchronous=FULL")
  # Serialize stale-owner check under the DB write lock. Never take over a live owner.
  with self.tx():
   if self.lockpath.exists():
    previous=json.loads(self.lockpath.read_text(encoding="utf-8"))
    if previous.get("host")!=self.host or type(previous.get("pid")) is not int or not isinstance(previous.get("created"),(int,float)):raise ValueError("unverifiable cognitive owner")
    try:alive=abs(psutil.Process(previous["pid"]).create_time()-previous["created"])<.01
    except psutil.NoSuchProcess:alive=False
    if alive:raise ValueError("cognitive profile busy")
    self.lockpath.unlink()
   self.lockpath.open("x",encoding="utf-8").write(self.locktoken)
  self.db.executescript("""
  CREATE TABLE IF NOT EXISTS meta(k TEXT PRIMARY KEY,v TEXT NOT NULL);
  CREATE TABLE IF NOT EXISTS nodes(id TEXT PRIMARY KEY,kind TEXT NOT NULL,body TEXT NOT NULL);
  CREATE TABLE IF NOT EXISTS edges(id TEXT PRIMARY KEY,src TEXT,dst TEXT,kind TEXT,body TEXT);
  CREATE TABLE IF NOT EXISTS jobs(id TEXT PRIMARY KEY,plan TEXT NOT NULL,step TEXT NOT NULL,kind TEXT NOT NULL,body TEXT NOT NULL,deps TEXT NOT NULL,learn INTEGER NOT NULL,state TEXT NOT NULL,result TEXT);
  CREATE TABLE IF NOT EXISTS pulses(n INTEGER PRIMARY KEY AUTOINCREMENT,at REAL NOT NULL,event TEXT NOT NULL,job TEXT,body TEXT);
  CREATE TABLE IF NOT EXISTS shortcuts(key TEXT PRIMARY KEY,body TEXT NOT NULL);
  CREATE TABLE IF NOT EXISTS fast_audit(receipt TEXT PRIMARY KEY,route_key TEXT NOT NULL,body TEXT NOT NULL);
  """)
  identity=canonical({"schema":SCHEMA,"source":SOURCE,"model":self.model_sha,"cache":digest(self.cache)})
  old=self.db.execute("SELECT v FROM meta WHERE k='identity'").fetchone()
  if old and old[0]!=identity:raise ValueError("incompatible source/model/cache; use fresh profile")
  with self.tx():
   self.db.execute("INSERT OR IGNORE INTO meta VALUES('identity',?)",(identity,))
   initial_nodes=receipt_nodes(self.cache,self.model) if old is None else [json.loads(z[0]) for z in self.db.execute("SELECT body FROM nodes WHERE kind='verified-receipt' ORDER BY id")]
   if len(initial_nodes)!=len(self.cache["entries"]):raise ValueError("seed memory count")
   known={e["contractHash"]:e for e in self.cache["entries"]}
   for n in initial_nodes:
    e=known[n["id"]]
    if n["receipt"]!=e["firstReceiptHash"] or n["recipeHash"]!=e["recipeHash"] or len(n["xyz"])!=3 or not all(math.isfinite(v) and -1<=v<=1 for v in n["xyz"]):raise ValueError("seed memory mismatch")
    self.add_node(n["id"],"verified-receipt",n)
    rn=n["recipeHash"];self.add_node(rn,"recipe",{"sourceDigest":SOURCE,"recipeHash":rn,"family":n["family"],"steps":n["slots"]})
    self.add_edge(n["id"],rn,"verified-recipe",{"receipt":n["receipt"],"weight":n["weight"],"sourceDigest":SOURCE})
   for d in json.loads((self.assets/"development-ledger.json").read_bytes()):
    self.add_node("dev-"+digest(d),"development-evidence",d)
   # Never automatically replay work interrupted by crash.
   for j in self.db.execute("SELECT id FROM jobs WHERE state='RUNNING'").fetchall():
    self.db.execute("UPDATE jobs SET state='INTERRUPTED' WHERE id=?",(j[0],));self.log("recovery_interrupted",j[0],{})
  self.refresh_index()
  self.embeddingRecomputedAtStartup=0 if old else len(initial_nodes)
  self.factories=FactoryPipeline(Path(__file__).resolve().parent.parent/"factory-sources",self.db,self.byfamily)
  self.recover_fast_audit()
 def refresh_index(self):
  self.nodes=[json.loads(z[0]) for z in self.db.execute("SELECT body FROM nodes WHERE kind IN ('verified-receipt','new-verified-microtest') ORDER BY id")]
  self.index=KD(self.nodes);self.byfamily={}
  for n in self.nodes:self.byfamily.setdefault((n["family"],n["goal"]),[]).append(n)
 def append_index(self,n):
  if any(x["id"]==n["id"] for x in self.nodes):return
  self.index.insert(n);self.nodes.append(n);self.byfamily.setdefault((n["family"],n["goal"]),[]).append(n)
 def tx(self):return self.txn()
 def txn(self):
  obj=self
  class Tx:
   def __enter__(s):obj.db.execute("BEGIN IMMEDIATE")
   def __exit__(s,t,v,b):obj.db.execute("ROLLBACK" if t else "COMMIT")
  return Tx()
 def add_node(self,key,kind,body):
  raw=canonical(body);old=self.db.execute("SELECT kind,body FROM nodes WHERE id=?",(key,)).fetchone()
  if old:
   if tuple(old)!=(kind,raw):raise ValueError("node conflict")
   return
  self.db.execute("INSERT INTO nodes VALUES(?,?,?)",(key,kind,raw))
 def add_edge(self,a,b,kind,body):
  key=digest([a,b,kind,body]);self.db.execute("INSERT OR IGNORE INTO edges VALUES(?,?,?,?,?)",(key,a,b,kind,canonical(body)))
 def log(self,event,job,body):
  self.db.execute("INSERT INTO pulses(at,event,job,body) VALUES(?,?,?,?)",(time.time(),event,job,canonical(body)))
 def status(self):
  return {"schema":SCHEMA,"modelSha":self.model_sha,"modelActiveForExecution":False,"semanticsAdvisory":True,"embeddingRecomputedAtStartup":self.embeddingRecomputedAtStartup,"indexedMemoryNodes":len(self.nodes),"routeLiveCacheEntries":len(self.live_routes),"routeLiveHits":self.live_hits,"pendingFastAudit":len(self.pending_fast),"recoveredFastAudit":self.fast_recovered,"durableFastAudit":self.db.execute("SELECT count(*) FROM fast_audit").fetchone()[0],"factories":self.factories.status(),"sourceDigest":SOURCE,"nodes":self.db.execute("SELECT count(*) FROM nodes").fetchone()[0],"nodeKinds":dict(self.db.execute("SELECT kind,count(*) FROM nodes GROUP BY kind")),"edges":self.db.execute("SELECT count(*) FROM edges").fetchone()[0],"shortcuts":self.db.execute("SELECT count(*) FROM shortcuts").fetchone()[0],"jobs":dict(self.db.execute("SELECT state,count(*) FROM jobs GROUP BY state")),"events":self.db.execute("SELECT count(*) FROM pulses").fetchone()[0],"nativeGameValidated":False}
 def advise(self,text,family=None,goal=None):
  if not isinstance(text,str) or not 1<=len(text)<=1000:raise ValueError("description")
  z,probs=infer(self.model,text)
  near,vis=self.index.search(z,True)
  # Semantic suggestion never authorizes incompatible typed task.
  typed=self.byfamily.get((family,goal),[]) if family is not None else []
  accepted=[n for _,_,n in near if n in typed]
  if typed and not accepted:accepted=sorted(typed,key=lambda n:(score(z,n,True),n["id"]))[:1]
  return {"xyz":z,"visited":vis,"near":[{"id":n["id"],"family":n["family"],"weight":n["weight"],"score":s} for s,_,n in near],"typedCandidates":[n["recipeHash"] for n in accepted],"fallback":bool(typed and not any(n in typed for _,_,n in near)),"modelActiveForExecution":False}
 def compile(self,steps):
  try:fp=self.factories.plan(steps)
  except Exception as e:
   with self.tx():self.factories.persist("negative",{"requestDigest":digest(steps),"reason":str(e)[:300]})
   raise ValueError("factory plan rejected: "+str(e)[:250]) from e
  if type(steps) is not list or not 1<=len(steps)<=12:raise ValueError("bounded plan")
  by={}
  plans={}
  for s in steps:
   if type(s) is not dict or set(s)!={"id","kind","deps","request","description"} or not ID.fullmatch(s["id"]) or s["id"] in by or type(s["deps"]) is not list or len(set(s["deps"]))!=len(s["deps"]):raise ValueError("step schema")
   if s["kind"]=="recipe":
    c=s["request"]
    if type(c) is not dict or c.get("sourceDigest")!=SOURCE or (c.get("family"),c.get("goal")) not in self.byfamily:raise ValueError("typed request not supported")
    adv=self.advise(s["description"],c["family"],c["goal"])
    supported=self.byfamily[(c["family"],c["goal"])]
    unique={n["recipeHash"] for n in supported}
    # model ranking never substitutes actual canonical recipe validation.
    if len(unique)!=1:raise ValueError("ambiguous recipe")
    plan={"candidateRecipe":next(iter(unique)),"advice":adv}
   elif s["kind"]=="route":
    q=s["request"]
    if type(q) is not dict or set(q)!={"graph","origin","required","actor"} or q["graph"].get("source")!="PLAYER-route-r3":raise ValueError("route request")
    if len(q["graph"].get("edges",[]))>10000:raise ValueError("route graph cap")
    if not isinstance(s["description"],str) or len(s["description"])>1000:raise ValueError("description")
    plan={"candidateRecipe":"r3-exact-route","advice":self.advise(s["description"])}
   else:raise ValueError("action not allowed")
   by[s["id"]]=s;plans[s["id"]]=plan
  done=[]
  while len(done)<len(by):
   ready=sorted(k for k,s in by.items() if k not in done and all(d in done for d in s["deps"]))
   if not ready:raise ValueError("cycle or unknown prerequisite")
   done.extend(ready)
  if done!=fp["order"]:raise ValueError("factory recipe order mismatch")
  ordered=[{"step":by[k],"proposal":plans[k],"factory_plan":fp} for k in done]
  planid=digest([self.factories.revision, [{"id":x["step"]["id"],"kind":x["step"]["kind"],"req":x["step"]["request"],"deps":x["step"]["deps"],"recipe":x["proposal"]["candidateRecipe"]} for x in ordered]])
  return {"factory":fp,"planId":planid,"ordered":ordered,"proposalOnly":True,"externalActions":False}
 def enqueue(self,steps,learn=False):
  if type(learn) is not bool:raise ValueError("learn flag")
  plan=self.compile(steps);pid=plan["planId"];with_ids={x["step"]["id"]:digest([pid,x["step"]["id"]]) for x in plan["ordered"]}
  with self.tx():
   existing=self.db.execute("SELECT count(*) FROM jobs WHERE plan=?",(pid,)).fetchone()[0]
   if existing:
    if existing!=len(with_ids):raise ValueError("partial plan")
    return {"planId":pid,"duplicate":True,"jobs":existing}
   if self.db.execute("SELECT count(*) FROM jobs").fetchone()[0]+len(with_ids)>256:raise ValueError("profile job cap")
   self.factories.persist("preflight",plan["factory"])
   for x in plan["ordered"]:
    s=x["step"];jid=with_ids[s["id"]]
    self.db.execute("INSERT INTO jobs VALUES(?,?,?,?,?,?,?,?,NULL)",(jid,pid,s["id"],s["kind"],canonical(x),canonical([with_ids[d] for d in s["deps"]]),int(learn),"QUEUED"))
   self.log("plan_enqueued",None,{"planId":pid,"count":len(with_ids),"learn":learn})
  return {"planId":pid,"duplicate":False,"jobs":len(with_ids)}
 def route(self,q,learn):
  # A cached value is accessible only for the exact complete graph and context.
  live_key=digest({"algorithm":"R3-exact-worker-v1","request":q})
  if live_key in self.live_routes:
   result=json.loads(self.live_routes[live_key]);result["hit"]=True;result["expanded"]=0;result["cacheLayer"]="verified-live";self.live_hits+=1;return result
  reg=self.route_call("semantic-register",{"graph":q["graph"]});assert reg["ok"] and not reg["modelActive"]
  ctx=self.route_call("semantic-context",{"origin":q["origin"],"required":q["required"],"actor":q["actor"]})["context"]
  key=digest(ctx);stored=self.db.execute("SELECT body FROM shortcuts WHERE key=?",(key,)).fetchone()
  if stored:
   rec=json.loads(stored[0]);valid=self.route_call("semantic-restore",{"envelope":rec["envelope"]})
   if not valid["ok"]:raise ValueError("shortcut proof rejected")
  z=self.route_call("semantic-resolve",{"context":ctx})
  if not z["ok"] or not z.get("path") or z["path"][0]!=q["origin"] or z["target"]!=z["path"][-1] or bool(stored)!=z["hit"]:raise ValueError("route proof failed")
  if stored and (z["path"]!=rec["path"] or z["cost"]!=rec["cost"]):raise ValueError("shortcut mismatch")
  envelope=self.route_call("semantic-export",{"context":ctx})["envelope"]
  result={"ok":True,"path":z["path"],"target":z["target"],"cost":z["cost"],"hit":z["hit"],"expanded":z["expanded"],"key":key,"context":ctx,"envelope":envelope,"source":"R3-exact-worker-v1","nativeGameValidated":False,"cacheLayer":"restored" if stored else "fresh-exact","persistentShortcut":bool(stored)}
  if len(self.live_routes)>=64:self.live_routes.pop(next(iter(self.live_routes)))
  self.live_routes[live_key]=canonical(result);return result
 def execute(self,row):
  x=json.loads(row["body"]);s=x["step"]
  if x.get("factory_plan",{}).get("revision")!=self.factories.revision:raise ValueError("factory revision changed before native execution; preflight required")
  if row["kind"]=="recipe":
   c=s["request"];z=self.recipe_call("run",{"contract":c,"label":"r4-"+row["id"][:24],"cold":False,"learn":False})
   q=z["report"]
   ok=z["ok"] and q["outcome"]=="PASSED_MICROTEST" and not q["failed"] and q["checks"] and q["recipeHash"]==x["proposal"]["candidateRecipe"] and not q["nativeValidated"]
   return {"ok":bool(ok),"family":c["family"],"goal":c["goal"],"receipt":q["receiptHash"],"recipeHash":q["recipeHash"],"contractHash":q["contractHash"],"route":q["route"],"checks":q["checks"],"failed":q["failed"],"nativeGameValidated":False}
  return self.route(s["request"],bool(row["learn"]))
 def pulse(self,max_jobs=1):
  if type(max_jobs) is not int or not 1<=max_jobs<=4:raise ValueError("pulse budget")
  with self.tx():self.log("pulse_started",None,{"budget":max_jobs})
  completed=[]
  for _ in range(max_jobs):
   with self.tx():
    rows=self.db.execute("SELECT * FROM jobs WHERE state='QUEUED' ORDER BY rowid").fetchall();chosen=None
    for row in rows:
     states=[self.db.execute("SELECT state FROM jobs WHERE id=?",(j,)).fetchone()[0] for j in json.loads(row["deps"])]
     if any(s in ("FAILED","BLOCKED","INTERRUPTED") for s in states):
      self.db.execute("UPDATE jobs SET state='BLOCKED' WHERE id=?",(row["id"],));self.log("blocked_dependency",row["id"],{});continue
     if all(s=="VERIFIED" for s in states):chosen=row;break
    if not chosen:break
    self.db.execute("UPDATE jobs SET state='RUNNING' WHERE id=?",(chosen["id"],));self.log("job_started",chosen["id"],{})
   try:result=self.execute(chosen)
   except Exception as e:result={"ok":False,"error":type(e).__name__+": "+str(e)[:200]}
   try:
    y=json.loads(chosen["body"]);step=y["step"];fp=y["factory_plan"]
    slots=None
    if step["kind"]=="recipe":slots=next((n["slots"] for n in self.byfamily[(step["request"]["family"],step["request"]["goal"])] if "slots" in n),None)
    final=self.factories.final(step,result,fp,slots)
   except Exception as e:final={"revision":self.factories.revision,"approved":False,"resultDigest":digest(result),"reason":str(e)[:250]}
   if not final["approved"]:result["ok"]=False;result["factoryRejected"]=True
   result["factoryFinal"]=final
   state="VERIFIED" if result["ok"] else "FAILED"
   with self.tx():
    self.factories.persist("final",final)
    self.db.execute("UPDATE jobs SET state=?,result=? WHERE id=?",(state,canonical(result),chosen["id"]));self.log("job_"+state.lower(),chosen["id"],{"resultDigest":digest(result)})
    if state=="VERIFIED" and chosen["learn"]:
     if chosen["kind"]=="route":
      rec={k:result[k] for k in ("key","context","path","cost","envelope","source")}
      old=self.db.execute("SELECT body FROM shortcuts WHERE key=?",(result["key"],)).fetchone()
      if old and json.loads(old[0])!=rec:raise ValueError("shortcut conflict")
      self.db.execute("INSERT OR IGNORE INTO shortcuts VALUES(?,?)",(result["key"],canonical(rec)))
      a="origin-"+digest([result["context"],"origin"]);b="target-"+digest([result["context"],result["target"]])
      self.add_node(a,"route-origin",{"context":result["context"]});self.add_node(b,"route-target",{"target":result["target"],"context":result["context"]})
      self.add_edge(a,b,"verified-direct-shortcut",{"path":result["path"],"cost":result["cost"],"proof":digest(rec)})
     else:
      a="run-"+result["receipt"];xyz,_=infer(self.model," ".join(result["checks"])); prior=self.byfamily[(result["family"],result["goal"])];node={**result,"id":a,"xyz":list(xyz),"weight":min(1.,max(n["weight"] for n in prior)+.05),"sourceDigest":SOURCE,"provenance":"actual R17 pure microtest verified locally"};self.add_node(a,"new-verified-microtest",node);self.add_edge(a,result["recipeHash"],"verified-recipe-use",{"contractHash":result["contractHash"],"sourceDigest":SOURCE})
    # A composition becomes evidence only once all dependent steps verified AND plan is learning.
    rest=self.db.execute("SELECT state,learn,result,id FROM jobs WHERE plan=?",(chosen["plan"],)).fetchall()
    if rest and all(z["state"]=="VERIFIED" and z["learn"] for z in rest):
     plan=chosen["plan"];self.add_node(plan,"verified-composition",{"jobs":[z["id"] for z in rest],"receiptDigests":[digest(json.loads(z["result"])) for z in rest],"sourceDigest":SOURCE})
     for z in rest:
      v=json.loads(z["result"]);dst=("run-"+v["receipt"]) if "receipt" in v else "target-"+digest([v["context"],v["target"]])
      self.add_edge(plan,dst,"verified-composition-member",{"job":z["id"]})
   if state=="VERIFIED" and chosen["learn"] and chosen["kind"]=="recipe":self.append_index(node)
   completed.append({"id":chosen["id"],"state":state,"result":result})
  with self.tx():self.log("pulse_finished",None,{"executed":len(completed)})
  return {"completed":completed,"status":self.status()}
 def fast_verified(self,route,contract):
  if type(route) is not dict or set(route)!={"graph","origin","required","actor"} or type(route["graph"]) is not dict or route["graph"].get("source")!="PLAYER-route-r3" or len(route["graph"].get("edges",[]))>10000:raise ValueError("route contract")
  if type(contract) is not dict or contract.get("sourceDigest")!=SOURCE or (contract.get("family"),contract.get("goal")) not in self.byfamily:raise ValueError("typed recipe not supported")
  supported={n["recipeHash"] for n in self.byfamily[(contract["family"],contract["goal"])]}
  if len(supported)!=1:raise ValueError("ambiguous recipe")
  # Exact fast execution of a known typed operation pair, not a proposed new plan.
  # Every microtest still executes fresh. No model authority or learned graph write.
  steps=[{"id":"route","kind":"route","deps":[],"request":route,"description":"verified route"},{"id":"recipe","kind":"recipe","deps":["route"],"request":contract,"description":"verified typed microtest"}]
  try:fp=self.factories.plan(steps)
  except Exception as e:
   with self.tx():self.factories.persist("negative",{"requestDigest":digest(steps),"reason":str(e)[:300]})
   raise
  a=self.route(route,False)
  durable=bool(a.get("persistentShortcut"))
  plan_key=self.factories.event_key("preflight",fp)
  label="r46-fast-"+digest([a["key"],plan_key]) if durable else "r46-fresh-"+uuid.uuid4().hex[:24]
  existing=self.db.execute("SELECT route_key,plan_key FROM factory_fast_links WHERE label=?",(label,)).fetchone()
  if not existing:
   with self.tx():
    self.factories.persist("preflight",fp)
    self.db.execute("INSERT INTO factory_fast_links VALUES(?,?,?)",(label,a["key"],plan_key))
  elif tuple(existing)!=(a["key"],plan_key):raise ValueError("factory fast link conflict")

  x=self.recipe_call("run",{"contract":contract,"label":label,"cold":False,"learn":False})
  q=x["report"]
  if not (x["ok"] and q["outcome"]=="PASSED_MICROTEST" and not q["failed"] and q["checks"] and q["recipeHash"] in supported and not q["nativeValidated"]):raise ValueError("typed microtest failed")
  rr={"ok":True,"receipt":q["receiptHash"],"recipeHash":q["recipeHash"],"contractHash":q["contractHash"],"checks":q["checks"],"failed":q["failed"],"nativeGameValidated":False}
  slots=next(n["slots"] for n in self.byfamily[(contract["family"],contract["goal"])] if "slots" in n)
  final_route=self.factories.final(steps[0],a,fp)
  final_recipe=self.factories.final(steps[1],rr,fp,slots)
  if not final_route["approved"] or not final_recipe["approved"]:
   with self.tx():self.factories.persist("negative",{"reason":"fast final gate","route":final_route,"recipe":final_recipe})
   raise ValueError("factory fast final rejected")
  out={"ok":True,"route":a,"recipe":{**rr,"outcome":q["outcome"],"totalMs":q["totalMs"]},"factoryFinal":[final_route,final_recipe],"factoryRevision":self.factories.revision,"learn":False,"nativeGameValidated":False}
  if durable:
   self.pending_fast.append({"routeKey":a["key"],"receipt":q["receiptHash"],"cacheLayer":a["cacheLayer"],"factoryPlan":plan_key,"factoryFinal":[final_route,final_recipe]})
   if len(self.pending_fast)>=32:self.flush_fast_audit()
  else:
   with self.tx():
    self.factories.persist("final",final_route);self.factories.persist("final",final_recipe)
    self.log("fast_verified_fresh",None,{"routeKey":a["key"],"receipt":q["receiptHash"],"context":a["context"],"path":a["path"],"cost":a["cost"]})
  return out
 def flush_fast_audit(self):
  if not self.pending_fast:return
  with self.tx():
   for q in self.pending_fast:
    if self.db.execute("INSERT OR IGNORE INTO fast_audit VALUES(?,?,?)",(q["receipt"],q["routeKey"],canonical(q))).rowcount:
     for stage in q.get("factoryFinal",[]):self.factories.persist("final",stage)
     self.log("fast_verified_checkpoint",None,q)
  self.pending_fast.clear()
 def recover_fast_audit(self):
  receipt_dir=self.root/"recipe-graph"/"receipts"
  if not receipt_dir.is_dir():return
  paths=list(receipt_dir.glob("*.json"))
  if len(paths)>10000:raise ValueError("audit scan cap")
  known={n["recipeHash"] for n in self.nodes}
  for f in paths:
   if f.stat().st_size>100000:continue
   x=json.loads(f.read_bytes());label=x.get("label","")
   if not isinstance(label,str) or not re.fullmatch(r"r4[56]-fast-[0-9a-f]{64}",label):continue
   if label.startswith("r46-"):
    link=self.db.execute("SELECT route_key,plan_key FROM factory_fast_links WHERE label=?",(label,)).fetchone()
    if not link:raise ValueError("factory receipt link missing")
    key,plan_key=link
   else:key=label.removeprefix("r45-fast-");plan_key=None
   rh=x.get("receiptHash")
   if rh!=f.stem or x.get("outcome")!="PASSED_MICROTEST" or x.get("failed") or not x.get("checks") or x.get("nativeValidated") or x.get("recipeHash") not in known:raise ValueError("fast native receipt invalid")
   if not self.db.execute("SELECT 1 FROM shortcuts WHERE key=?",(key,)).fetchone():raise ValueError("fast receipt shortcut missing")
   if not self.db.execute("SELECT 1 FROM fast_audit WHERE receipt=?",(rh,)).fetchone():
    out={"routeKey":key,"receipt":rh,"cacheLayer":"recovered-native-receipt"}
    if plan_key:
     fp=json.loads(self.db.execute("SELECT body FROM factory_audit WHERE id=?",(plan_key,)).fetchone()[0]);steps=fp["steps"];rec=json.loads(self.db.execute("SELECT body FROM shortcuts WHERE key=?",(key,)).fetchone()[0]);result={"ok":True,"path":rec["path"],"cost":rec["cost"],"context":rec["context"],"source":rec["source"]};rr={"ok":True,"receipt":rh,"recipeHash":x["recipeHash"],"contractHash":x["contractHash"],"checks":x["checks"],"failed":x["failed"],"nativeGameValidated":False};contract=steps[1]["request"];slots=next(n["slots"] for n in self.byfamily[(contract["family"],contract["goal"])] if "slots" in n);finals=[self.factories.final(steps[0],result,fp),self.factories.final(steps[1],rr,fp,slots)];
     if not all(z["approved"] for z in finals):raise ValueError("factory recovery rejected")
     out.update(factoryPlan=plan_key,factoryFinal=finals)
    self.pending_fast.append(out);self.fast_recovered+=1
  self.flush_fast_audit()
 def schedule(self,max_pulses=2,interval_ms=20,budget=1):
  if type(max_pulses) is not int or not 1<=max_pulses<=8 or type(interval_ms) is not int or not 20<=interval_ms<=1000 or type(budget) is not int or not 1<=budget<=4:raise ValueError("schedule bounds")
  with self.tx():self.log("schedule_started",None,{"pulses":max_pulses,"intervalMs":interval_ms,"budget":budget})
  t=time.monotonic();rows=[]
  for i in range(max_pulses):
   target=t+i*interval_ms/1000;remaining=target-time.monotonic()
   if remaining>0:time.sleep(remaining)
   rows.append({"monotonic":time.monotonic(),"result":self.pulse(budget)})
  with self.tx():self.log("schedule_finished",None,{"pulses":len(rows)})
  return {"pulses":rows,"status":self.status()}
 def close(self):
  self.flush_fast_audit()
  self.db.close()
  if self.lockpath.read_text(encoding="utf-8")==self.locktoken:self.lockpath.unlink()

