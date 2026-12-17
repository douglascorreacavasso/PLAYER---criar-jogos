'use strict';
const assert=require('node:assert/strict'),P=require('../web/engines/mesh_gpu.js'),M=require('../web/malhas_core.js'),F=require('../web/materiais_faces.js'),T=require('../web/texturas_core.js'),E=require('../web/engines/game_export.js');
let mesh=M.primitive('sphere');for(let i=0;i<3;i++)mesh=M.subdivide(mesh,true);
let s=F.assign(F.state(mesh.f.length),mesh.f.map((_,i)=>i).filter(i=>i%2===0),T.preset('wood',8),T.normalize);
const data=P.geometry(M,F,mesh,s,true);assert.equal(data.groups.length,2);assert.equal(data.groups.reduce((n,g)=>n+g.count/3,0),512);
for(const g of data.groups){assert.equal(g.data.length,g.count*12);assert.ok(g.data.every(Number.isFinite));for(let i=0;i<g.data.length;i+=12){assert.ok(Math.abs(Math.hypot(...g.data.slice(i+3,i+6))-1)<1e-6);assert.ok(Math.abs(Math.hypot(...g.data.slice(i+6,i+9))-1)<1e-6);assert.ok(Math.abs(g.data[i+9])===1);}}
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-6);
for(const yaw of [-180,-28,0,28,90,179])for(const pitch of [-89,0,18,89]){
 const c=P.camera(800,490,2,yaw,pitch),a=yaw*Math.PI/180,b=pitch*Math.PI/180,p=[.4,.2,-.3],k=.36*490/2,X=p[0]*Math.cos(a)+p[2]*Math.sin(a),Z=-p[0]*Math.sin(a)+p[2]*Math.cos(a),Y=p[1]*Math.cos(b)-Z*Math.sin(b);
 near(c.matrix[0]*p[0]+c.matrix[4]*p[1]+c.matrix[8]*p[2],2*k*X/800);near(c.matrix[1]*p[0]+c.matrix[5]*p[1]+c.matrix[9]*p[2],2*k*Y/490);
}
const p=T.preset('metal',7),maps=P.materialPixels(T,p,64),rough=T.render(p,64,'roughness'),metal=T.render(p,64,'metallic'),ao=T.render(p,64,'ao');
assert.deepEqual(maps.albedo,T.render(p,64,'albedo'));assert.deepEqual(maps.normal,T.render(p,64,'normal'));
for(let i=0;i<maps.fields.length;i+=4){assert.equal(maps.fields[i],rough[i]);assert.equal(maps.fields[i+1],metal[i]);assert.equal(maps.fields[i+2],ao[i]);assert.equal(maps.fields[i+3],0);}
const fallback=P.materialPixels(T,T.preset('stone',1),64);assert.equal(fallback.level,1);assert.equal(fallback.fields[0],190);
assert.throws(()=>P.create({getContext:()=>null}));
assert.ok(E.required({genero:'3d',mundo3d:{objetos:[{material:p}]}}).includes('engines/scene_light.js'));
assert.ok(E.required({genero:'3d',mundo3d:{objetos:[{faceMaterials:{top:p}}]}}).includes('texturas_core.js'));
assert.ok(!E.required({genero:'3d',mundo3d:{objetos:[{}]}}).includes('engines/scene_light.js'));
console.log('R39: 512 triângulos, 24 câmeras, mapas PBR empacotados, fallback e exportação 3D verificados.');
