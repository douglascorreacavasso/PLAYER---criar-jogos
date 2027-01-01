const assert=require('node:assert/strict'),fs=require('fs'),vm=require('vm'),path=require('path');
const web=path.join(__dirname,'../web');
const T=require('../web/vendor/three.min.js');
const context=vm.createContext({devicePixelRatio:1,THREE:{...T,WebGLRenderer:class{setPixelRatio(){}},TextureLoader:class{load(){return new T.Texture()}}}});
for(const file of ['data/vale_mesh','data/vale_cloth','data/memoria_estuario','engines/ramal','engines/orla','engines/vale','engines/estuario','engines/vale_portrait']){
 const src=fs.readFileSync(path.join(web,file+'.js'),'utf8').replace('return {root,animate','return {root,head,p,base,edge,animate').replace('const actors=[make(0),make(1)];','return [make(0),make(1)];');
 vm.runInContext(src,context);
}
const reports=vm.runInContext('valePortrait({})',context).map((a,id)=>{
 const sample=()=>{a.animate(.25,.016,.6,.2,.3,false);return a.p.array.slice()};
 const before=sample();
 let minChin=Infinity,minClearance=Infinity;
 const v=new T.Vector3(),count=360;
 for(let k=0;k<count;k++){
  a.animate(k*.093,.016,(k%17)/16,(k%13)/12,(k%30)/29,false);
  for(let i=0;i<a.p.count;i++){
   if(a.base[3*i+1]>-72)continue;
   v.fromBufferAttribute(a.p,i).applyQuaternion(a.head.quaternion);
   if(a.base[i*3+2]>0&&Math.abs(a.base[i*3])<34){
    minChin=Math.min(minChin,v.y+188-2.5);
   }
   if(v.y<=-135){
    const rx=76+6*id,rz=84+6*id;
    const gap=(1-Math.hypot(v.x/rx,(v.z+91)/rz))*rx-2.5;
    minClearance=Math.min(gap,minClearance);
   }
  }
 }
 assert.deepEqual(sample(),before);
 assert(minClearance>5&&minChin>20);
 return {id,poses:count,chinToFrontMm:+minChin.toFixed(1),radialMarginMm:+minClearance.toFixed(1),drift:false};
});
console.log(reports);
if(process.argv.includes('--save'))fs.writeFileSync(__dirname+'/../../experiencias/estuario_gola.json',JSON.stringify(reports,null,2)+'\n');
