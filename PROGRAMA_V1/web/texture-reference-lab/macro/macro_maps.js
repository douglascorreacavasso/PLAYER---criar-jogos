"use strict";
const fs=require("fs"),path=require("path"),T=require("./native/texturas_core"),P=JSON.parse(fs.readFileSync(process.argv[2]));
const out=process.argv[3],n=256;
for(let l=4;l<=8;l++){
 const role=[4,6].includes(l)?"left":"floor",r=P.levels[l].choices[role].recipe;
 for(const k of ["albedo","normal","roughness","metallic","ao","mask"]){
  if(T.available(l).includes(k))fs.writeFileSync(path.join(out,"N"+l+"-"+k+".rgba"),Buffer.from(T.render(r,n,k)));
 }
 // Native procedural height sampler; derived estimate, not measured relief.
 const h=new Float32Array(n*n);for(let y=0;y<n;y++)for(let x=0;x<n;x++)h[y*n+x]=T.sample(r,x/(n-1),y/(n-1)).height;
 fs.writeFileSync(path.join(out,"N"+l+"-height.f32"),Buffer.from(h.buffer));
}
