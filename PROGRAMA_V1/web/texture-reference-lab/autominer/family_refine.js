"use strict";
const fs=require("node:fs"),path=require("node:path"),{fit}=require("./auto_texture_lab");
const q=process.env.PLAYER_MINER_WORKSPACE?path.resolve(process.env.PLAYER_MINER_WORKSPACE):path.join(__dirname,"private");
const state=JSON.parse(fs.readFileSync(path.join(q,"state.json"))),existing=JSON.parse(fs.readFileSync(path.join(q,"corridor_candidates.json")));
const rows=[],extra=[];
for(const [id,j] of Object.entries(state.jobs)){
 if(j.type!=="reference"||j.status!=="review"||!j.observation.region.match(/^(wall|floor)$/))continue;
 const kinds=j.observation.region==="floor"?["stone","tile","concrete"]:["stone","brick"];
 const alternatives=[];
 for(const kind of kinds.filter(k=>k!==j.observation.kind)){
  const f=fit({...j.observation,kind});
  const selected=f.chosen,better=selected.train<j.selected.train-.001&&selected.holdout<j.selected.holdout-.001;
  const record={kind,recipe:selected.recipe,train:selected.train,holdout:selected.holdout,improvesBoth:better};
  alternatives.push(record);if(better||j.observation.region==="floor"&&kind==="stone"){
   extra.push({id:id+"-family-"+kind,kind,level:j.observation.level,recipe:selected.recipe,promoted:better,scope:"plausible material-family hypothesis; no visual fidelity claim, review in scene"});
  }
 }
 rows.push({id,originalKind:j.observation.kind,original:{train:j.selected.train,holdout:j.selected.holdout},alternatives});
}
const out={schema:"player-family-refinement-v1",rows,improvements:extra.filter(x=>x.promoted).length,proposals:extra.length,scope:"second pass; descriptor-only, source scene unregistered; texture family may be wrong; no production deployment"};
fs.writeFileSync(path.join(q,"family-refine.json"),JSON.stringify(out,null,2));
fs.writeFileSync(path.join(q,"corridor_candidates_v2.json"),JSON.stringify({...existing,candidates:[...existing.candidates,...extra]},null,2));
console.log(JSON.stringify({tested:rows.length,variants:rows.reduce((n,r)=>n+r.alternatives.length,0),improved:out.improvements,proposals:out.proposals,T16:rows.find(r=>r.id==="T16-floor")?.alternatives.map(a=>({kind:a.kind,train:a.train,holdout:a.holdout,improved:a.improvesBoth}))}));

