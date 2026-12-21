'use strict';
(function(G){
const sub=(a,b)=>a.map((v,i)=>v-b[i]),dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],unit=a=>{const n=Math.hypot(...a);if(!Number.isFinite(n)||n<1e-12)throw Error('Base de superfície inválida');return a.map(x=>x/n);};
function geometry(M,F,mesh,materials,smooth=false){
 if(!M.inspect(mesh).ok||materials.faces.length!==mesh.f.length)throw Error('Malha ou materiais inválidos');
 const normals=smooth?M.normals(mesh):null,groups=new Map();let radius=1;
 for(const p of mesh.v){radius=Math.max(radius,Math.hypot(...p));if(!Number.isFinite(radius)||radius>1e6)throw Error('Malha fora da escala da prévia GPU');}
 for(let i=0;i<mesh.f.length;i++){
  const f=mesh.f[i],p=f.map(j=>mesh.v[j]),uv=F.triangleUV(f,mesh.v);
  if(!uv)throw Error('UV inválido');
  const e1=sub(p[1],p[0]),e2=sub(p[2],p[0]),n=unit(cross(e1,e2)),du=sub(uv[1],uv[0]),dv=sub(uv[2],uv[0]),det=du[0]*dv[1]-du[1]*dv[0];
  if(Math.abs(det)<1e-15)throw Error('UV degenerado');
  const t=unit(e1.map((x,k)=>(x*dv[1]-e2[k]*du[1])/det)),b=unit(e1.map((x,k)=>(e2[k]*du[0]-x*dv[0])/det)),sign=dot(cross(n,t),b)<0?-1:1;
  const id=materials.faces[i];if(!Number.isInteger(id)||id< -1||id>=materials.recipes.length)throw Error('Índice de material inválido');
  if(!groups.has(id))groups.set(id,[]);
  const g=groups.get(id);
  for(let j=0;j<3;j++){const nn=normals&&Math.hypot(...normals[f[j]])>.9?normals[f[j]]:n;g.push(...p[j],...nn,...t,sign,...uv[j]);}
 }
 return {radius,groups:[...groups].map(([id,values])=>({id,data:Float32Array.from(values),count:values.length/12}))};
}
function camera(width,height,radius,yaw,pitch){
 if(![width,height,radius,yaw,pitch].every(Number.isFinite)||width<=0||height<=0||radius<=0)throw Error('Câmera inválida');
 const a=yaw*Math.PI/180,b=pitch*Math.PI/180,c=Math.cos(a),s=Math.sin(a),d=Math.cos(b),e=Math.sin(b),k=.36*Math.min(width,height)/radius;
 const right=[c,0,s],up=[s*e,d,-c*e],view=[-s*d,e,c*d];
 const x=right.map(v=>v*2*k/width),y=up.map(v=>v*2*k/height),z=view.map(v=>-v*.95/radius);
 return {view,matrix:Float32Array.from([x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,0,0,0,1])};
}
const VS=`#version 300 es
precision highp float;
layout(location=0) in vec3 aPosition;
layout(location=1) in vec3 aNormal;
layout(location=2) in vec4 aTangent;
layout(location=3) in vec2 aUV;
uniform mat4 uCamera;
out vec3 vNormal;
out vec4 vTangent;
out vec2 vUV;
out vec3 vPosition;
void main(){vPosition=aPosition;gl_Position=uCamera*vec4(aPosition,1.0);vNormal=aNormal;vTangent=aTangent;vUV=aUV;}`;
const FS=`#version 300 es
precision highp float;
in vec3 vNormal;
in vec4 vTangent;
in vec2 vUV;
in vec3 vPosition;
uniform mat4 uLight;
uniform sampler2D uShadow;
uniform samplerCube uEnvironment;
uniform float uEnvMax;
uniform float uEnvStrength;
uniform samplerCube uIrradiance;
uniform sampler2D uBrdfLUT;
uniform bool uSplitSum;
uniform float uShadowSize;
uniform sampler2D uNearShadow;
uniform mat4 uNearLight;
uniform float uNearSize;
uniform float uCascadeBlend;
uniform sampler2D uAlbedo;
uniform sampler2D uNormal;
uniform sampler2D uFields;
uniform sampler2D uTransmission;
uniform float uIor;
uniform bool uTransparent;
uniform vec3 uView;
uniform int uLevel;
out vec4 frag;
const float PI=3.14159265359;
float pcf(sampler2D tex,mat4 matrix,float size,vec3 N,vec3 L){
 if(size<1.0)return -1.0;
 vec3 q=(matrix*vec4(vPosition,1.0)).xyz*.5+.5;

 // Project each PCF tap back onto the receiver plane at its actual texel centre.
 vec3 dx=dFdx(q),dy=dFdy(q);
 if(any(lessThan(q,vec3(0.0)))||any(greaterThan(q,vec3(1.0))))return -1.0;
 float det=dx.x*dy.y-dx.y*dy.x;
 vec2 slope=vec2(0.0);
 if(abs(det)>1e-12)slope=clamp(vec2(dx.z*dy.y-dy.z*dx.y,dy.z*dx.x-dx.z*dy.x)/det,vec2(-8.0),vec2(8.0));
 float bias=0.035/size+0.000002,sum=0.0;
 vec2 center=floor(q.xy*size)+0.5;
 for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){
  vec2 uv=clamp(center+vec2(float(x),float(y)),vec2(0.5),vec2(size-0.5))/size;
  float d=texture(tex,uv).r;
  sum+=q.z+dot(slope,uv-q.xy)-bias<=d?1.0:0.0;
 }
 return sum/9.0;
}
float shadow(vec3 N,vec3 L){
 float farS=pcf(uShadow,uLight,uShadowSize,N,L);if(farS<0.0)farS=1.0;
 float depth=dot(vPosition,uView);
 float nearS=pcf(uNearShadow,uNearLight,uNearSize,N,L);
 if(uNearSize<1.0||depth<-uCascadeBlend)return farS;
 return nearS<0.0?farS:mix(farS,nearS,smoothstep(-uCascadeBlend,uCascadeBlend,depth));
}
void main(){
 vec3 base=pow(texture(uAlbedo,vUV).rgb,vec3(2.2));
 if(uLevel==1){frag=vec4(texture(uAlbedo,vUV).rgb,1.0);return;}
 vec3 N=normalize(vNormal);
 vec3 T=normalize(vTangent.xyz-N*dot(N,vTangent.xyz));
 vec3 B=cross(N,T)*vTangent.w;
 if(!gl_FrontFacing){N=-N;B=-B;}
 if(uLevel>=4){vec3 nm=texture(uNormal,vUV).rgb*2.0-1.0;N=normalize(mat3(T,B,N)*nm);}
 vec4 fields=texture(uFields,vUV);
 float rough=clamp(fields.r,.045,1.0),metal=fields.g,ao=fields.b;
 vec3 V=normalize(uView),L=normalize(vec3(.4,.85,.6)),H=normalize(V+L);
 float nv=max(dot(N,V),.001),nl=max(dot(N,L),0.0),nh=max(dot(N,H),0.0),vh=max(dot(V,H),0.0);
 float dielectric=pow((uIor-1.0)/(uIor+1.0),2.0);
 vec3 F0=mix(vec3(dielectric),base,metal),F=F0+(1.0-F0)*pow(1.0-vh,5.0);
 float a2=pow(rough,4.0),den=nh*nh*(a2-1.0)+1.0,D=a2/max(PI*den*den,.00001),k=pow(rough+1.0,2.0)/8.0;
 float vis=(nv/(nv*(1.0-k)+k))*(nl/(nl*(1.0-k)+k));
 vec3 diffuse=(1.0-F)*(1.0-metal)*base/PI,spec=D*vis*F/max(4.0*nv*nl,.001);
 vec3 color=(diffuse+spec)*nl*2.5*shadow(normalize(vNormal),L)+base*.22*ao*(1.0-metal*.65)+F0*.16*ao+fields.a*vec3(1.4,.4,.04);
 if(uEnvStrength>0.0){
  vec4 reflection=textureLod(uEnvironment,reflect(-V,N),rough*uEnvMax);
  vec3 fEnv=F0+(max(vec3(1.0-rough),F0)-F0)*pow(1.0-nv,5.0);
  if(uSplitSum){
   vec4 irradiance=texture(uIrradiance,N);
   vec2 brdf=texture(uBrdfLUT,vec2(nv,rough)).rg;
   vec3 kd=(1.0-fEnv)*(1.0-metal);
   color+=(irradiance.rgb*irradiance.a*32.0*base*kd + reflection.rgb*reflection.a*32.0*(F0*brdf.x+brdf.y))*ao*uEnvStrength;
  }else{
   vec4 irradiance=textureLod(uEnvironment,N,uEnvMax);
   color+=(irradiance.rgb*irradiance.a*32.0*base*(1.0-metal)*(1.0-fEnv)+reflection.rgb*reflection.a*32.0*fEnv)*ao*uEnvStrength;
  }
 }
 float transmission=uTransparent?texture(uTransmission,vUV).r*(1.0-metal):0.0;
 float fresnel=dielectric+(1.0-dielectric)*pow(1.0-nv,5.0);
 float opacity=clamp(1.0-transmission*(1.0-fresnel),.04,1.0);
 color=color/(color+vec3(1.0));frag=vec4(pow(max(color,vec3(0.0)),vec3(1.0/2.2)),opacity);
}`;
function materialPixels(T,recipe,n){
 const p=recipe?T.normalize(recipe):null,available=p?T.mapsFor(p):[],len=n*n*4;
 const solid=(rgba)=>{const a=new Uint8Array(len);for(let i=0;i<len;i+=4)a.set(rgba,i);return a;};
 const get=(id,fallback)=>available.includes(id)?T.render(p,n,id):solid(fallback);
 const albedo=get('albedo',[100,145,180,255]),normal=get('normal',[128,128,255,255]),fields=new Uint8Array(len),
 rough=get('roughness',[190,190,190,255]),metal=get('metallic',[0,0,0,255]),ao=get('ao',[255,255,255,255]),emission=get('emission',[0,0,0,255]);
 for(let i=0;i<len;i+=4){fields[i]=rough[i];fields[i+1]=metal[i];fields[i+2]=ao[i];fields[i+3]=emission[i];}
 const transmission=get('transmission',[0,0,0,255]),transparent=available.includes('transmission')&&transmission.some((v,i)=>i%4===0&&v>0),ior=p?.voxel?.id==='water'?1.333:p?.voxel?.id==='ice'?1.31:1.5;
 return {albedo,normal,fields,transmission,transparent,ior,level:p?p.level:5};
}
// R42: far cascade contains the scene; near cascade fits the front camera-depth slab.
function shadowMatrix(radius,light=[.4,.85,.6]){
 const v=unit(light),u=unit(cross([0,1,0],v)),w=cross(v,u),k=.96/Math.max(radius,1);
 const a=u.map(x=>x*k),b=w.map(x=>x*k),c=v.map(x=>-x*k);
 return Float32Array.from([a[0],b[0],c[0],0,a[1],b[1],c[1],0,a[2],b[2],c[2],0,0,0,0,1]);
}
function nearShadowMatrix(groups,view,radius,resolution,light=[.4,.85,.6]){
 const l=unit(light),u=unit(cross([0,1,0],l)),v=cross(l,u),blend=Math.max(.02,radius*.06),lo=[Infinity,Infinity],hi=[-Infinity,-Infinity];
 const include=p=>{for(let k=0;k<2;k++){const q=dot(p,k? v:u);lo[k]=Math.min(lo[k],q);hi[k]=Math.max(hi[k],q);}};
 // Clip receiver triangles against the near depth slab, retaining the overlap band.
 for(const g of groups)for(let j=0;j<g.count;j+=3){
  const points=[0,1,2].map(k=>Array.from(g.data.subarray((j+k)*12,(j+k)*12+3))),depth=points.map(p=>dot(p,view)+blend);
  for(let k=0;k<3;k++){const n=(k+1)%3;if(depth[k]>=0)include(points[k]);if((depth[k]>=0)!==(depth[n]>=0)){const t=depth[k]/(depth[k]-depth[n]);include(points[k].map((x,i)=>x+(points[n][i]-x)*t));}}
 }
 if(!lo.every(Number.isFinite))return null;
 const half=lo.map((x,i)=>Math.max(radius*.025,(hi[i]-x)*.5)*1.06+radius*.002),center=lo.map((x,i)=>(x+hi[i])*.5);
 for(let k=0;k<2;k++){const texel=2*half[k]/resolution;center[k]=Math.round(center[k]/texel)*texel;}
 const a=u.map(x=>x/half[0]),b=v.map(x=>x/half[1]),c=l.map(x=>-x*.96/radius);
 return {blend,matrix:Float32Array.from([a[0],b[0],c[0],0,a[1],b[1],c[1],0,a[2],b[2],c[2],0,-center[0]/half[0],-center[1]/half[1],0,1])};
}
function qualityLimits(maxTexture,units){return {shadowSize:maxTexture>=2048&&units>=6?1024:maxTexture>=512&&units>=6?512:0,advanced:units>=6};}
const SHADOW_VS=`#version 300 es
layout(location=0) in vec3 aPosition;
uniform mat4 uLight;
void main(){gl_Position=uLight*vec4(aPosition,1.0);}`;
const SHADOW_FS=`#version 300 es
precision highp float;
void main(){}`;
// Static local radiance probe: trace actual mesh triangles at 512 directions, then convolve the result.
function captureProbe(F,T,mesh,materials,position,H,hdr){
 if(!Array.isArray(position)||position.length!==3||!position.every(v=>Number.isFinite(v)&&Math.abs(v)<=1e6))throw Error('Posição da sonda inválida');
 if(mesh.f.length>4096)throw Error('Sonda local limitada a 4096 triângulos; use HDRI');
 const triangles=mesh.f.map((f,i)=>{const p=f.map(j=>mesh.v[j]),a=p[0],e1=sub(p[1],a),e2=sub(p[2],a);return {a,e1,e2,n:unit(cross(e1,e2)),uv:F.triangleUV(f,mesh.v),recipe:materials.recipes[materials.faces[i]]};});
 const lin=v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4,light=unit([.4,.85,.6]),data=[];let hits=0;
 const background=d=>hdr&&H?.valid(hdr)?H.sample(hdr,d):[.13+.52*Math.max(0,d[1]),.15+.62*Math.max(0,d[1]),.20+.8*Math.max(0,d[1])];
 for(let y=0;y<16;y++)for(let x=0;x<32;x++){
  const theta=Math.PI*(y+.5)/16,phi=2*Math.PI*(x+.5)/32,d=[Math.cos(phi)*Math.sin(theta),Math.cos(theta),Math.sin(phi)*Math.sin(theta)];
  let best=Infinity,hit=null;
  for(const t of triangles){const h=cross(d,t.e2),det=dot(t.e1,h);if(Math.abs(det)<1e-10)continue;const inv=1/det,p=sub(position,t.a),b=dot(p,h)*inv;if(b<0||b>1)continue;const q=cross(p,t.e1),c=dot(d,q)*inv;if(c<0||b+c>1)continue;const distance=dot(t.e2,q)*inv;if(distance>1e-4&&distance<best){best=distance;hit={t,b,c};}}
  let color=background(d);
  if(hit){hits++;const {t,b,c}=hit,uv=t.uv?[0,1].map(k=>(1-b-c)*t.uv[0][k]+b*t.uv[1][k]+c*t.uv[2][k]):[0,0],sample=t.recipe?T.sample(t.recipe,...uv):{color:[.4,.55,.68],metal:0,emission:0},normal=dot(t.n,d)>0?t.n.map(v=>-v):t.n;
   const energy=.22+.8*Math.max(0,dot(normal,light));color=sample.color.map((v,k)=>lin(v)*energy*(1-.6*sample.metal)+(sample.emission||0)*[1.4,.4,.04][k]);}
  data.push(...color.map(v=>Math.round(Math.max(0,Math.min(32,v))*128)));
 }
 return {version:1,data,sourceSize:[32,16],hits,scope:'static mesh triangle probe; approximate direct radiance, no recursive bounces'};
}
function environmentLevels(H,hdr,size=16){
 if(![8,16,32].includes(size))throw Error('Resolução da sonda inválida');
 const source=hdr&&H?.valid(hdr)?(H.makeSampler?H.makeSampler(hdr):d=>H.sample(hdr,d)):d=>{const t=Math.max(0,d[1]);return [.13+.52*t,.15+.62*t,.20+.8*t];};
 const direction=(face,u,v)=>unit([[1,-v,-u],[-1,-v,u],[u,1,v],[u,-1,-v],[u,-v,1],[-u,-v,-1]][face]);
 const samples=32,levels=[];
 for(let n=size,l=0;n>=1;n>>=1,l++){
  const rough=l/Math.log2(size),faces=[];
  for(let face=0;face<6;face++){
   const data=new Uint8Array(n*n*4);
   for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const N=direction(face,2*(x+.5)/n-1,2*(y+.5)/n-1),U=unit(cross(Math.abs(N[1])>.95?[1,0,0]:[0,1,0],N)),V=cross(N,U),sum=[0,0,0];let weight=0;
    for(let i=0;i<(l?samples:1);i++){
     const t=(i+.5)/samples,phi=i*2.399963229728653,cos=l?1-t*rough*rough:1,sin=Math.sqrt(1-cos*cos);
     const d=unit(N.map((v,k)=>v*cos+sin*(U[k]*Math.cos(phi)+V[k]*Math.sin(phi)))),c=source(d);
     for(let k=0;k<3;k++)sum[k]+=c[k]*cos;weight+=cos;
    }
    const rgb=sum.map(v=>Math.max(0,Math.min(32,v/weight))),m=Math.max(1/255,Math.ceil(Math.max(...rgb)/32*255)/255),j=(y*n+x)*4;
    for(let k=0;k<3;k++)data[j+k]=Math.round(rgb[k]/(32*m)*255);data[j+3]=Math.round(m*255);
   }faces.push(data);
  }levels.push({size:n,faces});
 }return levels;
}
// R42.5: split-sum IBL. GGX prefilter, separate cosine irradiance, and integrated Smith-GGX BRDF LUT.
// Low-quality mode retains the original angular-cone prefilter exactly as a fallback.
const radicalInverse=i=>{let v=0,b=.5;for(let k=i;k;k>>>=1,b*=.5)v+=(k&1)*b;return v;};
const cubeDirection=(face,u,v)=>unit([[1,-v,-u],[-1,-v,u],[u,1,v],[u,-1,-v],[u,-v,1],[-u,-v,-1]][face]);
function basis(N){const U=unit(cross(Math.abs(N[1])>.95?[1,0,0]:[0,1,0],N));return [U,cross(N,U)];}
function ggxLocal(i,count,rough){const a=rough*rough,a2=a*a,y=radicalInverse(i),phi=2*Math.PI*(i+.5)/count,c=Math.sqrt((1-y)/(1+(a2-1)*y)),s=Math.sqrt(Math.max(0,1-c*c));return [s*Math.cos(phi),s*Math.sin(phi),c];}
function rgbm(rgb,data,j){const c=rgb.map(v=>Math.max(0,Math.min(32,v))),m=Math.max(1/255,Math.ceil(Math.max(...c)/32*255)/255);for(let k=0;k<3;k++)data[j+k]=Math.round(c[k]/(32*m)*255);data[j+3]=Math.round(m*255);}
function splitSumEnvironment(H,hdr,size=16,count=96){
 if(![8,16,32].includes(size)||!Number.isInteger(count)||count<16||count>256)throw Error('Resolução IBL inválida');
 const source=hdr&&H?.valid(hdr)?(H.makeSampler?H.makeSampler(hdr):d=>H.sample(hdr,d)):d=>{const t=Math.max(0,d[1]);return [.13+.52*t,.15+.62*t,.20+.8*t];};
 const level=(n,rough,diffuse)=>{
  const faces=[],directions=Array.from({length:rough||diffuse?count:1},(_,i)=>{
   if(diffuse){const t=(i+.5)/count,phi=2*Math.PI*radicalInverse(i),s=Math.sqrt(t);return [s*Math.cos(phi),s*Math.sin(phi),Math.sqrt(1-t)];}
   if(!rough)return [0,0,1];const h=ggxLocal(i,count,rough),z=2*h[2]*h[2]-1;return [2*h[2]*h[0],2*h[2]*h[1],z];
  });
  for(let f=0;f<6;f++){
   const data=new Uint8Array(n*n*4);
   for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const N=cubeDirection(f,2*(x+.5)/n-1,2*(y+.5)/n-1),[U,V]=basis(N),sum=[0,0,0];let weight=0;
    for(const d of directions){if(d[2]<=0)continue;const w=diffuse?1:d[2],c=source(N.map((v,k)=>v*d[2]+U[k]*d[0]+V[k]*d[1]));for(let k=0;k<3;k++)sum[k]+=c[k]*w;weight+=w;}
    rgbm(weight?sum.map(v=>v/weight):source(N),data,(y*n+x)*4);
   }faces.push(data);
  }return {size:n,faces};
 };
 const levels=[];for(let n=size,l=0;n>=1;n>>=1,l++)levels.push(level(n,l/Math.log2(size),false));
 // Cosine-weighted samples give irradiance / pi — Lambertian convolution.
 return {levels,irradiance:level(Math.min(8,size),1,true)};
}
function integrateBRDF(nv,rough,count=128){
 nv=Math.max(.0001,Math.min(1,nv));rough=Math.max(.0001,Math.min(1,rough));
 const vx=Math.sqrt(Math.max(0,1-nv*nv)),a2=rough**4;let A=0,B=0;
 // Smith correlated-free masking term, exact GGX G1 for IBL.
 const g1=n=>2*n/(n+Math.sqrt(a2+(1-a2)*n*n));
 for(let i=0;i<count;i++){
  const [hx,hy,nh]=ggxLocal(i,count,rough),vh=Math.max(0,vx*hx+nv*nh),nl=2*vh*nh-nv;
  if(nl<=0||vh<=0||nh<=0)continue;
  const g=g1(nv)*g1(nl)*vh/(nh*nv),fc=(1-vh)**5;A+=(1-fc)*g;B+=fc*g;
 }
 return [Math.max(0,Math.min(1,A/count)),Math.max(0,Math.min(1,B/count))];
}
function brdfLUT(size=64,count=128){
 if(![16,32,64,128].includes(size)||!Number.isInteger(count)||count<16||count>256)throw Error('Resolução LUT inválida');const data=new Uint8Array(size*size*4);
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){const [a,b]=integrateBRDF((x+.5)/size,(y+.5)/size,count),i=(y*size+x)*4;data[i]=Math.round(a*255);data[i+1]=Math.round(b*255);data[i+3]=255;}return {size,data};
}
let cachedBRDF=null;
// Stable far-to-near triangle order for translucent surfaces in orthographic view.
function transparentOrder(groups,view){
 const items=[];for(const g of groups)for(let j=0;j<g.count;j+=3){let z=0;for(let v=0;v<3;v++){const i=(j+v)*12;z+=dot(g.data.subarray(i,i+3),view)/3;}items.push({group:g,first:j,depth:z});}
 return items.sort((a,b)=>a.depth-b.depth);
}
function transparentBatches(groups,view){
 const sorted=transparentOrder(groups,view),indices=new Map(),runs=[];
 for(const item of sorted){
  const g=item.group;if(!indices.has(g))indices.set(g,[]);
  const list=indices.get(g),offset=list.length;list.push(item.first,item.first+1,item.first+2);
  const last=runs.at(-1);if(last&&last.group===g)last.count+=3;else runs.push({group:g,offset,count:3});
 }
 return {indices:new Map([...indices].map(([g,idx])=>[g,Uint32Array.from(idx)])),runs};
}
function create(canvas,{low=false}={}){
 const gl=canvas.getContext('webgl2',{alpha:false,antialias:true,depth:true,preserveDrawingBuffer:true});
 if(!gl)throw Error('WebGL2 indisponível');
 const shader=(kind,source)=>{const s=gl.createShader(kind);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)){const err=gl.getShaderInfoLog(s);gl.deleteShader(s);throw Error('Shader: '+err);}return s;};
 let vs,fs,program;
 try{vs=shader(gl.VERTEX_SHADER,VS);fs=shader(gl.FRAGMENT_SHADER,FS);program=gl.createProgram();gl.attachShader(program,vs);gl.attachShader(program,fs);gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error('Programa: '+gl.getProgramInfoLog(program));}
 catch(e){if(program)gl.deleteProgram(program);throw e;}finally{if(vs)gl.deleteShader(vs);if(fs)gl.deleteShader(fs);}
 const locations=Object.fromEntries(['uCamera','uView','uLevel','uAlbedo','uNormal','uFields','uLight','uShadow','uShadowSize','uNearShadow','uNearLight','uNearSize','uCascadeBlend','uEnvironment','uEnvMax','uEnvStrength','uIrradiance','uBrdfLUT','uSplitSum','uTransmission','uIor','uTransparent'].map(k=>[k,gl.getUniformLocation(program,k)]));
 const limits=qualityLimits(gl.getParameter(gl.MAX_TEXTURE_SIZE),gl.getParameter(gl.MAX_TEXTURE_IMAGE_UNITS));let shadow=null,nearShadow=null,shadowError='';
 function makeShadow(n){
  const framebuffer=gl.createFramebuffer(),depth=gl.createTexture();let sp=null,v=null,f=null;
  try{
   v=shader(gl.VERTEX_SHADER,SHADOW_VS);f=shader(gl.FRAGMENT_SHADER,SHADOW_FS);sp=gl.createProgram();gl.attachShader(sp,v);gl.attachShader(sp,f);gl.linkProgram(sp);if(!gl.getProgramParameter(sp,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(sp));
   gl.bindTexture(gl.TEXTURE_2D,depth);gl.texImage2D(gl.TEXTURE_2D,0,gl.DEPTH_COMPONENT24,n,n,0,gl.DEPTH_COMPONENT,gl.UNSIGNED_INT,null);
   for(const k of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,gl.NEAREST);
   for(const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE);
   gl.bindFramebuffer(gl.FRAMEBUFFER,framebuffer);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,depth,0);gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE);
   if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('Framebuffer de sombra indisponível');
   return {n,framebuffer,depth,program:sp,location:gl.getUniformLocation(sp,'uLight')};
  }catch(e){gl.deleteFramebuffer(framebuffer);gl.deleteTexture(depth);if(sp)gl.deleteProgram(sp);throw e;}
  finally{if(v)gl.deleteShader(v);if(f)gl.deleteShader(f);gl.bindFramebuffer(gl.FRAMEBUFFER,null);}
 }
 if(limits.shadowSize){for(const n of [...new Set([low?512:limits.shadowSize,512])]){try{shadow=makeShadow(n);break;}catch(e){shadowError=e.message;}}}
 if(shadow&&!low&&gl.getParameter(gl.MAX_TEXTURE_IMAGE_UNITS)>=7){try{nearShadow=makeShadow(shadow.n);}catch(e){shadowError+='; near cascade: '+e.message;}}
 // Complete dummy sampler even when depth framebuffer is unavailable.
 const dummy=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,dummy);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,Uint8Array.of(255,255,255,255));gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.NEAREST);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.NEAREST);
 let envTexture=null,irradianceTexture=null,brdfTexture=null,envOwner=undefined,envMax=0,probeKey='',probeMesh=null,probeMaterials=null,probeHits=0,probeError='',splitSum=false;
 const canSplit=!low&&gl.getParameter(gl.MAX_TEXTURE_IMAGE_UNITS)>=9;
 function uploadCube(levels,unit){const tex=gl.createTexture();gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_CUBE_MAP,tex);levels.forEach((l,i)=>l.faces.forEach((p,f)=>gl.texImage2D(gl.TEXTURE_CUBE_MAP_POSITIVE_X+f,i,gl.RGBA8,l.size,l.size,0,gl.RGBA,gl.UNSIGNED_BYTE,p)));gl.texParameteri(gl.TEXTURE_CUBE_MAP,gl.TEXTURE_MIN_FILTER,levels.length>1?gl.LINEAR_MIPMAP_LINEAR:gl.LINEAR);gl.texParameteri(gl.TEXTURE_CUBE_MAP,gl.TEXTURE_MAG_FILTER,gl.LINEAR);for(const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T,gl.TEXTURE_WRAP_R])gl.texParameteri(gl.TEXTURE_CUBE_MAP,k,gl.CLAMP_TO_EDGE);return tex;}
 function prepareBRDF(){if(brdfTexture)return;const p=cachedBRDF||(cachedBRDF=brdfLUT());brdfTexture=gl.createTexture();gl.activeTexture(gl.TEXTURE8);gl.bindTexture(gl.TEXTURE_2D,brdfTexture);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,p.size,p.size,0,gl.RGBA,gl.UNSIGNED_BYTE,p.data);for(const k of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,gl.LINEAR);for(const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE);}
 function prepareEnvironment(hdr,probe,F,T,m,materials,enhanced){
  const key=Array.isArray(probe)?JSON.stringify(probe):'';
  if(envTexture&&splitSum===enhanced&&envOwner===hdr&&probeKey===key&&(!key||probeMesh===m&&probeMaterials===materials))return;
  if(envTexture)gl.deleteTexture(envTexture);if(irradianceTexture){gl.deleteTexture(irradianceTexture);irradianceTexture=null;}
  splitSum=enhanced;
  const H=G.PlayerHDREnvironment;let source=hdr;probeHits=0;probeError='';
  if(key){try{if(!H)throw Error('Motor HDR indisponível');source=captureProbe(F,T,m,materials,probe,H,hdr);probeHits=source.hits;}catch(e){probeError=e.message;}}
  const data=splitSum?splitSumEnvironment(H,source,16):null,levels=data?data.levels:environmentLevels(H,source,low?8:16);
  envTexture=uploadCube(levels,4);if(data){irradianceTexture=uploadCube([data.irradiance],7);prepareBRDF();}
  envMax=levels.length-1;envOwner=hdr;probeKey=key;probeMesh=m;probeMaterials=materials;
 }
 let owner=null,matOwner=null,smoothing=null,groups=[],radius=1,textures=new Map(),disposed=false;
 function clearGeometry(){for(const g of groups){gl.deleteBuffer(g.buffer);if(g.elements)gl.deleteBuffer(g.elements);gl.deleteVertexArray(g.vao);}groups=[];owner=null;}
 function clearTextures(){for(const t of textures.values())for(const x of t.images)gl.deleteTexture(x);textures.clear();matOwner=null;}
 function upload(data,n){const t=gl.createTexture();try{gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,n,n,0,gl.RGBA,gl.UNSIGNED_BYTE,data);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.REPEAT);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.REPEAT);gl.generateMipmap(gl.TEXTURE_2D);return t;}catch(e){gl.deleteTexture(t);throw e;}}
 function prepare(M,F,T,m,materials,smooth){
  if(matOwner!==materials){clearTextures();clearGeometry();}
  if(owner!==m||smoothing!==smooth){
   clearGeometry();const data=geometry(M,F,m,materials,smooth);radius=data.radius;
   for(const g of data.groups){const vao=gl.createVertexArray(),buffer=gl.createBuffer();groups.push({id:g.id,count:g.count,data:g.data,vao,buffer});gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,g.data,gl.STATIC_DRAW);
    for(const [i,count,offset] of [[0,3,0],[1,3,12],[2,4,24],[3,2,40]]){gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,count,gl.FLOAT,false,48,offset);}
   }owner=m;smoothing=smooth;
  }
  const n=low?64:materials.recipes.length<=8?128:64;
  for(const g of groups)if(!textures.has(g.id)){const p=materialPixels(T,materials.recipes[g.id],n),entry={level:p.level,images:[],transparent:p.transparent,ior:p.ior};textures.set(g.id,entry);for(const data of [p.albedo,p.normal,p.fields,p.transmission])entry.images.push(upload(data,n));}
  matOwner=materials;
 }
 function render(M,F,T,m,materials,options={}){
  if(disposed||gl.isContextLost())throw Error('Contexto WebGL2 perdido');
  prepare(M,F,T,m,materials,options.smooth===true);prepareEnvironment(options.hdr||null,options.probe,F,T,m,materials,canSplit&&options.iblMode!=='legacy');
  const c=camera(canvas.width,canvas.height,radius,options.yaw??28,options.pitch??18),lm=shadowMatrix(radius),active=shadow&&options.shadows!==false;
  const near=active&&nearShadow?nearShadowMatrix(groups,c.view,radius,nearShadow.n):null;
  if(active){
   for(const unit of [3,6]){gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,null);}
   gl.enable(gl.DEPTH_TEST);gl.depthMask(true);gl.disable(gl.CULL_FACE);gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(0,2);
   const pass=(target,matrix)=>{gl.bindFramebuffer(gl.FRAMEBUFFER,target.framebuffer);gl.viewport(0,0,target.n,target.n);gl.clearDepth(1);gl.clear(gl.DEPTH_BUFFER_BIT);gl.useProgram(target.program);gl.uniformMatrix4fv(target.location,false,matrix);
    for(const g of groups){if(options.transparency!==false&&textures.get(g.id).transparent)continue;gl.bindVertexArray(g.vao);gl.drawArrays(gl.TRIANGLES,0,g.count);}
   };
   pass(shadow,lm);if(near)pass(nearShadow,near.matrix);
   gl.disable(gl.POLYGON_OFFSET_FILL);gl.bindFramebuffer(gl.FRAMEBUFFER,null);
  }
  gl.viewport(0,0,canvas.width,canvas.height);gl.clearColor(8/255,16/255,27/255,1);gl.clearDepth(1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.disable(gl.BLEND);
  if(options.doubleSided)gl.disable(gl.CULL_FACE);else{gl.enable(gl.CULL_FACE);gl.cullFace(gl.BACK);gl.frontFace(gl.CCW);}
  gl.useProgram(program);gl.uniformMatrix4fv(locations.uCamera,false,c.matrix);gl.uniform3fv(locations.uView,c.view);gl.uniformMatrix4fv(locations.uLight,false,lm);gl.uniform1f(locations.uShadowSize,active?shadow.n:0);gl.uniform1i(locations.uShadow,3);gl.activeTexture(gl.TEXTURE3);gl.bindTexture(gl.TEXTURE_2D,active?shadow.depth:dummy);gl.activeTexture(gl.TEXTURE6);gl.bindTexture(gl.TEXTURE_2D,near?nearShadow.depth:dummy);gl.uniform1i(locations.uNearShadow,6);gl.uniformMatrix4fv(locations.uNearLight,false,near?.matrix||lm);gl.uniform1f(locations.uNearSize,near?nearShadow.n:0);gl.uniform1f(locations.uCascadeBlend,near?.blend||.01);gl.activeTexture(gl.TEXTURE4);gl.bindTexture(gl.TEXTURE_CUBE_MAP,envTexture);gl.uniform1i(locations.uEnvironment,4);gl.uniform1f(locations.uEnvMax,envMax);gl.uniform1f(locations.uEnvStrength,options.environment===false?0:Math.max(0,Math.min(4,options.hdrStrength??.7)));
  ['uAlbedo','uNormal','uFields'].forEach((k,i)=>gl.uniform1i(locations[k],i));
  gl.uniform1i(locations.uTransmission,5);gl.uniform1i(locations.uSplitSum,splitSum?1:0);
  gl.uniform1i(locations.uIrradiance,splitSum?7:4);gl.uniform1i(locations.uBrdfLUT,splitSum?8:3);
  if(splitSum){gl.activeTexture(gl.TEXTURE7);gl.bindTexture(gl.TEXTURE_CUBE_MAP,irradianceTexture);gl.activeTexture(gl.TEXTURE8);gl.bindTexture(gl.TEXTURE_2D,brdfTexture);}
  let triangles=0,drawCalls=0,transparentTriangles=0,bound=null;
  function bind(g,transparent){if(bound===g)return;bound=g;const t=textures.get(g.id);gl.uniform1i(locations.uLevel,t.level);gl.uniform1f(locations.uIor,t.ior);gl.uniform1i(locations.uTransparent,transparent?1:0);
   t.images.forEach((x,i)=>{gl.activeTexture(gl.TEXTURE0+(i===3?5:i));gl.bindTexture(gl.TEXTURE_2D,x);});gl.bindVertexArray(g.vao);}
  const translucent=groups.filter(g=>options.transparency!==false&&textures.get(g.id).transparent);
  for(const g of groups){if(translucent.includes(g))continue;bind(g,false);gl.drawArrays(gl.TRIANGLES,0,g.count);triangles+=g.count/3;drawCalls++;}
  if(translucent.length){gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);gl.disable(gl.CULL_FACE);bound=null;
   try{
    const batch=transparentBatches(translucent,c.view);
    for(const [g,idx] of batch.indices){if(!g.elements)g.elements=gl.createBuffer();gl.bindVertexArray(g.vao);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,g.elements);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,idx,gl.STREAM_DRAW);}
    for(const run of batch.runs){bind(run.group,true);gl.drawElements(gl.TRIANGLES,run.count,gl.UNSIGNED_INT,run.offset*4);triangles+=run.count/3;transparentTriangles+=run.count/3;drawCalls++;}
   }
   finally{gl.depthMask(true);gl.disable(gl.BLEND);}
  }
  gl.bindVertexArray(null);gl.flush();if(gl.getError()!==gl.NO_ERROR)throw Error('Falha WebGL2 na renderização');
  return {triangles,drawCalls,transparentTriangles,shadowSize:active?shadow.n:0,cascades:active?(near?2:1):0,probeHits,probeError,shadowError,iblMode:splitSum?'ggx-split-sum':'legacy',quality:low?'low':'standard',textureSize:low?64:materials.recipes.length<=8?128:64};
 }
 function dispose(){if(disposed)return;disposed=true;clearGeometry();clearTextures();for(const target of [shadow,nearShadow])if(target){gl.deleteFramebuffer(target.framebuffer);gl.deleteTexture(target.depth);gl.deleteProgram(target.program);}gl.deleteTexture(dummy);if(envTexture)gl.deleteTexture(envTexture);if(irradianceTexture)gl.deleteTexture(irradianceTexture);if(brdfTexture)gl.deleteTexture(brdfTexture);gl.deleteProgram(program);}
 return {render,dispose};
}
const api={geometry,camera,materialPixels,create,VS,FS,shadowMatrix,nearShadowMatrix,qualityLimits,environmentLevels,splitSumEnvironment,integrateBRDF,brdfLUT,captureProbe,transparentOrder,transparentBatches};if(typeof module==='object'&&module.exports)module.exports=api;else G.PlayerMeshGPU=api;
})(typeof globalThis!=='undefined'?globalThis:this);
