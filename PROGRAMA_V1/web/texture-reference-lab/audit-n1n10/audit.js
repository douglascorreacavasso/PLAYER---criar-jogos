"use strict";
const fs=require("fs"),path=require("path");
const [old,q]=process.argv.slice(2);
const T=require(path.join(old,"native","texturas_core.js"));
const R=require(path.join(old,"native","texture_reference.js"));
const S=JSON.parse(fs.readFileSync(path.join(old,"private","state.json")));
const F=JSON.parse(fs.readFileSync(path.join(old,"private","family-refine.json")));
const input=JSON.parse(fs.readFileSync(path.join(q,"third-inputs.json")));
const D=x=>R.analyzeDetailed(new Uint8ClampedArray(x),64).descriptor;
const {metrics,gate}=require("./guard");

const load=(p,id,s)=>D(fs.readFileSync(path.join(p,id+"-"+s+".rgba")));
const rows=[],levels={};
for(const o of input.observations){
 const l=o.level,id=o.id,j=S.jobs[id],family=F.rows.find(x=>x.id===id);
 const train=load(path.join(old,"private"),id,"train"),hold=load(path.join(old,"private"),id,"hold"),third=load(q,id,"third");
 const p0=T.preset(o.region==="wall"?"stone":"slate",l,42);
 const score=p=>{const d=D(T.render(p,64,"albedo"));return {recipe:T.normalize(p),train:metrics(d,train),hold:metrics(d,hold),third:metrics(d,third)}};
 const base=score(p0);
 const prior=[j.selected.recipe,...family.alternatives.filter(a=>a.improvesBoth).map(x=>x.recipe)].map(score).sort((a,b)=>a.train.total-b.train.total)[0];
 // New, single deterministic hypothesis: broaden joint scale and temper palette toward the native family.
 // Choose using train only; freeze candidate before holdout/third-region evaluation, never re-fit third.
 const p=prior.recipe,blend=(a,b)=>Math.round((a+b)/2),hx=(a,b)=>"#"+[1,3,5].map(i=>blend(parseInt(a.slice(i,i+2),16),parseInt(b.slice(i,i+2),16)).toString(16).padStart(2,"0")).join("");
 const hypotheses=[prior,score({...p,seed:173,cols:Math.max(2,Math.round(p.cols*.67)),rows:Math.max(2,Math.round(p.rows*.67)),color:hx(p.color,T.preset(p.kind,l,42).color)}),score({...p,seed:179,cols:Math.min(24,Math.round(p.cols*1.5)),rows:Math.min(24,Math.round(p.rows*1.5)),detail:Math.min(1,p.detail+.12)})];
 const frozen=hypotheses.sort((a,b)=>a.train.total-b.train.total)[0];
 const promote=gate(base,frozen);
 const chosen=promote?frozen:base;
 rows.push({id,level:l,region:o.region,base,prior,frozen,chosen,promote,hypotheses:hypotheses.map(x=>({recipe:x.recipe,train:x.train})),physical:{relief:null,BRDF:null,scale:null,registration:null,lighting:null},decision:promote?"autoverificacao descritiva passou; humano pendente":"baseline retida; regressao/plateau"});
 levels[l]??={level:l,reference_id:o.source_id,choices:{}};
 if(promote)levels[l].choices[o.region==="wall"?"left":"floor"]={id:id+"-audit",recipe:chosen.recipe,source_id:o.source_id,review_status:"descriptor-only accepted, reviewer and Douglas pending"};
}
const out={schema:"player-texture-audit-v1",rows,scope:"Three disjoint regions only; one infographic per level, independent scene unavailable; no physical ground truth. New hypotheses limited to two per surface and not repeated; rejected baseline preserved. Pixel distance not fidelity."};
fs.writeFileSync(path.join(q,"autonomous-audit.json"),JSON.stringify(out,null,2));
fs.writeFileSync(path.join(q,"review_plan.json"),JSON.stringify({schema:"player-corridor-review-plan-v1",levels,scope:out.scope,private_reference_images_embedded:false},null,2));
console.log(JSON.stringify({cases:rows.length,promoted:rows.filter(x=>x.promote).length,rows:rows.map(r=>({level:r.level,region:r.region,base:r.base.third.total,after:r.chosen.third.total,promoted:r.promote}))}));
