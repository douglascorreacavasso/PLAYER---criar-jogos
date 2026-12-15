'use strict';
// Reproducible texture reference benchmark. Never equate raster reproduction with asset approval.
const fs=require('node:fs'),path=require('node:path');
const M=require('../web/texturas_core.js'),R=require('../web/engines/texture_reference.js');
const MAPS=['albedo','normal','height','roughness','metallic','ao'];
function runCase(rgba,w,h,rect,size=128){
 const ref=R.analyze(R.crop(rgba,w,h,rect));
 const recipe=M.normalize({...M.preset('stone',5),...ref,relief:.6,rough:.7,metal:0});
 const maps=Object.fromEntries(MAPS.map(k=>[k,M.render(recipe,size,k)]));
 return {maps,recipe,scope:'reference-conditioned raster, not independent 3D generation',certified:false};
}
function main(root,out){
 const cases=JSON.parse(fs.readFileSync(path.join(root,'cases.json'),'utf8'));
 if(!Array.isArray(cases)||!cases.length||cases.length>256)throw Error('1–256 casos necessários');
 fs.mkdirSync(out,{recursive:false});
 const seen=new Set();let source=null,rgba=null;const report=[];
 for(const c of cases){
  if(!/^[0-9]{2,3}-[0-9]{2,3}$/.test(c.id)||seen.has(c.id)||!/^[0-9]{2,3}$/.test(c.file)||!Number.isInteger(c.w)||!Number.isInteger(c.h)||c.w<32||c.h<32||c.w*c.h>4194304)throw Error('Caso inválido');
  seen.add(c.id);const file=path.join(root,'input',c.file+'.rgba');
  if(fs.statSync(file).size!==c.w*c.h*4)throw Error('Tamanho RGBA divergente');
  if(source!==file){rgba=fs.readFileSync(file);source=file;}
  const result=runCase(rgba,c.w,c.h,c.rect);
  for(const k of MAPS)fs.writeFileSync(path.join(out,c.id+'_'+k+'.rgba'),result.maps[k],{flag:'wx'});
  report.push({id:c.id,scope:result.scope,certified:false,maps:MAPS});
 }
 fs.writeFileSync(path.join(out,'report.json'),JSON.stringify(report,null,2),{flag:'wx'});
 console.log(cases.length+' recortes; nenhum asset homologado automaticamente.');
}
if(require.main===module){if(process.argv.length!==4)throw Error('Uso: node reference_texture_benchmark.js pasta_dos_casos nova_pasta_saida');main(process.argv[2],process.argv[3]);}
module.exports={runCase,MAPS};
