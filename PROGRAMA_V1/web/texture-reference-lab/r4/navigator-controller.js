"use strict";
const plan=JSON.parse($("plan").textContent),allowedLevels=[1,2,3,4,5,6,7,8],defaults=surfaces.map(s=>JSON.parse(JSON.stringify(s))),baselineSurfaces=defaults.map(s=>({...s}));
let activeLevel=1;refUrl=null;
function validRecipe(choice,level){
 if(!choice||!choice.recipe||choice.recipe.level!==level||!kinds.includes(choice.recipe.kind)||choice.recipe.reference||choice.recipe.voxel||choice.recipe.strokes?.length)throw Error("invalid procedural choice");
 return PlayerTexture.normalize(choice.recipe)
}
function clearMeshes(){for(const s of [...surfaces,...baselineSurfaces])if(s.buffer){gl.deleteBuffer(s.buffer);s.buffer=null}for(const v of cache.values())for(const t of v.textures)gl.deleteTexture(t);cache.clear()}
function setLevel(level){
 if(!allowedLevels.includes(level))throw Error("level invalid");
 activeLevel=level;clearMeshes();
 for(let i=0;i<defaults.length;i++){
  const orig=defaults[i],base=baselineSurfaces[i],cand=surfaces[i],choice=plan.levels[String(level)]?.choices?.[orig.id];
  Object.assign(base,{kind:orig.kind,level,candidateRecipe:null,candidateId:null});
  Object.assign(cand,{kind:orig.kind,level,candidateRecipe:null,candidateId:null});
  if(choice){const recipe=validRecipe(choice,level);cand.kind=recipe.kind;cand.candidateRecipe=recipe;cand.candidateId=choice.id;}
  build(base);build(cand)
 }
 $("heading").textContent="N"+level+"  mesma c�mera";$("summary").textContent=PlayerGraphics.profiles[level-1][0];$("refId").textContent="Refer�ncia sugerida "+(plan.levels[String(level)]?.reference_id||"-");
 $("levels").querySelectorAll("button").forEach(b=>b.classList.toggle("active",Number(b.dataset.level)===level));
 refreshList();renderPair()
}
function refreshList(){
 $("sceneList").replaceChildren();
 for(let i=0;i<surfaces.length;i++){const s=surfaces[i],base=baselineSurfaces[i],d=document.createElement("div");d.className="surface";d.textContent=s.name+" N"+activeLevel+" | "+base.kind+"  "+s.kind+(s.candidateId?"  "+s.candidateId:"  baseline");$("sceneList").append(d)}
 const s=surfaces.find(s=>s.id===$("surface").value)||surfaces[0];
 $("selectedSurface").textContent=s.name+" / N"+activeLevel+" / "+s.kind+" / "+(s.candidateId||"baseline preservada")
}
function renderPair(){
 render(baselineSurfaces);const base=canvas.toDataURL();$("baseline").src=base;$("baseMetric").textContent=$("metrics").textContent;
 render(surfaces)
}
function navigate(k){k=k.toLowerCase();if(k==="w")camera[2]=Math.min(11,camera[2]+.3);else if(k==="s")camera[2]=Math.max(.2,camera[2]-.3);else if(k==="a")camera[0]=Math.max(-2,camera[0]-.2);else if(k==="d")camera[0]=Math.min(2,camera[0]+.2);else if(k==="arrowleft")yaw-=.1;else if(k==="arrowright")yaw+=.1;else return;renderPair()}
for(const l of allowedLevels){const b=document.createElement("button");b.dataset.level=l;b.textContent="N"+l;b.onclick=()=>setLevel(l);$("levels").append(b)}
for(const s of surfaces)$("surface").add(new Option(s.name,s.id));
$("surface").onchange=refreshList;canvas.onkeydown=e=>{if(["w","a","s","d","arrowleft","arrowright"].includes(e.key.toLowerCase())){e.preventDefault();navigate(e.key)}};
document.querySelectorAll("[data-nav]").forEach(b=>b.onclick=()=>navigate(b.dataset.nav));
$("light").oninput=renderPair;$("wet").oninput=renderPair;$("shadow").onchange=renderPair;$("reset").onclick=()=>{camera=[0,1.55,.55];yaw=0;renderPair()};$("refresh").onclick=renderPair;
$("file").onchange=()=>{if(refUrl)URL.revokeObjectURL(refUrl);const f=$("file").files[0];if(f){refUrl=URL.createObjectURL(f);$("reference").hidden=false;$("reference").src=refUrl}};
function payload(){return {schema:"player-corridor-review-v1",level:activeLevel,referenceId:plan.levels[String(activeLevel)]?.reference_id,camera:[...camera],yaw,light:Number($("light").value),wet:Number($("wet").value),shadow:$("shadow").checked,surfaces:surfaces.map((s,i)=>({id:s.id,level:s.level,baselineKind:baselineSurfaces[i].kind,kind:s.kind,candidateId:s.candidateId,recipe:s.maps.p,triangles:s.vertices.length/33,displacement:s.displacementStats||null,previewSize:s.maps.size})),feedback:[...feedback],scope:plan.scope}}
$("record").onclick=()=>{const s=surfaces.find(s=>s.id===$("surface").value);feedback.push({id:s.id,level:activeLevel,kind:s.kind,referenceId:plan.levels[String(activeLevel)]?.reference_id,candidateId:s.candidateId,verdict:$("verdict").value,reviewRole:$("role").value,notes:$("notes").value,camera:[...camera],yaw,created:new Date().toISOString()});$("log").textContent=feedback.length+" parecer(es) local(is)."};
function download(name,url){let a=document.createElement("a");a.href=url;a.download=name;a.click()}
$("export").onclick=()=>{let u=URL.createObjectURL(new Blob([JSON.stringify(payload(),null,2)],{type:"application/json"}));download("player-corridor-review-feedback.json",u);setTimeout(()=>URL.revokeObjectURL(u),1000)};
$("capture").onclick=()=>download("player-corridor-N"+activeLevel+"-candidate.png",canvas.toDataURL());
function bench(){
 const id=$("surface").value,idx=surfaces.findIndex(s=>s.id===id),orig=baselineSurfaces[idx],cand=surfaces[idx];if(!cand)return;
 const quad=Q([-1,1,3],[1,1,3],[-1,3,3],[1,3,3],[0,0,-1]),save=[...camera],saveYaw=yaw;
 camera=[0,2,.55];yaw=0;
 for(const [source,target] of [[orig,"benchBase"],[cand,"benchCandidate"]]){
 const panel={...source,id:"bench",quads:[quad],buffer:null};build(panel);render([panel]);$(target).src=canvas.toDataURL();gl.deleteBuffer(panel.buffer)
 }
 camera=save;yaw=saveYaw;renderPair()
}
$("bench").onclick=bench;for(const k of ["normalOn","pbrOn","blendOn","decalOn"])$(k).onchange=renderPair;
window.reviewNavigator={payload,setLevel,navigate,bench,geometrySignature:()=>surfaces.map(s=>{let h=2166136261;for(const v of new Uint8Array(s.vertices.buffer))h=Math.imul(h^v,16777619);return [s.id,s.vertices.length,(h>>>0).toString(16)]})};setLevel(1);
