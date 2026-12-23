'use strict';
const $=x=>document.getElementById(x),canvas=$('view'),gl=canvas.getContext('webgl',{preserveDrawingBuffer:true});
if(!gl) throw Error('WebGL indispon�vel');
const V='precision mediump float;attribute vec3 p,n,t;attribute vec2 uv;uniform vec3 camera;uniform float yaw,aspect;varying vec3 P,N,T;varying vec2 U;void main(){P=p;N=n;T=t;U=uv;vec3 d=p-camera;float c=cos(yaw),s=sin(yaw);float x=c*d.x-s*d.z,z=s*d.x+c*d.z;gl_Position=vec4(x*1.6/aspect,d.y*1.6,z*1.006-.12,z);}';
const F=`precision mediump float;
varying vec3 P,N,T;varying vec2 U;
uniform sampler2D albedo,normalmap,roughmap,metalmap,aomap,maskmap;
uniform vec3 camera;uniform float level,light,wet,shadowEnabled,emissive,isFloor,normalOn,pbrOn,blendOn,decalOn;
const float PI=3.14159265;
float rayBox(vec3 o,vec3 ray,vec3 bmin,vec3 bmax){
 vec3 d=vec3(abs(ray.x)<.0001?.0001:ray.x,abs(ray.y)<.0001?.0001:ray.y,abs(ray.z)<.0001?.0001:ray.z);
 vec3 t1=(bmin-o)/d,t2=(bmax-o)/d,lo=min(t1,t2),hi=max(t1,t2);
 float enter=max(max(lo.x,lo.y),lo.z),exit=min(min(hi.x,hi.y),hi.z);
 return float(exit>=max(enter,.01)&&enter>.01&&enter<.99);
}
float visibility(vec3 o,vec3 target){
 if(shadowEnabled<.5||level<3.)return 1.;
 vec3 ray=target-o;float block=0.;
 for(int j=0;j<4;j++){float z=2.3+float(j)*2.8;
 block=max(block,rayBox(o,ray,vec3(-2.42,.0,z),vec3(-2.10,2.,z+.25)));}
 return mix(1.,.14,block);
}
void main(){
 vec3 b=pow(texture2D(albedo,U).rgb,vec3(2.2)),n=normalize(N);
 if(level>=4.&&normalOn>.5){vec3 m=texture2D(normalmap,U).rgb*2.-1.;n=normalize(T*m.x+cross(n,T)*m.y+n*m.z);}
 float r=level>=5.?texture2D(roughmap,U).r:.8;float metal=level>=5.?texture2D(metalmap,U).r:0.;float ao=level>=5.?texture2D(aomap,U).r:1.;
 float mask=level>=6.?texture2D(maskmap,U).r:0.;
 if(level>=6.){b*=mix(.77,1.17,mask);r=clamp(r+(mask-.5)*.22,.08,1.);}
 if(level>=5.&&isFloor>.5){float moisture=wet*(.45+.55*mask);b*=mix(1.,.60,moisture);r=mix(r,.08,moisture);} if(level>=6.&&decalOn>.5){float stain=smoothstep(.18,.7,sin(P.x*5.+sin(P.z*2.))*sin(P.y*12.+P.z*2.));b*=mix(1.,.55,stain*.42);} if(level>=7.&&blendOn>.5){float moss=smoothstep(.35,.78,mask)*(1.-smoothstep(.15,1.7,P.y));b=mix(b,vec3(.05,.10,.025),moss*.75);r=mix(r,.82,moss);}
 vec3 V=normalize(camera-P),col=b*.09*ao;float NdotV=max(dot(n,V),.01);
 for(int i=0;i<4;i++){vec3 lamp=level<3.?vec3(0.,2.85,float(i)*3.4+2.):vec3(-1.85,2.20,float(i)*3.4+2.),q=lamp-P,L=normalize(q),H=normalize(L+V);float d=length(q),nl=max(dot(n,L),0.);
  float vis=visibility(P+n*.008,lamp);float atten=8.7/(1.+d*d*.95);
  if(level>=5.&&pbrOn>.5){
   float nh=max(dot(n,H),0.),hv=max(dot(H,V),0.),a=max(.025,r*r),a2=a*a,den=nh*nh*(a2-1.)+1.;
   float D=a2/max(.001,PI*den*den),k=(r+1.)*(r+1.)*.125;
   float G=(NdotV/(NdotV*(1.-k)+k))*(nl/max(.001,nl*(1.-k)+k));
   vec3 F0=mix(vec3(.04),b,metal),F=F0+(1.-F0)*pow(1.-hv,5.);
   vec3 spec=D*G*F/max(.004,4.*NdotV*nl),diff=(1.-F)*(1.-metal)*b/PI;
   col+=(diff+spec)*nl*atten*vec3(1.,.84,.60)*vis*light;
  } else col+=b*nl*atten*vis*light*.45*(level>=3.?vec3(1.,.77,.45):vec3(1.,.92,.82));
 }
 if(level<2.)col=b*(.30+.68*max(dot(n,normalize(vec3(.5,1.,-.5))),0.)); if(emissive>.5)col=vec3(1.,.40,.07);
 gl_FragColor=vec4(pow(clamp(col,0.,1.),vec3(.4545)),1.);
}`;
function shader(type,src){let s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s}
const prog=gl.createProgram();gl.attachShader(prog,shader(gl.VERTEX_SHADER,V));gl.attachShader(prog,shader(gl.FRAGMENT_SHADER,F));gl.linkProgram(prog);if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(prog));gl.useProgram(prog);gl.enable(gl.DEPTH_TEST);
const surfaces=[];
function surf(id,name,kind,quads,color){surfaces.push({id,name,kind,quads,color,level:1});}
const Q=(a,b,c,d,n)=>[a,b,c,d,n];
function box(x0,x1,y0,y1,z0,z1){return [
Q([x0,y0,z0],[x1,y0,z0],[x0,y1,z0],[x1,y1,z0],[0,0,-1]),
Q([x1,y0,z1],[x0,y0,z1],[x1,y1,z1],[x0,y1,z1],[0,0,1]),
Q([x0,y0,z1],[x0,y0,z0],[x0,y1,z1],[x0,y1,z0],[-1,0,0]),
Q([x1,y0,z0],[x1,y0,z1],[x1,y1,z0],[x1,y1,z1],[1,0,0]),
Q([x0,y1,z0],[x1,y1,z0],[x0,y1,z1],[x1,y1,z1],[0,1,0]),
Q([x0,y0,z1],[x1,y0,z1],[x0,y0,z0],[x1,y0,z0],[0,-1,0])]}
const gap=.013,left=[],right=[];
for(let row=0;row<12;row++){
 const h=.232,y=.02+row*.26;
 for(let start=-.26*(row%2);start<12;start+=.52){
  const z0=Math.max(0,start+gap),z1=Math.min(12,start+.50-gap);
  if(z1<=z0)continue;
  left.push(...box(-2.52,-2.43,y,y+h,z0,z1));right.push(...box(2.43,2.52,y,y+h,z0,z1))
 }
}
surf("left","Parede esquerda - blocos","brick",left);
surf("right","Parede direita - blocos","brick",right);
surf("mortar","Juntas / fundo","concrete",[Q([-2.55,0,0],[-2.55,0,12],[-2.55,3.2,0],[-2.55,3.2,12],[1,0,0]),Q([2.55,0,12],[2.55,0,0],[2.55,3.2,12],[2.55,3.2,0],[-1,0,0])],"#343235");
surf("floor","Piso","slate",[Q([-2.5,0,0],[2.5,0,0],[-2.5,0,12],[2.5,0,12],[0,1,0])]);
surf("end","Parede final","stone",[Q([2.5,0,12],[-2.5,0,12],[2.5,3.5,12],[-2.5,3.5,12],[0,0,-1])]);
let roof=[];
for(let k=0;k<16;k++){
 const a=k*Math.PI/16,b=(k+1)*Math.PI/16,m=(a+b)/2;
 const pos=(t,z)=>[2.5*Math.cos(t),2.0+1.15*Math.sin(t),z];
 roof.push(Q(pos(a,0),pos(a,12),pos(b,0),pos(b,12),[-Math.cos(m),-Math.sin(m),0]));
}
surf("ceiling","Ab�bada","stone",roof);
let arches=[],piers=[];
for(const z of [2.3,5.1,7.9,10.7]){
 piers.push(...box(-2.42,-2.10,0,2.0,z,z+.25),...box(2.10,2.42,0,2.0,z,z+.25));
 for(let k=0;k<14;k++){
 const a=k*Math.PI/14+.006,b=(k+1)*Math.PI/14-.006,m=(a+b)/2;
 const p=(r,t,Z)=>[r*Math.cos(t),2+(.48*r)*Math.sin(t),Z];
 arches.push(Q(p(2.1,a,z),p(2.4,a,z),p(2.1,b,z),p(2.4,b,z),[0,0,-1]));
 arches.push(Q(p(2.1,a,z),p(2.1,a,z+.25),p(2.1,b,z),p(2.1,b,z+.25),[-Math.cos(m),-Math.sin(m),0]));
 }
}
surf("piers","Pilares de pedra","stone",piers);
surf("arches","Arcos segmentados","stone",arches);
let sconces=[],glows=[];
for(const z of [2,5.4,8.8]){
 sconces.push(...box(-2.42,-2.23,1.75,2.03,z,z+.15));
 glows.push(...box(-2.23,-2.15,2.04,2.22,z+.02,z+.13));
}
surf("torches","Suporte da tocha","metal",sconces);
surf("flames","Luz da tocha (emissiva)","stone",glows,"#ffab42");
const kinds=['stone','brick','wood','metal','concrete','tile','fabric','marble','granite','slate','bark','cork','leather','denim','rubber','copper','brass','rusted_steel','brushed_aluminum','porcelain','carbon_fiber'];
const cache=new Map(),feedback=[];let camera=[0,1.55,.55],yaw=0,refUrl;
function tex(data,size){const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,size,size,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(data.buffer||data));gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.generateMipmap(gl.TEXTURE_2D);return t}
function maps(s){const raw=s.candidateRecipe||PlayerTexture.preset(s.kind,s.level,42),p=s.color?PlayerTexture.normalize({...raw,color:s.color}):raw,key=JSON.stringify(p);if(cache.has(key))return cache.get(key);const size=s.level===1?64:s.level===2?256:512,types=['albedo','normal','roughness','metallic','ao','mask'],fallback=[[120,120,120],[128,128,255],[180,180,180],[0,0,0],[255,255,255],[128,128,128]];
const textures=types.map((m,i)=>PlayerTexture.available(s.level).includes(m)?tex(PlayerTexture.render(p,size,m),size):tex(Uint8Array.from([...fallback[i],255]),1));const a={p,size,textures};cache.set(key,a);return a}
const norm=v=>{let n=Math.hypot(...v);return v.map(x=>x/n)};
function geometry(s,p){
 const data=[];let count=0,maxDisplacement=0;const lerp=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
 for(const q of s.quads){
  const [A,B,C,D,N]=q,tx=B.map((v,i)=>v-A[i]),ty=C.map((v,i)=>v-A[i]),T=norm(tx),u=Math.hypot(...tx),v=Math.hypot(...ty);
  const subdiv=s.level===8&&["floor","left","right","end","ceiling"].includes(s.id)?Math.max(2,Math.min(12,Math.round(Math.max(u,v)*3))):1;
  const vert=(x,y)=>{let P=lerp(lerp(A,B,x),lerp(C,D,x),y);let U=x*u,V=y*v;if(subdiv>1){const h=(PlayerTexture.sample(p,U,V).height-.5)*.08*Math.min(1,4*Math.min(x,y,1-x,1-y));if(Math.abs(h)>1e-8)count++;maxDisplacement=Math.max(maxDisplacement,Math.abs(h));P=P.map((v,i)=>v+h*N[i]);}data.push(...P,...N,...T,U,V);};
  for(let y=0;y<subdiv;y++)for(let x=0;x<subdiv;x++){const a=x/subdiv,b=y/subdiv,c=(x+1)/subdiv,d=(y+1)/subdiv;vert(a,b);vert(c,b);vert(a,d);vert(c,b);vert(c,d);vert(a,d);}
 }
 s.displacementStats={count,maxDisplacement};return new Float32Array(data)
}
function build(s){if(s.buffer)gl.deleteBuffer(s.buffer);s.maps=maps(s);s.vertices=geometry(s,s.maps.p);s.buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,s.buffer);gl.bufferData(gl.ARRAY_BUFFER,s.vertices,gl.STATIC_DRAW)}
function U(k){return gl.getUniformLocation(prog,k)}
function render(){gl.viewport(0,0,canvas.width,canvas.height);gl.clearColor(.03,.04,.065,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.uniform3fv(U('camera'),camera);gl.uniform1f(U('yaw'),yaw);gl.uniform1f(U('aspect'),canvas.width/canvas.height);gl.uniform1f(U('light'),Number($('light').value));gl.uniform1f(U('wet'),Number($('wet').value));gl.uniform1f(U('shadowEnabled'),$('shadow').checked?1:0);for(const s of surfaces){gl.uniform1f(U('level'),s.level);gl.uniform1f(U('emissive'),s.id==='flames'?1:0);gl.uniform1f(U('isFloor'),s.id==='floor'?1:0);for(const k of ['normalOn','pbrOn','blendOn','decalOn'])gl.uniform1f(U(k),$(k).checked?1:0);gl.bindBuffer(gl.ARRAY_BUFFER,s.buffer);for(const [n,count,offset] of [['p',3,0],['n',3,12],['t',3,24],['uv',2,36]]){const a=gl.getAttribLocation(prog,n);if(a>=0){gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,count,gl.FLOAT,false,44,offset)}}['albedo','normalmap','roughmap','metalmap','aomap','maskmap'].forEach((m,i)=>{gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,s.maps.textures[i]);gl.uniform1i(U(m),i)});gl.drawArrays(gl.TRIANGLES,0,s.vertices.length/11)}$('metrics').textContent=surfaces.reduce((a,s)=>a+s.vertices.length/33,0)+' tri�ngulos � mapas: '+[...new Set(surfaces.map(s=>s.maps.size))].join(', ')+' px � '+(gl.getError()===0?'WebGL OK':'WebGL erro');}
function refresh(){const s=surfaces.find(x=>x.id===$('surface').value);$('material').value=s.kind;$('individual').value=s.level;$('summary').textContent='N'+s.level+' - '+PlayerGraphics.profiles[s.level-1][0];$('sceneList').textContent=surfaces.map(s=>s.name+': N'+s.level+' / '+s.kind+(s.candidateId?' / '+s.candidateId:'')).join('  ')}
function edit(){const s=surfaces.find(x=>x.id===$('surface').value);s.kind=$('material').value;s.level=Number($('individual').value);s.candidateRecipe=null;s.candidateId=null;build(s);refresh();render()}
for(let i=1;i<=10;i++){$('levels').insertAdjacentHTML('beforeend','<button data-level="'+i+'">N'+i+'</button>');$('individual').add(new Option('N'+i,i))}
for(const s of surfaces){$('surface').add(new Option(s.name,s.id));build(s)}for(const k of kinds)$('material').add(new Option(k,k));
$('levels').onclick=e=>{if(!e.target.dataset.level)return;for(const s of surfaces){s.level=Number(e.target.dataset.level);s.candidateRecipe=null;s.candidateId=null;build(s)}refresh();render()};$('surface').onchange=refresh;$('material').onchange=edit;$('individual').onchange=edit;$('light').oninput=render;$('wet').oninput=render;$('shadow').onchange=render;$('reset').onclick=()=>{camera=[0,1.55,.55];yaw=0;render()};
canvas.onkeydown=e=>{let k=e.key.toLowerCase();if(!['w','a','s','d','arrowleft','arrowright'].includes(k))return;e.preventDefault();if(k==='w')camera[2]=Math.min(11,camera[2]+.3);if(k==='s')camera[2]=Math.max(.2,camera[2]-.3);if(k==='a')camera[0]=Math.max(-2,camera[0]-.2);if(k==='d')camera[0]=Math.min(2,camera[0]+.2);if(k==='arrowleft')yaw-=.10;if(k==='arrowright')yaw+=.10;render()};
$('file').onchange=()=>{if(refUrl)URL.revokeObjectURL(refUrl);const f=$('file').files[0];if(f){refUrl=URL.createObjectURL(f);$('reference').src=refUrl}};
function payload(){return {schema:'player-corridor-v1',createdAt:new Date().toISOString(),camera:[...camera],yaw,light:Number($('light').value),wet:Number($('wet').value),analyticShadows:$('shadow').checked,surfaces:surfaces.map(s=>({id:s.id,kind:s.kind,level:s.level,seed:s.maps.p.seed,candidateId:s.candidateId||null,recipe:s.maps.p,previewSize:s.maps.size,triangles:s.vertices.length/33})),feedback:[...feedback],limitations:['BRDF GGX aproximado; sombras analiticas dos pilares; sem shadow-map geral, GI, scan ou path-tracing','Mapas de pr�via at� 256 px; N9 e N10 n�o homologados']}}
$('record').onclick=()=>{const s=surfaces.find(x=>x.id===$('surface').value);feedback.push({refId:$('refId').value,surface:s.id,kind:s.kind,level:s.level,verdict:$('verdict').value,notes:$('notes').value,createdAt:new Date().toISOString()});$('log').textContent=feedback.length+' avalia��es registradas.'};
function download(name,href){let a=document.createElement('a');a.href=href;a.download=name;a.click()}
$('export').onclick=()=>{let url=URL.createObjectURL(new Blob([JSON.stringify(payload(),null,2)],{type:'application/json'}));download('player-corridor-feedback.json',url);setTimeout(()=>URL.revokeObjectURL(url),1000)};
$('capture').onclick=()=>download('player-corridor.png',canvas.toDataURL());$('mapExport').onclick=async()=>{const s=surfaces.find(x=>x.id===$('surface').value),size=Number($('mapSize').value),map=$('mapType').value;const out=document.createElement('canvas');out.width=out.height=size;const ctx=out.getContext('2d');$('mapStatus').textContent='Calculando '+size+' px';try{for(let y=0;y<size;y+=32){const rows=Math.min(32,size-y),raw=PlayerTexture.renderRows(s.maps.p,size,map,y,rows);ctx.putImageData(new ImageData(new Uint8ClampedArray(raw),size,rows),0,y);if(y%128===0){$('mapStatus').textContent=Math.round(100*y/size)+'%';await new Promise(requestAnimationFrame)}}$('mapStatus').textContent='Mapa pronto';out.toBlob(b=>{if(!b)return;const url=URL.createObjectURL(b);download(s.kind+'-N'+s.level+'-'+map+'-'+size+'.png',url);setTimeout(()=>URL.revokeObjectURL(url),1000)})}catch(e){$('mapStatus').textContent=e.message}};
let mineCandidates=[];
function validateCandidate(x){
 if(!x||typeof x.id!=='string'||x.id.length>100||!kinds.includes(x.kind)||!Number.isInteger(x.level)||x.level<1||x.level>10||!x.recipe||x.recipe.kind!==x.kind||x.recipe.level!==x.level)throw Error('Candidata inv�lida');
 if(x.recipe.reference||x.recipe.voxel||x.recipe.strokes?.length)throw Error('Apenas receitas procedurais sem imagens incorporadas');
 return {id:x.id,kind:x.kind,level:x.level,promoted:x.promoted===true,recipe:PlayerTexture.normalize(x.recipe)};
}
$('candidateFile').onchange=async()=>{try{const f=$('candidateFile').files[0];if(!f||f.size>1000000)throw Error('Arquivo inv�lido ou grande demais');const j=JSON.parse(await f.text());if(j.schema!=='player-corridor-candidates-v1'||!Array.isArray(j.candidates)||j.candidates.length>128)throw Error('Formato de candidata incompat�vel');mineCandidates=j.candidates.map(validateCandidate);$('candidateSelect').replaceChildren();for(const x of mineCandidates)$('candidateSelect').add(new Option(x.id+' / '+x.kind+' N'+x.level,x.id));$('candidateStatus').textContent=mineCandidates.length+' propostas; aprova��o visual pendente.';}catch(e){$('candidateStatus').textContent=e.message}};
$('candidateApply').onclick=()=>{const x=mineCandidates.find(x=>x.id===$('candidateSelect').value),s=surfaces.find(s=>s.id===$('surface').value);if(!x)return;s.kind=x.kind;s.level=x.level;s.candidateRecipe=x.recipe;s.candidateId=x.id;build(s);refresh();render();$('candidateStatus').textContent='Proposta '+x.id+' aplicada somente a '+s.name;};
$('candidateReset').onclick=()=>{const s=surfaces.find(s=>s.id===$('surface').value);s.candidateRecipe=null;s.candidateId=null;build(s);refresh();render();$('candidateStatus').textContent='Receita procedural padr�o restaurada.'};

 window.playerCorridor={payload,render};refresh();render();
