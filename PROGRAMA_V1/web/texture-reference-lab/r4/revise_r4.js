"use strict";
const fs=require("fs"),path=require("path"),T=require("./web/texturas_core");
const f=process.argv[2]||path.join(__dirname,"private","review_plan.json"),p=JSON.parse(fs.readFileSync(f));function choose(l,s,k,color,extra={}){p.levels[l].choices[s]={id:"R4-"+l+"-"+s,recipe:T.normalize({...T.preset(k,l,42),color,...extra}),review_status:"experimental hypothesis from real feedback, not approved"}}
for(const s of ["left","right"])choose(1,s,"stone","#a49a8a");
choose(1,"ceiling","stone","#514c45");choose(1,"end","stone","#837968");
for(const s of ["left","right"])choose(2,s,"concrete","#a65e45",{detail:.8,wear:.3});
choose(2,"floor","concrete","#666766",{detail:.12});
for(const s of ["left","right"])choose(3,s,"concrete","#927b60",{detail:.5,wear:.4});
choose(3,"floor","brick","#928271",{cols:3,rows:4,joint:.045,irregular:.7,detail:.82});
for(let l=4;l<=8;l++){
 for(const s of ["left","right"])choose(l,s,"concrete","#8e7962",{detail:.78,wear:.45,rough:.7,relief:.14});
 choose(l,"floor","stone","#8c7c6b",{cols:4,rows:5,irregular:.62,rough:.55,relief:.19,wear:.55});
}
fs.writeFileSync(f,JSON.stringify(p,null,2));
