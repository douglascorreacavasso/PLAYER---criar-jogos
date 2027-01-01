'use strict';
// C20: opt-in scene appearance, no game-logic, no changes to the cosmetic held object.
const PlayerN10C20=(()=>{
 const WIDTH=.24,DEPTH=.008,STEPS=64;
 function metricBevel(base){
  const geometry=base.clone(),uv=geometry.getAttribute('uv'),face=geometry.getAttribute('n10FaceNormal');
  if(!uv||!face||uv.count!==face.count)throw Error('C20 bevel contract invalid');
  // MarkedBevel writes (Y,Z) on X faces; metric shader consumes (Z,Y).
  // Keep position, normal, indices, and every other face unchanged.
  for(let i=0;i<uv.count;i++)if(Math.abs(face.getX(i))>.5){const u=uv.getX(i);uv.setXY(i,uv.getY(i),u);}
  uv.needsUpdate=true;return geometry;
 }
 function contactRects(bounds,width=WIDTH){
  if(!Number.isFinite(width)||width<=0||width>.5)throw Error('C20 invalid contact width');
  const strips=[];
  for(const b of bounds){
   if(!Array.isArray(b)||b.length!==6||!b.every(Number.isFinite))throw Error('C20 invalid architecture bounds');
   const [x0,y0,z0,x1,y1,z1]=b;
   if(x1<=x0||z1<=z0||y1<=y0)throw Error('C20 invalid architecture dimensions');
   const x=(x0+x1)/2,z=(z0+z1)/2,h=width/2;
   strips.push([x,y0+DEPTH,z1+h,x1-x0,width,0],
    [x,y0+DEPTH,z0-h,x1-x0,width,Math.PI],
    [x1+h,y0+DEPTH,z,z1-z0,width,Math.PI/2],
    [x0-h,y0+DEPTH,z,z1-z0,width,-Math.PI/2]);
  }
  return strips;
 }
 function contactFloor(T,bounds,own){
  const rects=contactRects(bounds),pixels=new Uint8Array(STEPS*4);
  for(let i=0;i<STEPS;i++){const g=Math.round(255*(i/(STEPS-1))**2);pixels.set([g,g,g,255],4*i);}
  const texture=own(new T.DataTexture(pixels,1,STEPS,T.RGBAFormat));texture.minFilter=texture.magFilter=T.LinearFilter;texture.generateMipmaps=false;texture.needsUpdate=true;
  const material=own(new T.MeshBasicMaterial({color:0x151a20,transparent:true,alphaMap:texture,opacity:.54,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}));
  const geometry=own(new T.PlaneGeometry(1,1)),mesh=own(new T.InstancedMesh(geometry,material,rects.length)),o=new T.Object3D();
  rects.forEach(([x,y,z,len,w,angle],i)=>{o.position.set(x,y,z);o.rotation.set(-Math.PI/2,0,angle,'XYZ');o.scale.set(len,w,1);o.updateMatrix();mesh.setMatrixAt(i,o.matrix);});
  mesh.instanceMatrix.needsUpdate=true;mesh.renderOrder=1;mesh.castShadow=false;mesh.receiveShadow=false;mesh.visible=false;mesh.name='C20 decorative floor contact';return mesh;
 }
 const MATERIALS=Object.freeze({'orange-band':{normal:.36,ao:.48},'orange-ladder':{normal:.32,ao:.42},'orange-ring':{normal:.32,ao:.42},'orange-crate':{normal:.36,ao:.42},'roof-beam':{normal:.36,ao:.58},'roof-brace':{normal:.30,ao:.55},'roof-sheet':{normal:.36,ao:.48},'ladder-rail':{normal:.26,ao:.38},'fastener':{normal:.13,ao:.45}});
 function roleMaterial(T,base,scan,role,shape){
  const r=MATERIALS[role];if(!r||!Object.hasOwn(MATERIALS,role))throw Error('C20 unknown scene material');
  const m=PlayerN10C19.roleMaterial(T,base,scan,role,shape);
  m.normalScale.set(r.normal,r.normal);m.aoMapIntensity=r.ao;
  m.userData.c20Role=role;m.userData.c20Compiled=false;
  const before=m.onBeforeCompile,key=m.customProgramCacheKey();
  m.onBeforeCompile=function(shader,renderer){before.call(this,shader,renderer);m.userData.c20Compiled=true;};
  m.customProgramCacheKey=()=>key+'-C20-scene';return m;
 }
 return {WIDTH,DEPTH,MATERIALS,metricBevel,contactRects,contactFloor,roleMaterial};
})();
if(typeof module==='object')module.exports=PlayerN10C20;
