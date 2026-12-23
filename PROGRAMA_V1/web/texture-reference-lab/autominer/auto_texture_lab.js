"use strict";
const fs=require("node:fs"),path=require("node:path"),crypto=require("node:crypto");
const local=path.join(__dirname,"native"),web=path.resolve(__dirname,"../..");
const core=fs.existsSync(path.join(local,"texturas_core.js"))?local:web;
const engineDir=core===local?local:path.join(web,"engines");
const nativePaths={"texturas_core.js":path.join(core,"texturas_core.js"),"texture_reference.js":path.join(engineDir,"texture_reference.js"),"inverse_material.js":path.join(engineDir,"inverse_material.js"),"texture_png.js":path.join(engineDir,"texture_png.js")};
const T=require(nativePaths["texturas_core.js"]),R=require(nativePaths["texture_reference.js"]),I=require(nativePaths["inverse_material.js"]),P=require(nativePaths["texture_png.js"]);
const q=process.env.PLAYER_MINER_WORKSPACE?path.resolve(process.env.PLAYER_MINER_WORKSPACE):path.join(__dirname,"private");if(core!==local&&!process.env.PLAYER_MINER_WORKSPACE)throw Error("Set PLAYER_MINER_WORKSPACE to a separate private output directory");
const input=JSON.parse(fs.readFileSync(path.join(q,"inputs.json"),"utf8"));
for(const [name,file] of Object.entries(nativePaths))if(input.native_hashes?.[name]!==crypto.createHash("sha256").update(fs.readFileSync(file)).digest("hex"))throw Error("native engine changed: create new checkpoint");
const sha=b=>crypto.createHash("sha256").update(b).digest("hex"),clamp=(v,min=0,max=1)=>Math.min(max,Math.max(min,v));
const atomic=(p,v)=>{const tmp=p+".tmp";fs.writeFileSync(tmp,JSON.stringify(v,null,2));fs.renameSync(tmp,p)};
const stateFile=path.join(q,"state.json"),lock=path.join(q,"miner.lock");
const hold=(ms)=>new Promise(r=>setTimeout(r,ms));
function rgba(id,part){const b=fs.readFileSync(path.join(q,id+"-"+part+".rgba"));if(b.length!==64*64*4)throw Error("invalid observation");return new Uint8ClampedArray(b)}
function descriptor(data){return R.analyzeDetailed(data,64).descriptor}
function rgb(color){return [1,3,5].map(i=>parseInt(color.slice(i,i+2),16))}
function hex(vals){return "#"+vals.map(x=>Math.round(clamp(x,0,255)).toString(16).padStart(2,"0")).join("")}
function trial(p,target,holdout){
 const rgba=T.render(p,64,"albedo"),d=descriptor(rgba);
 return {recipe:T.normalize(p),train:R.compare(d,target),holdout:R.compare(d,holdout),descriptor:d,rgba};
}
function fit(obs,feedback=null){
 const a=rgba(obs.id,"train"),b=rgba(obs.id,"hold"),raw=descriptor(a),test=descriptor(b),p0=T.preset(obs.kind,obs.level,42);
 const proposed=I.propose(a,64,64,{size:32,max:4});const delighted=I.delight(a,64,64,{radius:8,strength:.35}); // evidence only: do not assert unlit albedo
 const baseline=trial(p0,raw,test),baseRGB=rgb(p0.color),gain=raw.slice(0,3).map((m,i)=>clamp(m/Math.max(.05,baseline.descriptor[i]),.55,1.65)),col=hex(baseRGB.map((v,i)=>v*gain[i]));
 let options=[baseline];const palette={...p0,color:col};
 for(const [seed,detail,cols,rows,joint,irregular] of [[42,p0.detail,p0.cols,p0.rows,p0.joint,p0.irregular],[47,.35,4,6,.025,.1],[101,.75,8,12,.04,.45],[42,.9,12,16,.025,.7],[53,.2,3,4,.07,.1],[11,.55,6,8,.055,.6]]){
  options.push(trial(T.normalize({...palette,seed,detail,cols,rows,joint,irregular}),raw,test));
 }
 if(feedback){
  const delta=feedback.adjustment||"none";
  if(!["none","lighter","darker","more_detail","less_detail"].includes(delta))throw Error("unknown feedback");
  const p=options[1].recipe,c=rgb(p.color),factor=delta==="lighter"?1.12:delta==="darker"?.88:1;
  options.push(trial(T.normalize({...p,color:hex(c.map(v=>v*factor)),detail:clamp(p.detail+(delta==="more_detail"?.2:delta==="less_detail"?-.2:0))}),raw,test));
 }
 // Select only against train; confirm heldout improvement afterwards, never assign 100% visual fidelity.
 const best=options.slice(1).sort((a,b)=>a.train-b.train)[0],trainGain=baseline.train-best.train,holdGain=baseline.holdout-best.holdout;
 const promoted=trainGain>.001&&holdGain>.001,chosen=promoted?best:baseline;
 return {baseline,best,chosen,promoted,trainGain,holdGain,attempts:options.map(x=>({recipe:x.recipe,train:x.train,holdout:x.holdout})),proposed,delight:{method:delighted.method,meanLogCorrection:delighted.meanLogCorrection,clippedFraction:delighted.clippedFraction,scope:delighted.scope},feedbackApplied:!!feedback};
}
async function png(name,recipe,map="albedo",size=64){
 const result=await P.encode(T,recipe,size,map,{rows:8});const bytes=Buffer.concat(result.parts.map(x=>Buffer.from(x)));fs.writeFileSync(path.join(q,name),bytes);return {name,sha256:sha(bytes),width:size,height:size,bytes:bytes.length}
}
async function mapAudit(recipe,key){
 const maps=T.available(recipe.level),checks=[];for(const map of maps){
  const a=T.render(recipe,64,map);
  if(a.length!==64*64*4||a.some((v,i)=>i%4===3&&v!==255))throw Error("map invalid "+map);
  let min=255,max=0,avg=0;for(let k=0;k<a.length;k+=4){min=Math.min(min,a[k]);max=Math.max(max,a[k]);avg+=a[k]/4096}
  const entry=await png(key+"-"+map+".png",recipe,map);
  checks.push({map,min,max,mean:Number(avg.toFixed(3)),...entry});
 }
 return checks;
}
async function run(limit=30,feedbackPath=null,recover=false,retryErrors=false){
 if(!Number.isInteger(limit)||limit<0||limit>40)throw Error("batch limit must be 0..40");
 // A bounded single process; journal state atomic per job. Stale locks may be recovered explicitly only after verifying process terminated.
 let fd;try{fd=fs.openSync(lock,"wx");}catch(e){
  if(e.code!=="EEXIST"||!recover)throw Error("mining lock exists: check active owner before resuming");
  const previous=JSON.parse(fs.readFileSync(lock,"utf8"));if(!Number.isInteger(previous.pid)||previous.pid<=0)throw Error("invalid lock; inspect manually");
  try{process.kill(previous.pid,0);throw Error("mining owner still alive");}catch(err){if(err.code!=="ESRCH")throw err}
  fs.renameSync(lock,lock+".stale-"+Date.now());fd=fs.openSync(lock,"wx");
 }
 fs.writeFileSync(fd,JSON.stringify({pid:process.pid,created:new Date().toISOString()}));
 try{
  let s=fs.existsSync(stateFile)?JSON.parse(fs.readFileSync(stateFile)): {schema:"player-autominer-state-v1",source_signature:sha(Buffer.from(JSON.stringify(input))),jobs:{},feedback_rounds:{}};
  if(s.source_signature!==sha(Buffer.from(JSON.stringify(input))))throw Error("inputs differ; use new checkpoint");
  const assetFile=path.join(q,"asset_inputs.json"),assets=fs.existsSync(assetFile)?JSON.parse(fs.readFileSync(assetFile)): {observations:[]};
  const assetSig=sha(Buffer.from(JSON.stringify(assets)));
  if(s.asset_signature&&s.asset_signature!==assetSig)throw Error("bundled asset inputs differ; use new checkpoint");s.asset_signature=assetSig;
  const jobs=[...[...input.observations,...assets.observations].map(o=>({key:o.id,type:"reference",obs:o})),...T.allKinds.flatMap(kind=>Array.from({length:10},(_,i)=>({key:kind+"-N"+(i+1),type:"catalog",kind,level:i+1})))];
  if(retryErrors){s.error_history??=[];for(const [id,v] of Object.entries(s.jobs))if(v.status==="error"){s.error_history.push({id,...v,retired:new Date().toISOString()});delete s.jobs[id];}atomic(stateFile,s);}
  let n=0;
  if(feedbackPath){
   const f=JSON.parse(fs.readFileSync(feedbackPath));if(f.schema!=="player-auto-feedback-v1"||!Array.isArray(f.feedback)||f.feedback.length>64)throw Error("feedback schema invalid");
   const id=sha(Buffer.from(JSON.stringify(f)));if(s.feedback_rounds[id])return s;const records=[];
   for(const entry of f.feedback){if(!["review","approved","rejected"].includes(entry.verdict))throw Error("invalid verdict");const old=jobs.find(j=>j.type==="reference"&&j.key===entry.id);if(!old)continue;
    const fitResult=fit(old.obs,entry),key=old.key+"-fb-"+id.slice(0,8);const preview=await png(key+"-albedo.png",fitResult.chosen.recipe);
    records.push({source:old.key,origin:f.origin==="synthetic_test"?"synthetic_test":"local_unverified",verdict:entry.verdict,adjustment:entry.adjustment,selected:fitResult.chosen.recipe,attempts:fitResult.attempts,promoted:fitResult.promoted,preview,train:fitResult.chosen.train,holdout:fitResult.chosen.holdout,scope:"feedback proposal, user approval separate"});
   }
   s.feedback_rounds[id]=records;atomic(stateFile,s);
  }
  for(const j of jobs){if(n>=limit||fs.existsSync(path.join(q,"STOP_AFTER_JOB")))break;if(s.jobs[j.key])continue;
   try{
    if(j.type==="reference"){
     const f=fit(j.obs),key=j.key;
     const chosenPreview=await png(key+"-chosen.png",f.chosen.recipe),baselinePreview=await png(key+"-baseline.png",f.baseline.recipe);
     s.jobs[key]={status:"review",type:j.type,observation:j.obs,baseline:{recipe:f.baseline.recipe,train:f.baseline.train,holdout:f.baseline.holdout,preview:baselinePreview},candidate:{recipe:f.best.recipe,train:f.best.train,holdout:f.best.holdout},selected:{recipe:f.chosen.recipe,train:f.chosen.train,holdout:f.chosen.holdout,preview:chosenPreview},promoted:f.promoted,trainGain:f.trainGain,holdGain:f.holdGain,attempts:f.attempts,proposals:f.proposed,delight:f.delight,maps:await mapAudit(f.chosen.recipe,key+"-selected"),physicalMeasured:false,scope:"descriptor comparison of unregistered scene proxy; no pixel fidelity or material measurement"};
    }else{
     const p=T.preset(j.kind,j.level,42),maps=await mapAudit(p,j.key);
     s.jobs[j.key]={status:"catalog_generated",type:j.type,kind:j.kind,level:j.level,recipe:p,maps,physicalMeasured:false,scope:"procedural reference-free candidate; no matching reference claim"};
    }
   }catch(e){s.jobs[j.key]={status:"error",type:j.type,reason:e.message};}
   n++;s.updated=new Date().toISOString();atomic(stateFile,s);console.log(j.key,s.jobs[j.key].status);
   // One engine thread and brief gap; no GPU or external process.
   await hold(80);
  }
  const counts={total:jobs.length,done:Object.keys(s.jobs).length,reference:Object.values(s.jobs).filter(j=>j.type==="reference"&&j.status==="review").length,catalog:Object.values(s.jobs).filter(j=>j.type==="catalog"&&j.status==="catalog_generated").length,promoted:Object.values(s.jobs).filter(j=>j.promoted).length,errors:Object.values(s.jobs).filter(j=>j.status==="error").length};
  atomic(path.join(q,"summary.json"),{counts,reference_files:input.references_total,bundled_reference_files:assets.observations.length,non_surface_diagrams:input.diagram_or_ui,source_signature:s.source_signature,updated:s.updated,limits:"64px previews, one Node process, no GPU, no network, no production writes; N9/N10 are procedural only"});
  atomic(path.join(q,"corridor_candidates.json"),{schema:"player-corridor-candidates-v1",candidates:Object.entries(s.jobs).filter(([k,v])=>v.type==="reference"&&v.status==="review").map(([id,v])=>({id,kind:v.observation.kind,level:v.observation.level,recipe:v.selected.recipe,promoted:v.promoted,scope:v.scope}))});
  console.log(JSON.stringify(counts));return s;
 }finally{if(fd!==undefined){fs.closeSync(fd);fs.unlinkSync(lock)}}
}
module.exports={fit,descriptor,trial};
if(require.main===module)run(Number(process.argv[2]||30),process.argv.slice(3).find(x=>!x.startsWith("--"))||null,process.argv.includes("--recover"),process.argv.includes("--retry-errors")).catch(e=>{console.error(e.message);process.exitCode=1});

