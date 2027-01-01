const assert=require('node:assert/strict'),fs=require('fs'),vm=require('vm'),path=require('path');
const web=path.join(__dirname,'../web');
const T=require('../web/vendor/three.min.js');
const context=vm.createContext({devicePixelRatio:1,THREE:{...T,WebGLRenderer:class{setPixelRatio(){}},TextureLoader:class{load(){return new T.Texture()}}}});
for(const file of ['data/vale_mesh','data/vale_cloth','data/memoria_estuario','engines/ramal','engines/orla','engines/vale','engines/estuario','engines/revisao','engines/viseme','engines/groom','engines/wardrobe','data/cast_fronts','engines/vale_portrait']){
 const src=fs.readFileSync(path.join(web,file+'.js'),'utf8').replace('return {root,animate','return {root,head,p,base,g,edge,animate').replace('const actors=[make(0),make(1)];','return [make(0),make(1)];');
 vm.runInContext(src,context);
}
const roster=require('../web/data/cast_fronts');
const reports=roster.map((c,k)=>{
 const id=c.id,a=vm.runInContext('valePortrait({},false,CastFronts['+k+'])',context)[id];
 const sample=()=>{a.animate(.25,.016,.6,.2,.3,false);return a.p.array.slice()};
 const before=sample();
 const triangles=[],indices=a.g.index.array;
 const normal=(p,i,j,k)=>{
  const x=new T.Vector3().fromArray(p,i*3);
  return new T.Vector3().fromArray(p,j*3).sub(x).cross(new T.Vector3().fromArray(p,k*3).sub(x));
 };
 for(let j=0;j<indices.length;j+=3){
  const ids=Array.from(indices.subarray(j,j+3));
  if(ids.every(i=>a.base[3*i+1]<-78&&a.base[3*i+1]>-122&&a.base[3*i+2]>-35)){
   const n=normal(a.base,...ids);
   if(n.length()>.001)triangles.push([ids,n]);
  }
 }
 assert(triangles.length>50);
 let minChin=Infinity,minClearance=Infinity;
 const v=new T.Vector3(),count=360;
 for(let k=0;k<count;k++){
  a.animate(k*.093,.016,(k%17)/16,(k%13)/12,(k%30)/29,false,'aoump',k%99/100);
  for(const [ids,n] of triangles)assert(normal(a.p.array,...ids).dot(n)>0,'Dobra invertida no queixo em '+id+' pose '+k);
  for(let i=0;i<a.p.count;i++){
   if(a.base[3*i+1]>-72)continue;
   v.fromBufferAttribute(a.p,i).applyQuaternion(a.head.quaternion).add(a.head.position);
   if(a.base[i*3+2]>0&&Math.abs(a.base[i*3])<34){
    minChin=Math.min(minChin,v.y-a.edge[0][1]-2.5);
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
 return {name:c.name,id,poses:count,chinToFrontMm:+minChin.toFixed(1),radialMarginMm:+minClearance.toFixed(1),drift:false};
});
assert.equal(new Set(roster.map(c=>c.name)).size,roster.length);
for(const key of ['jaw','chin','cheek','eyes','bridge','cloth','skin','style','hair'])assert.equal(new Set(roster.map(c=>c[key])).size,roster.length,key);
console.log(reports);
if(process.argv.includes('--save'))fs.writeFileSync(__dirname+'/../../experiencias/trinca_gola.json',JSON.stringify(reports,null,2)+'\n');
