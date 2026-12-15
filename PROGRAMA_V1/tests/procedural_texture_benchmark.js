'use strict';
// Independent recipes, no reference pyramid or copied pixels.
const M=require('../web/texturas_core.js'),fs=require('node:fs'),path=require('node:path');
function fit(c,a){
 if(!M.kinds.includes(c.kind)||!Array.isArray(c.rgb)||c.rgb.length!==3||c.rgb.some(v=>!Number.isFinite(v)||v<0||v>255)||a.length!==64*64*4)throw Error('Entrada inválida');
 let best=null,variants=0;
 for(const seed of [42,73,113])for(const cols of [3,6,12])for(const mult of [.9,1.12])for(const level of [5,7]){
  const color='#'+c.rgb.map(v=>Math.round(Math.min(255,v*mult)).toString(16).padStart(2,'0')).join('');
  const recipe=M.normalize({...M.preset(c.kind,level,seed),color,cols,rows:cols===3?4:cols===6?8:12});
  const b=M.render(recipe,64,'albedo');let err=0;
  for(let i=0;i<b.length;i++)if(i%4!==3)err+=Math.abs(a[i]-b[i]);err/=64*64*3;variants++;
  if(!best||err<best.err)best={recipe,err};
 }
 return {...best,variants,pixels:M.render(best.recipe,128,'albedo'),certified:false};
}
function main(root,out){
 const cases=JSON.parse(fs.readFileSync(path.join(root,'procedural_cases.json'),'utf8'));if(!Array.isArray(cases)||!cases.length||cases.length>64)throw Error('1–64 casos necessários');
 fs.mkdirSync(out);const seen=new Set(),report=[];
 for(const c of cases){
  if(!/^[0-9]{2,3}-[0-9]{2,3}$/.test(c.id)||seen.has(c.id))throw Error('ID inválido');seen.add(c.id);
  const input=path.join(root,'raw',c.id+'_target64.rgba');if(fs.statSync(input).size!==16384)throw Error('Tamanho inválido');
  const {pixels,...result}=fit(c,fs.readFileSync(input));fs.writeFileSync(path.join(out,c.id+'_procedural.rgba'),pixels,{flag:'wx'});report.push({...c,...result});
 }
 fs.writeFileSync(path.join(out,'procedural_report.json'),JSON.stringify(report,null,2),{flag:'wx'});
}
if(require.main===module){if(process.argv.length!==4)throw Error('Uso: node procedural_texture_benchmark.js pasta_dos_casos nova_pasta_saida');main(process.argv[2],process.argv[3]);}
module.exports={fit};
