const assert=require('node:assert/strict'),fs=require('fs'),vm=require('vm');
const T=require('../web/vendor/three.min.js'),context=vm.createContext({...require('../web/engines/revisao')});
vm.runInContext(fs.readFileSync(__dirname+'/../web/engines/viseme.js','utf8'),context);
for(const id of [0,1]){
 const head=new T.Group(),animate=context.makeLips(T,head,id);
 const p=head.children[0].geometry.attributes.position;
 const gap=x=>p.getY(7*65+x)-p.getY(13*65+x);
 for(const text of ['A','o','m','p','b',' ','.','']){
  animate(text,.0825,0);
  assert(p.array.every(Number.isFinite));
  assert.equal(gap(0),0);assert.equal(gap(64),0);
  if(text==='A')assert(Math.abs(gap(32)-11)<.001);
  else if(text==='o')assert(gap(32)>7&&gap(32)<10);
  else assert.equal(gap(32),0);
  animate(text,.166,1);
  for(let x=0;x<65;x++)assert.equal(gap(x),0);
 }
}
console.log('Fechamento, vogais e comissuras conferidos nos dois retratos');
