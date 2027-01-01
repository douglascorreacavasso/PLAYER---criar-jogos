const assert=require('node:assert/strict'),B=require('../web/engines/rail'),mem=require('../web/data/memoria_ramal');
const report=[];
B.stories.forEach((story,m)=>{
 const endings={};
 function visit(path){
  const s=B.read(m,path);
  if(s.end){
   assert.equal(path.length,5);
   if(path[4]===2)assert.ok(s.trust>=2&&s.mask===3);
   endings[s.end]=(endings[s.end]||0)+1;return;
  }
  assert.ok(s.options.length>=2&&s.text);
  assert.equal(s.history.length,path.length);
  if(path.length===4&&!s.unlocked)assert.throws(()=>B.read(m,path.concat(2)));
  for(let i=0;i<s.options.length;i++)visit(path.concat(i));
 }
 visit([]);
 assert.equal(Object.keys(endings).length,3);
 const paths=Object.values(endings).reduce((a,b)=>a+b);
 assert.ok(paths>=mem.aplicacao.minimoDeRotas);
 report.push({title:story.title,paths,endings});
});
console.log(report);
if(process.argv.includes('--save'))require('fs').writeFileSync('../experiencias/ramal.json',JSON.stringify(report,null,2)+'\n');
