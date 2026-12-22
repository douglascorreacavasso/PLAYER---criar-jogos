/* Independent fidelity proof on a native Godot 4.8 GLB. No programs embedded in fixtures. */
import {readFile,stat} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';

const moduleFile=process.argv[2];
const fixture=process.argv[3]||new URL('./',import.meta.url).pathname;
if(!moduleFile)throw Error('usage: node verificar-adapter.mjs <adapter.mjs> [fixture-dir]');
const lib=await import(pathToFileURL(resolve(moduleFile)).href);
const {inspectGodotGlb,sampleGodotPose}=lib;
const makeBuf=b=>b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);
const open=async(name)=>makeBuf(await readFile(resolve(fixture,name)));
const target=JSON.parse(await readFile(resolve(fixture,'oracle-godot48.json'),'utf8'));
const same=(a,b)=>assert.deepEqual(a,b);
const near=(actual,want,tol=3e-6)=>{
  same(actual.length,want.length);
  actual.forEach((x,i)=>assert.ok(Math.abs(x-want[i])<=tol,`${x} != ${want[i]} (at ${i})`));
};
const asArray=a=>Array.from(a??[]);
function flattened(x){
  const y=asArray(x);
  return y.length && (Array.isArray(y[0])||ArrayBuffer.isView(y[0]))?y.flatMap(v=>Array.from(v)):y;
}

const data=await open('diorama-godot48.glb');
const probeHash=createHash('sha256').update(new Uint8Array(data)).digest('hex');
same(probeHash,target.sha256);
let net=0;
const oldFetch=globalThis.fetch;
globalThis.fetch=()=>{net++;throw Error('rede nao autorizada por este ensaio')};
try{
  const m=inspectGodotGlb(data);
  same(m.nodes.length,5);same(m.meshes.length,2);same(m.materials.length,2);
  assert.ok(m.source.generator.includes(target.godot_source_commit));
  const byName=new Map(m.nodes.map(n=>[n.name,n]));
  const parentOf=n=>m.nodes.find(p=>p.id===byName.get(n)?.parentId)?.name??null;
  same(parentOf('Diorama'),null);same(parentOf('Vitrine'),'Diorama');
  same(parentOf('Suporte'),'Vitrine');same(parentOf('Cubo_Ambar'),'Suporte');same(parentOf('Bloco_Azul'),'Vitrine');
  near(asArray(byName.get('Vitrine').translation),[3,1,-2]);
  near(asArray(byName.get('Vitrine').scale),[2,1,.5]);
  near(asArray(byName.get('Vitrine').rotation),[0,Math.SQRT1_2,0,Math.SQRT1_2]);
  let triangles=0;
  for(const [key,ref] of Object.entries(target.instances)){
    const node=byName.get(key), W=asArray(node.worldMatrix);
    assert.equal(W.length,16);
    near(W.slice(12,15),ref.center_m);
    const transform=(x,y,z)=>[W[0]*x+W[4]*y+W[8]*z+W[12],W[1]*x+W[5]*y+W[9]*z+W[13],W[2]*x+W[6]*y+W[10]*z+W[14]];
    const mesh=m.meshes[node.mesh]??m.meshes.find(x=>x.id===node.mesh);
    assert.ok(mesh?.primitives?.length===1,key);
    const p=mesh.primitives[0],coords=flattened(p.positions),ind=flattened(p.indices);
    same(coords.length/3,24);same(ind.length,36);
    assert.ok(ind.every(i=>Number.isInteger(i)&&i>=0&&i<coords.length/3));
    triangles+=ind.length/3;
    const low=[Infinity,Infinity,Infinity],high=[-Infinity,-Infinity,-Infinity];
    for(let i=0;i<coords.length;i+=3){
      transform(...coords.slice(i,i+3)).forEach((n,j)=>{low[j]=Math.min(low[j],n);high[j]=Math.max(high[j],n);});
    }
    near(low,ref.bounds_m[0]);near(high,ref.bounds_m[1]);
    const col=m.materials[p.material]??m.materials.find(x=>x.id===p.material);
    const expected=target.materials.find(x=>x.node===key);
    near(asArray(col.baseColor),expected.rgba_linear);near([col.metallic,col.roughness],[expected.metallic,expected.roughness]);
  }
  same(triangles,24);
  const a=m.animations[0];
  same(m.animations.length,1);same(a.name,'Elevar_suporte');same(a.channels.length,1);
  const ch=a.channels[0];
  same(m.nodes.find(n=>n.id===ch.nodeId).name,target.animation.target);
  same(ch.path,'translation');same(ch.interpolation,'LINEAR');
  near(asArray(ch.times),target.animation.times_s);
  near(flattened(ch.values),target.animation.values_m.flat());
  const poseSamples=[];
  for(const [time,yy] of [[0,3],[.25,3.3],[.5,3.6],[1,3]]){
    const pose=sampleGodotPose(m,0,time),amber=asArray(pose[byName.get('Cubo_Ambar').id]).slice(12,15),blue=asArray(pose[byName.get('Bloco_Azul').id]).slice(12,15);
    near(amber,[3.125,yy,-5]);near(blue,[3.5,1.25,-1]);poseSamples.push({time,amber,blue});
  }
  const rejected={};
  for(const name of ['nao-e-glb','truncado','buffer-externo','textura-externa','ciclo-no',
                     'extensao-obrigatoria-incompativel','versao-incompativel']){
    const v=await open('negativos/'+name+'.glb');
    assert.throws(()=>inspectGodotGlb(v),e=>{rejected[name]=String(e.message).slice(0,160);return true;},name);
  }
  let oversized=null;
  const oversizedPath=resolve(fixture,'negativos/limite-tamanho.glb');
  try{
    oversized=(await stat(oversizedPath)).size;
  }catch(e){if(e.code!=='ENOENT')throw e;}
  if(oversized!==null){
    const big=await open('negativos/limite-tamanho.glb');
    assert.throws(()=>inspectGodotGlb(big),e=>{rejected['limite-tamanho']=String(e.message).slice(0,160);return true;});
  }
  const marker=await open('negativos/extras-marcador-nao-executavel.glb');
  let extras;
  try{
    const safe=inspectGodotGlb(marker);
    same(safe.nodes.length,5);
    assert.ok(!JSON.stringify(safe).includes('MARCADOR_TEXTUAL_NAO_EXECUTAVEL'),'payload não deve aparecer no modelo');
    extras='ignorado';
  }catch(e){
    if(e instanceof assert.AssertionError)throw e;
    extras='rejeitado: '+String(e.message).slice(0,160);
  }
  same(net,0);
  console.log(JSON.stringify({sha256:probeHash,nodes:m.nodes.length,meshes:m.meshes.length,triangles,
      materials:m.materials.length,animation:a.name,durationSeconds:ch.times.at(-1),poseSamples,
      rejected,extras,oversizedBytes:oversized,networkCalls:net,
      scope:'synthetic procedural fixture, native Godot 4.8 export, no PLAYER rendering claim'},null,2));
}finally{globalThis.fetch=oldFetch;}
