// Bounded glTF 2.0 binary preview subset. No URI resolution or script execution.
export const MAX_GODOT_GLB_BYTES=16*1024*1024;
const ok=(p,msg)=>{if(!p)throw Error(msg);};
const has=(o,k)=>Object.hasOwn(o,k);
const val=(o,k,d)=>has(o,k)?o[k]:d;
const int=(n,a,b)=>Number.isInteger(n)&&n>=a&&n<=b;
const arr=(x,n=4096)=>{ok(Array.isArray(x)&&x.length<=n,'Lista inválida ou acima do limite');return x;};
const obj=x=>{ok(x&&typeof x==='object'&&!Array.isArray(x),'Objeto GLB inválido');return x;};
const table=(x,k,n)=>arr(val(x,k,[]),n);
const ref=(x,i)=>{ok(int(i,0,x.length-1),'Referência GLB inválida');return x[i];};
const name=(n,d)=>typeof n==='string'?n.slice(0,128):d;
function vec(x,n){ok(arr(x,n).length===n && x.every(v=>Number.isFinite(v)&&Math.abs(v)<=1e12),'Vetor inválido');return x.slice();}
function quat(x){const h=Math.hypot(...x);ok(Math.abs(h-1)<.002,'Quaternion inválido');return x.map(v=>v/h);}
function trs(t,[x,y,z,w],[a,b,c]){
 return [(1-2*(y*y+z*z))*a,2*(x*y+w*z)*a,2*(x*z-w*y)*a,0,
   2*(x*y-w*z)*b,(1-2*(x*x+z*z))*b,2*(y*z+w*x)*b,0,
   2*(x*z+w*y)*c,2*(y*z-w*x)*c,(1-2*(x*x+y*y))*c,0,...t,1];
}
function multiply(a,b){
 return Array.from({length:16},(_,i)=>{const r=i%4,c=i-r;
  const v=a[r]*b[c]+a[r+4]*b[c+1]+a[r+8]*b[c+2]+a[r+12]*b[c+3];
  ok(Number.isFinite(v)&&Math.abs(v)<=1e15,'Transformação mundial acima do limite');return v;});
}
function world(nodes,order,local){
 const all=[];
 for(const id of order){const p=nodes[id].parentId;all[id]=p===null?local[id].slice():multiply(all[p],local[id]);}
 return all;
}
export function inspectGodotGlb(input){
 const b=input instanceof ArrayBuffer?new Uint8Array(input):input;
 ok(b instanceof Uint8Array&&b.length>=24&&b.length<=MAX_GODOT_GLB_BYTES,'Tamanho GLB inválido');
 const dv=new DataView(b.buffer,b.byteOffset,b.byteLength), u=i=>dv.getUint32(i,true), end=20+u(12);
 ok(u(0)===0x46546c67&&u(4)===2&&u(8)===b.length,'Cabeçalho GLB inválido');
 ok(u(16)===0x4e4f534a&&end%4===0&&end<=b.length&&u(12)<=2*1024*1024,'Bloco JSON GLB inválido');
 const g=obj(JSON.parse(new TextDecoder('utf8',{fatal:true}).decode(b.subarray(20,end))));
 const asset=obj(g.asset), warnings=[];
 const allowed=k=>k==='GODOT_single_root';
 function meta(o,root=false){
  obj(o);
  if(has(o,'extras')&&!warnings.length)warnings.push('Metadados extras foram ignorados.');
  if(has(o,'extensions'))ok(root&&Object.entries(obj(o.extensions)).every(([k,v])=>allowed(k)&&!Object.keys(obj(v)).length),'Extensão não suportada');
  return o;
 }
 meta(g,true);meta(asset);
 ok(asset.version==='2.0'&&val(asset,'minVersion','2.0')==='2.0','Versão glTF não suportada');
 for(const k of ['extensionsUsed','extensionsRequired'])ok(table(g,k,32).every(allowed),'Extensão não suportada');
 for(const k of ['images','textures','samplers','skins','cameras'])ok(!table(g,k).length,'Recurso GLB não suportado: '+k);
 const bufs=table(g,'buffers',1);
 let bytes=0;
 if(end!==b.length){
  ok(end+8<=b.length&&u(end+4)===0x004e4942&&u(end)%4===0&&end+8+u(end)===b.length,'Bloco BIN inválido');
  const q=meta(ref(bufs,0));bytes=q.byteLength;
  ok(!has(q,'uri')&&int(bytes,1,u(end))&&u(end)-bytes<=3,'Buffer externo ou inválido');
 }else ok(!bufs.length,'Buffer externo ou ausente');
 const views=table(g,'bufferViews').map(v=>{
  meta(v);const off=val(v,'byteOffset',0);
  ok(v.buffer===0&&int(off,0,bytes)&&int(v.byteLength,1,bytes-off),'Vista de buffer inválida');
  ok(!has(v,'byteStride')||(int(v.byteStride,4,252)&&v.byteStride%4===0),'Stride inválido');return {off,len:v.byteLength,stride:v.byteStride};
 });
 const access=table(g,'accessors'), cached=new Map();let total=0;
 function read(i,type,components,index=false){
  const a=meta(ref(access,i)),v=ref(views,a.bufferView);
  ok(a.type===type&&components.includes(a.componentType)&&!has(a,'sparse')&&val(a,'normalized',false)===false,'Acessor não suportado');
  const n={SCALAR:1,VEC2:2,VEC3:3,VEC4:4}[type],sz={5121:1,5123:2,5125:4,5126:4}[a.componentType];
  const off=val(a,'byteOffset',0),stride=v.stride??sz*n;
  ok(int(off,0,v.len)&&off%sz===0&&(v.off+off)%sz===0&&stride>=n*sz&&stride%sz===0&&
     (!index||v.stride===undefined)&&int(a.count,1,600000)&&off+(a.count-1)*stride+n*sz<=v.len,'Acessor fora dos limites');
  if(cached.has(i))return cached.get(i);
  total+=a.count*n;ok(total<=1500000,'Limite de valores GLB');
  const method={5121:'getUint8',5123:'getUint16',5125:'getUint32',5126:'getFloat32'}[a.componentType];
  const out=Array.from({length:a.count*n},(_,j)=>{
   const x=dv[method](end+8+v.off+off+Math.floor(j/n)*stride+j%n*sz,true);
   ok(Number.isFinite(x)&&Math.abs(x)<=1e12,'Valor binário inválido');return x;
  });cached.set(i,out);return out;
 }
 function ratio(v){ok(Number.isFinite(v)&&v>=0&&v<=1,'Fator PBR inválido');return v;}
 const materials=table(g,'materials',256).map((m,id)=>{
  meta(m);
  ok(val(m,'alphaMode','OPAQUE')==='OPAQUE'&&!['normalTexture','occlusionTexture','emissiveTexture','emissiveFactor','alphaCutoff'].some(k=>has(m,k)),'Material não suportado');
  const p=meta(val(m,'pbrMetallicRoughness',{}));
  ok(!has(p,'baseColorTexture')&&!has(p,'metallicRoughnessTexture'),'Textura não suportada');
  const baseColor=vec(val(p,'baseColorFactor',[1,1,1,1]),4).map(ratio);
  ok(baseColor[3]===1,'Transparência não suportada');
  return {id,name:name(m.name,'Material '+id),baseColor,metallic:ratio(val(p,'metallicFactor',1)),
   roughness:ratio(val(p,'roughnessFactor',1)),doubleSided:val(m,'doubleSided',false)===true};
 });
 let geometryWork=0;
 const meshes=table(g,'meshes',256).map((m,id)=>{
  meta(m);ok(!has(m,'weights'),'Morph não suportado');
  const ps=arr(m.primitives,32);ok(ps.length,'Malha sem triângulos');
  return {id,name:name(m.name,'Malha '+id),primitives:ps.map(p=>{
   meta(p);ok(val(p,'mode',4)===4&&!has(p,'targets'),'Só triângulos sem morph são suportados');
   const at=obj(p.attributes);
   ok(Object.keys(at).every(k=>['POSITION','NORMAL','TANGENT','TEXCOORD_0'].includes(k)),'Atributo não suportado');
   const positions=read(at.POSITION,'VEC3',[5126]),vc=positions.length/3;
   const indices=has(p,'indices')?read(p.indices,'SCALAR',[5121,5123,5125],true):null;
   geometryWork+=indices?.length??vc;
   ok(geometryWork<=600000,'Limite de triângulos declarados');
   ok(indices?indices.length%3===0&&indices.every(i=>i<vc):vc%3===0,'Índices de triângulos inválidos');
   const attr=(k,t,s)=>{if(!has(at,k))return null;const x=read(at[k],t,[5126]);ok(x.length===vc*s,'Atributo incompatível');return x;};
   if(has(p,'material'))ref(materials,p.material);
   return {material:val(p,'material',null),positions,indices,normals:attr('NORMAL','VEC3',3),
    tangents:attr('TANGENT','VEC4',4),uv:attr('TEXCOORD_0','VEC2',2)};
  })};
 });
 const nodes=table(g,'nodes',1024).map((n,id)=>{
  meta(n);ok(!['skin','camera','weights'].some(k=>has(n,k)),'Tipo de nó não suportado');
  const translation=vec(val(n,'translation',[0,0,0]),3),rotation=quat(vec(val(n,'rotation',[0,0,0,1]),4)),scale=vec(val(n,'scale',[1,1,1]),3);
  const explicit=has(n,'matrix');ok(!explicit||!['translation','rotation','scale'].some(k=>has(n,k)),'Matriz e TRS conflitantes');
  const matrix=explicit?vec(n.matrix,16):trs(translation,rotation,scale);
  ok(matrix[3]===0&&matrix[7]===0&&matrix[11]===0&&matrix[15]===1,'Matriz não afim');
  if(has(n,'mesh'))ref(meshes,n.mesh);
  return {id,name:name(n.name,'Nó '+id),parentId:null,children:table(n,'children',1024).slice(),
   mesh:val(n,'mesh',null),translation,rotation,scale,matrix,explicit};
 });
 let triangles=0;
 for(const n of nodes){
  for(const id of n.children){const c=ref(nodes,id);ok(c.parentId===null,'Nó com múltiplos pais');c.parentId=n.id;}
  if(n.mesh!==null)for(const p of meshes[n.mesh].primitives){
   triangles+=(p.indices?.length??p.positions.length/3)/3;
   ok(triangles<=200000,'Limite de triângulos instanciados');
  }
 }
 const roots=table(meta(ref(arr(g.scenes,1),val(g,'scene',0))),'nodes',1024).slice();
 const order=[],seen=new Set();
 function visit(id,depth){
  ok(!seen.has(id)&&depth<=96,'Árvore duplicada, cíclica ou profunda demais');
  seen.add(id);order.push(id);for(const c of ref(nodes,id).children)visit(c,depth+1);
 }
 for(const id of roots){ok(ref(nodes,id).parentId===null,'Raiz com pai ou ciclo');visit(id,0);}
 ok(order.length&&order.length===nodes.length,'Árvore vazia ou com nós inacessíveis');
 const matrices=world(nodes,order,nodes.map(n=>n.matrix));
 nodes.forEach(n=>{n.worldMatrix=matrices[n.id];});
 let samples=0;
 const animations=table(g,'animations',32).map((a,id)=>{
  meta(a);let duration=0;const samplers=arr(a.samplers,128), used=new Set();
  const channels=arr(a.channels,128).map(c=>{
   meta(c);const tg=meta(c.target),nodeId=tg.node,path=tg.path,key=nodeId+':'+path;
   ok(!ref(nodes,nodeId).explicit&&['translation','rotation','scale'].includes(path)&&!used.has(key),'Canal não suportado ou duplicado');
   used.add(key);
   const s=meta(ref(samplers,c.sampler)),interpolation=val(s,'interpolation','LINEAR');
   ok(['LINEAR','STEP'].includes(interpolation),'Interpolação não suportada');
   const times=read(s.input,'SCALAR',[5126]),q=path==='rotation';
   ok(times.length<=10000&&times.every((t,i)=>t>=0&&(!i||t>times[i-1])),'Tempos de animação inválidos');
   const raw=read(s.output,q?'VEC4':'VEC3',[5126]),n=q?4:3;
   samples+=raw.length;ok(raw.length===times.length*n&&samples<=500000,'Amostras de animação inválidas ou acima do limite');
   const values=q?Array.from({length:times.length},(_,i)=>quat(raw.slice(i*4,i*4+4))).flat():raw;
   duration=Math.max(duration,times.at(-1));return {nodeId,path,interpolation,times,values};
  });
  ok(channels.length,'Animação vazia');
  return {id,name:name(a.name,'Animação '+id),channels,duration};
 });
 return {schema:'player.godot-glb.preview.v1',source:{format:'GLB 2.0',generator:name(asset.generator,'Não informado')},
  nodes,meshes,materials,animations,roots,order,warnings,triangles};
}
function blend(a,b,t,q){
 if(!q)return a.map((v,i)=>v+t*(b[i]-v));
 let cos=a.reduce((s,v,i)=>s+v*b[i],0);
 if(cos<0){b=b.map(v=>-v);cos=-cos;}
 if(cos>.9995){const v=a.map((x,i)=>x+t*(b[i]-x)),h=Math.hypot(...v);return v.map(x=>x/h);}
 const ang=Math.acos(Math.min(1,cos));
 return a.map((v,i)=>(Math.sin((1-t)*ang)*v+Math.sin(t*ang)*b[i])/Math.sin(ang));
}
export function sampleGodotPose(scene,index,seconds){
 ok(Number.isFinite(seconds),'Tempo inválido');
 const nodes=scene.nodes.map(n=>({...n}));
 for(const c of ref(scene.animations,index).channels){
  const {times,values,path}=c, n=path==='rotation'?4:3;
  const t=Math.min(times.at(-1),Math.max(times[0],seconds));let lo=0,hi=times.length;
  while(hi-lo>1){const mid=(lo+hi)>>1;if(times[mid]<=t)lo=mid;else hi=mid;}
  const a=values.slice(lo*n,(lo+1)*n);
  nodes[c.nodeId][path]=hi===times.length||c.interpolation==='STEP'?a:
   blend(a,values.slice(hi*n,(hi+1)*n),(t-times[lo])/(times[hi]-times[lo]),n===4);
 }
 return world(nodes,scene.order,nodes.map(n=>n.explicit?n.matrix:trs(n.translation,n.rotation,n.scale)));
}
