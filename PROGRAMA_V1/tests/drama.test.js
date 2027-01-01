const assert=require('node:assert/strict'),fs=require('fs');
const {read,stories}=require('../web/engines/drama');
const {acting,blocking}=require('../web/engines/margens');
const a=require('../web/data/memoria_margens').aplicacao;
const results=stories.map(({title},m)=>{
 const endings=new Set(),paths=2**a.decisoes;
 for(let i=0;i<paths;i++){
  const p=i.toString(2).padStart(a.decisoes,'0');
  for(let j=0;j<a.decisoes;j++){
   const t=p.slice(0,j),s=read(m,t);
   assert.equal(s.choices.length,2);
   assert.notEqual(read(m,t+'0').line,read(m,t+'1').line);
   assert.equal(read(m,t+p[j]).journal.at(-1),s.choices[p[j]]);
  }
  endings.add(read(m,p).ending);
 }
 assert(paths>=a.rotasMinimas&&endings.size>=a.finaisMinimos);
 return {title,paths,endings:[...endings]};
});
assert.throws(()=>read(0,'22'));
assert.equal(acting({sound:1,phase:.5,mood:1,stress:0}).jaw,0);
assert.equal(blocking({time:0,actor:1,stress:1,mood:1,elapsed:.32,active:0}).nod,0);
console.log(results);
if(process.argv.includes('--save'))fs.writeFileSync(__dirname+'/../../experiencias/margens.json',JSON.stringify(results,null,2)+'\n');
