"use strict";
const fs=require("fs"),path=require("path");
const b=__dirname,q=path.join(b,"private"),T=require(path.join(b,"web","texturas_core.js"));
const f=process.argv[2]||path.join(q,"review_plan.json"),p=JSON.parse(fs.readFileSync(f));
function choose(l,s,k,color,extra={}){const r=T.normalize({...T.preset(k,l,42),color,...extra});p.levels[l].choices[s]={id:"R3-visual-hypothesis-"+l+"-"+s,recipe:r,review_status:"reviewer feedback hypothesis, not approved"}}
for(const s of ["left","right"])choose(1,s,"stone","#a39c90");
for(const s of ["left","right"])choose(2,s,"concrete","#9e5036",{detail:.78,wear:.3});
choose(2,"floor","concrete","#656461",{detail:.35});
for(const s of ["left","right"])choose(3,s,"concrete","#8e7764",{detail:.88,wear:.4});
choose(3,"floor","stone","#827566",{cols:3,rows:4,joint:.045,irregular:.55,detail:.78});
p.scope+=" Revised per reviewer: neutral N1 both walls; N2 single-block diffuse without nested joints and smooth concrete floor; N3 stone-like diffuse wall faces and broad irregular flagstone. New hypotheses not approved.";
fs.writeFileSync(f,JSON.stringify(p,null,2));
