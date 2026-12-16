'use strict';
(function(G){
const kinds=['stone','brick','wood','metal','concrete','tile','fabric'], levels=[0,256,512,1024,1024,2048,2048,4096,4096,8192];
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)), mix=(a,b,t)=>a+(b-a)*t, mod=(x,n)=>(x%n+n)%n, smooth=t=>t*t*(3-2*t);

const brushes={paint:1,raise:4,crack:4,rust:6,wet:6,dust:6,moss:7};
function normalizeBrush(o){if(!o||!Object.prototype.hasOwnProperty.call(brushes,o.kind)||![o.u,o.v,o.radius,o.strength,o.hardness].every(Number.isFinite))return null;
return {kind:o.kind,u:clamp(o.u),v:clamp(o.v),radius:clamp(o.radius,.01,.35),strength:clamp(o.strength),hardness:clamp(o.hardness),color:typeof o.color==='string'&&/^#[0-9a-f]{6}$/i.test(o.color)?o.color:'#ffffff'};}
function strokes(o){return Array.isArray(o)?o.slice(0,128).map(normalizeBrush).filter(Boolean):[];}
function stamp(p,o){const b=normalizeBrush(o);if(!b||p.level<brushes[b.kind])throw Error('Pincel indisponível ou inválido');if((p.strokes||[]).length>=128)throw Error('Limite de 128 marcas por receita');return normalize({...p,strokes:[...(p.strokes||[]),b]});}
function strokePath(p,points,settings){
 const base=normalize(p);if(!Array.isArray(points)||!points.length||points.length>8192)throw Error('Traçado inválido');
 const brush=normalizeBrush({...settings,u:0,v:0});if(!brush||base.level<brushes[brush.kind])throw Error('Pincel indisponível ou inválido');
 if(points.some(q=>!Array.isArray(q)||q.length!==2||!q.every(Number.isFinite)))throw Error('Ponto inválido');
 const path=points.map(q=>q.map(x=>clamp(x))),marks=[];const step=Math.max(.005,brush.radius*.45),room=128-base.strokes.length;
 if(room<=0)throw Error('Limite de 128 marcas por receita');
 function mark(q){if(marks.length>=room)return false;marks.push({...brush,u:q[0],v:q[1]});return true;}
 mark(path[0]);let carry=0,limited=false;
 outer:for(let i=1;i<path.length;i++){const a=path[i-1],b=path[i],dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy);if(!len)continue;
 let d=step-carry;for(;d<=len+1e-10;d+=step){if(!mark([a[0]+dx*Math.min(1,d/len),a[1]+dy*Math.min(1,d/len)])){limited=true;break outer;}}carry=Math.max(0,len-(d-step));}
 const end=path[path.length-1],last=marks[marks.length-1];if(!limited&&Math.hypot(end[0]-last.u,end[1]-last.v)>step*.5&&!mark(end))limited=true;
 return {recipe:normalize({...base,strokes:[...base.strokes,...marks]}),added:marks.length,limited};
}

function applyBrushes(p,u,v,s){if(!p.strokes?.length)return s;
for(const b of p.strokes){if(p.level<brushes[b.kind])continue;let dx=Math.abs(u-b.u),dy=Math.abs(v-b.v);dx=Math.min(dx,1-dx);dy=Math.min(dy,1-dy);const d=Math.hypot(dx,dy)/b.radius;if(d>=1)continue;const a=b.strength*(b.hardness>=.999?1:1-smooth(clamp((d-b.hardness)/(1-b.hardness))));
const tint=(c,t=a)=>{s.color=s.color.map((x,i)=>mix(x,c[i],t));};
switch(b.kind){
case 'paint':tint([1,3,5].map(i=>parseInt(b.color.slice(i,i+2),16)/255));break;
case 'raise':s.height=clamp(s.height+a*.25);break;
case 'crack':{const w=a*clamp(1-dx/(b.radius*.16));s.height=clamp(s.height-w*.35);tint([.08,.07,.06],w*.7);break;}
case 'rust':tint([.49,.19,.06]);s.metal=mix(s.metal,0,a);s.rough=mix(s.rough,.9,a);s.height=clamp(s.height+a*.06);break;
case 'wet':s.color=s.color.map(x=>x*(1-.35*a));s.rough=mix(s.rough,.12,a);break;
case 'dust':tint([.67,.61,.51]);s.rough=mix(s.rough,.94,a);s.metal=mix(s.metal,0,a);break;
case 'moss':tint([.15,.32,.08]);s.height=clamp(s.height+a*.12);s.rough=mix(s.rough,.87,a);s.metal=mix(s.metal,0,a);s.mask=Math.max(s.mask,a);break;
} }
s.ao=clamp(.55+.45*s.height);return s;}

function validReference(r){return r?.version===1&&[4,8,16,32].every(n=>typeof r.pyramid?.[n]==='string'&&r.pyramid[n].length===n*n*6&&/^[0-9a-f]+$/i.test(r.pyramid[n]));}
function normalize(o={}){const n=(k,d,a,b)=>typeof o[k]==='number'&&Number.isFinite(o[k])?clamp(o[k],a,b):d;return {...(validReference(o.reference)?{reference:{version:1,pyramid:Object.fromEntries([4,8,16,32,64,128,256].filter(n=>typeof o.reference.pyramid[n]==='string'&&o.reference.pyramid[n].length===n*n*6&&/^[0-9a-f]+$/i.test(o.reference.pyramid[n])).map(n=>[n,o.reference.pyramid[n]]))}}:{}),schema:o.schema===2?2:1,detail:n('detail',.65,0,1),relief:n('relief',.6,0,1),strokes:strokes(o.strokes),kind:kinds.includes(o.kind)?o.kind:'stone',level:Math.round(n('level',5,1,10)),seed:Math.round(n('seed',42,0,2147483647)),cols:Math.round(n('cols',6,2,24)),rows:2*Math.round(n('rows',8,2,24)/2),joint:n('joint',.045,.005,.15),irregular:n('irregular',.25,0,1),wear:n('wear',.2,0,1),moss:n('moss',.15,0,1),wet:n('wet',.1,0,1),rough:n('rough',.7,.04,1),metal:n('metal',o.kind==='metal'?1:0,0,1),color:typeof o.color==='string'&&/^#[0-9a-f]{6}$/i.test(o.color)?o.color:'#85796b'};}
function hash(x,y,s){let h=Math.imul(x,374761393)^Math.imul(y,668265263)^Math.imul(s,1274126177);h=Math.imul(h^(h>>>13),1274126177);return ((h^(h>>>16))>>>0)/4294967295;}
function noise(u,v,n,s){const x=u*n,y=v*n,i=Math.floor(x),j=Math.floor(y),a=smooth(x-i),b=smooth(y-j);const at=(x,y)=>hash(mod(x,n),mod(y,n),s);return mix(mix(at(i,j),at(i+1,j),a),mix(at(i,j+1),at(i+1,j+1),a),b);}
function legacySample(p,u,v){u=mod(u,1);v=mod(v,1);const n=noise(u,v,16,p.seed),fine=noise(u,v,64,p.seed+1),macro=noise(u,v,4,p.seed+2);let h=.5,shade=1,j=0;
if(['stone','brick','tile'].includes(p.kind)){let y=v*p.rows,x=u*p.cols+(p.kind==='tile'?0:(Math.floor(y)%2)*.5);if(p.kind==='stone'){x+=(noise(u,v,8,p.seed+3)-.5)*p.irregular*.45;y+=(noise(u,v,8,p.seed+4)-.5)*p.irregular*.35;}const a=x-Math.floor(x),b=y-Math.floor(y),edge=Math.min(a,1-a,b,1-b);j=1-smooth(clamp((edge-p.joint)/(p.joint+.04)));h=mix(.10,.72+(n-.5)*.16,1-j);shade=mix(.5,.88+.25*hash(mod(Math.floor(x),p.cols),mod(Math.floor(y),p.rows),p.seed),1-j);}
else if(p.kind==='wood'){const x=u*p.cols,a=x-Math.floor(x);j=1-smooth(clamp(Math.min(a,1-a)/p.joint));const grain=Math.sin(2*Math.PI*(u*48+noise(u,v,8,p.seed)*2));h=.55+grain*.07-j*.25;shade=.82+.12*grain-.25*j;}
else if(p.kind==='fabric'){h=.5+.15*Math.sin(u*2*Math.PI*p.cols*4)*Math.sin(v*2*Math.PI*p.rows*4);shade=.8+h*.3;}
else if(p.kind==='metal'){h=.55+.025*Math.sin(u*2*Math.PI*64);shade=.9+.06*Math.sin(u*2*Math.PI*64);}
else {h=.5+(n-.5)*.19;shade=.87+.2*n;}
const advanced=p.level>=6;const moss=p.level>=7?clamp((macro-.42)*2.6)*p.moss:0,wet=advanced?clamp((n-.25)*1.5)*p.wet:0,wear=advanced?p.wear*clamp((fine-.4)*2):0;
h=clamp(h+(advanced?(fine-.5)*.06+wear*.05+moss*.08:0));const base=[1,3,5].map(i=>parseInt(p.color.slice(i,i+2),16)/255);let color=base.map((c,i)=>clamp(mix(c*shade*(1-wet*.32)+wear*.12,[.19,.30,.10][i],moss)));if(p.level===1)color=base;return applyBrushes(p,u,v,{color,height:h,rough:clamp(p.rough+wear*.22+moss*.18-wet*.45,.04,1),metal:clamp(p.metal*(1-moss)*(1-wear)*(1-j)),ao:clamp(.55+.45*h),mask:moss});}

const profiles=[
 ['Cor uniforme',0,'cor base'],
 ['Diffuse retrô',256,'cor e padrão simplificado'],
 ['Padrão tilável',512,'juntas, variação por peça e padrão; lightmap externo'],
 ['Altura e normal',1024,'relevo de bordas e cavidades'],
 ['PBR básico',1024,'albedo, roughness, metallic, AO aproximado'],
 ['Microdetalhe e desgaste',2048,'poros, fibras, abrasão e umidade'],
 ['Camadas procedurais',2048,'máscaras por material, musgo, oxidação e depósitos'],
 ['Displacement',4096,'altura macro e micro; aplicar à malha validada'],
 ['Referência real',4096,'prévia procedural multiescala; scan/GI não integrados'],
 ['Cinemático',8192,'prévia procedural fina; bake e path tracing externos']
];
const presets={stone:['#898478',.83,0],brick:['#a45b40',.78,0],wood:['#8d5a32',.58,0],metal:['#959da5',.32,1],concrete:['#99968e',.88,0],tile:['#c1b49c',.24,0],fabric:['#536b87',.94,0]};
function preset(kind,level=5,seed=42){const [color,rough,metal]=presets[kind]||presets.stone;return normalize({schema:2,kind,level,seed,color,rough,metal});}
function rgb(s){return [1,3,5].map(i=>parseInt(s.slice(i,i+2),16)/255);}
function voronoi(u,v,n,m,seed,jitter){const x=u*n,y=v*m,ix=Math.floor(x),iy=Math.floor(y);let a=Infinity,b=Infinity,id=0;for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){const i=ix+dx,j=iy+dy,ii=mod(i,n),jj=mod(j,m),px=i+.5+(hash(ii,jj,seed)-.5)*jitter,py=j+.5+(hash(ii,jj,seed+1)-.5)*jitter,d=(x-px)**2+(y-py)**2;if(d<a){b=a;a=d;id=hash(ii,jj,seed+2);}else if(d<b)b=d;}return {edge:(Math.sqrt(b)-Math.sqrt(a))*.5,id};}
function pattern(p,u,v){
 const n=noise(u,v,12,p.seed+1),low=noise(u,v,4,p.seed+2),d=p.detail,level=p.level;let edge=1,shade=1,height=.5,cavity=0,structure=0;
 if(p.kind==='stone'&&level>=3){const q=voronoi(u,v,p.cols,p.rows,p.seed,.25+.65*p.irregular);edge=q.edge+(n-.5)*.06*p.irregular;shade=.80+.35*q.id;height=.62+.13*q.id+(n-.5)*.12;}
 else if(['stone','brick','tile'].includes(p.kind)){
  const y=v*p.rows,x=u*p.cols+(p.kind==='tile'?0:(Math.floor(y)%2)*.5),a=mod(x,1),b=mod(y,1);
  edge=Math.min(a,1-a,b,1-b);const id=hash(mod(Math.floor(x),p.cols),mod(Math.floor(y),p.rows),p.seed);
  shade=level===2?.88+.18*id:.78+.38*id;height=.67+(n-.5)*.08;
 }else if(p.kind==='wood'){
  const x=u*p.cols,a=mod(x,1),id=hash(Math.floor(x),0,p.seed),warp=noise(u,v,8,p.seed+4)-.5;
  edge=Math.min(a,1-a);const grain=Math.sin(2*Math.PI*(u*48+warp*(level>=3?3:0))),grain2=Math.sin(2*Math.PI*(u*97+warp*4));
  shade=.83+.19*id+.12*grain+(level>=3?.045*grain2:0);height=.55+.055*grain+.025*grain2;structure=grain;
 }else if(p.kind==='fabric'){
  const x=u*p.cols*4,y=v*p.rows*4,a=Math.sin(Math.PI*x)**2,b=Math.sin(Math.PI*y)**2;
  // Alternating smooth over-under weave; even repeat counts ensure periodic parity.
  const over=.5+.5*Math.cos(Math.PI*x)*Math.cos(Math.PI*y),thread=mix(a,b,over);shade=.78+.23*thread;height=.4+.28*thread;structure=thread;
 }else if(p.kind==='metal'){
  const grain=noise(u,v,32,p.seed+3),line=Math.sin(2*Math.PI*(u*64+low*.08));shade=.90+.09*grain+.035*line;height=.53+.018*line;structure=line;
 }else {shade=.82+.30*n;height=.50+.16*(n-.5);}
 if(['stone','brick','tile','wood'].includes(p.kind)){
  const width=p.joint,bevel=level>=4?.12*p.relief+.025:.015;
  const face=smooth(clamp((edge-width)/bevel));cavity=1-face;height=mix(.13,height,face);
  // Separate grout color from the material, rather than darkening everything.
  shade=mix(.70,shade,face);
 }
 return {shade,height,cavity,structure,n,low};
}
function modernSample(p,u,v){
 u=mod(u,1);v=mod(v,1);const L=p.level,base=rgb(p.color);
 if(L===1)return applyBrushes(p,u,v,{color:base,height:.5,rough:p.rough,metal:p.metal,ao:1,mask:0});
 const t=pattern(p,u,v),d=p.detail,k=p.kind;
 let height=t.height,rough=p.rough,metal=p.metal,color=base.map(x=>clamp(x*t.shade)),mask=0;
 if(['stone','brick','tile'].includes(k))color=color.map((x,i)=>mix(x,[.34,.32,.29][i],t.cavity*.85));
 if(k==='wood')color=color.map((x,i)=>mix(x,[.20,.13,.075][i],t.cavity*.75));
 if(L>=3){const a=noise(u,v,23,p.seed+11)-.5;color=color.map(x=>clamp(x+a*.065*d*(1-t.cavity)));}
 if(L>=4){height=.5+(height-.5)*(.25+.75*p.relief);}
 if(L>=5){const variation=(t.n-.5)*.10;rough=clamp(p.rough+variation+t.cavity*.22,.04,1);metal=p.metal*(1-t.cavity);}
 if(L>=6){
  const grain=noise(u,v,96,p.seed+12)-.5,pore=smooth(clamp((noise(u,v,48,p.seed+13)-.65)*4)),wear=p.wear*smooth(clamp((t.n-.38)*2)),wet=p.wet*smooth(clamp((t.low-.3)*2));
  const depth=k==='metal'?.017:k==='tile'?.025:k==='fabric'?.07:.105;
  height+=d*(grain*.045-pore*depth)*(1-t.cavity);rough=clamp(rough+wear*.14-wet*.32+grain*.12*d,.04,1);
  color=color.map(x=>clamp(x*(1-wet*.25)+wear*.055+grain*.075*d));mask=Math.max(wear,wet);
 }
 if(L>=7){
  const deposit=clamp((noise(u,v,7,p.seed+17)*.65+t.cavity*.35-.37)*2.2)*p.moss;
  const tint=k==='metal'?[.46,.19,.075]:['stone','brick','concrete'].includes(k)?[.22,.32,.13]:[.53,.43,.31];
  color=color.map((x,i)=>mix(x,tint[i],deposit*.8));height+=deposit*.065;rough=mix(rough,.88,deposit);metal*=1-deposit;mask=Math.max(mask,deposit);
 }
 if(L>=8){const fractured=(noise(u,v,9,p.seed+19)-.5)*.12+(noise(u,v,36,p.seed+20)-.5)*.04;height+=fractured*d*p.relief*(1-t.cavity);}
 if(L>=9){const veins=noise(u,v,5,p.seed+21)*.6+noise(u,v,19,p.seed+22)*.3+noise(u,v,77,p.seed+23)*.1-.5;color=color.map((x,i)=>clamp(x+veins*.12*d*(1-t.cavity)*(i===2?.7:1)));rough=clamp(rough+veins*.13*d,.04,1);}
 if(L>=10){const micro=noise(u,v,192,p.seed+24)-.5;const spec=noise(u,v,127,p.seed+25)-.5;height+=micro*.025*d*p.relief;rough=clamp(rough+spec*.065*d,.04,1);color=color.map(x=>clamp(x+micro*.025*d));}
 height=clamp(height);const result=applyBrushes(p,u,v,{color,height,rough:clamp(rough,.04,1),metal:clamp(metal),ao:1,mask});
 // Approximate cavity occlusion, not baked lighting or an AO measurement.
 result.ao=clamp(1-t.cavity*.32-Math.max(0,.5-result.height)*.18);
 return result;
}
function refColor(r,u,v,n){const x=mod(u,1)*n-.5,y=mod(v,1)*n-.5,ix=Math.floor(x),iy=Math.floor(y),a=x-ix,b=y-iy;const at=(i,j,k)=>parseInt(r.pyramid[n].slice((mod(j,n)*n+mod(i,n))*6+k*2,(mod(j,n)*n+mod(i,n))*6+k*2+2),16)/255;return [0,1,2].map(k=>mix(mix(at(ix,iy,k),at(ix+1,iy,k),a),mix(at(ix,iy+1,k),at(ix+1,iy+1,k),a),b));}
function referenceSample(p,u,v){u=mod(u,1);v=mod(v,1);const L=p.level,target=[1,4,8,16,32,64,128,256,256,256][L-1],n=[4,8,16,32,64,128,256].filter(n=>n<=Math.max(4,target)&&p.reference.pyramid[n]).at(-1),base=rgb(p.color),c=L===1?base:refColor(p.reference,u,v,n),lum=a=>a[0]*.2126+a[1]*.7152+a[2]*.0722,coarse=refColor(p.reference,u,v,4),contrast=lum(c)-lum(coarse);const detailed=!!p.reference.pyramid[64];let height=L>=4&&!detailed?clamp(.5+contrast*.8*p.relief):.5; if(L>=6&&!detailed)height=clamp(height+(noise(u,v,96,p.seed+50)-.5)*.015*p.detail);return applyBrushes(p,u,v,{color:c,height,rough:p.rough,metal:p.metal,ao:1,mask:0});}
function sample(p,u,v){if(p.reference)return referenceSample(p,u,v);return p.schema===2?modernSample(p,u,v):legacySample(p,u,v);}
function mipmap(data,n,map='albedo'){
 if(!Number.isInteger(n)||n<2||n%2||data.length!==n*n*4)throw Error('Mapa inválido para mipmap');
 const size=n/2,out=new Uint8ClampedArray(size*size*4),linear=x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4,srgb=x=>x<=.0031308?12.92*x:1.055*x**(1/2.4)-.055;
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const ids=[(2*y*n+2*x)*4,(2*y*n+2*x+1)*4,((2*y+1)*n+2*x)*4,((2*y+1)*n+2*x+1)*4],i=(y*size+x)*4;
  let c=[0,1,2].map(k=>ids.reduce((s,j)=>s+(map==='albedo'?linear(data[j+k]/255):data[j+k]/255),0)/4);
  if(map==='normal'){c=c.map(v=>v*2-1);const l=Math.hypot(...c);c=l>1e-8?c.map(v=>.5+.5*v/l):[.5,.5,1];}else if(map==='albedo')c=c.map(srgb);
  out.set([...c.map(v=>Math.round(clamp(v)*255)),255],i);
 }return {size,data:out};
}
function inspectProfile(input){const p=normalize(input),missing=[];if(p.level>=3)missing.push('lightmap de cena/UV1');if(p.level>=5)missing.push('render PBR integrado');if(p.level>=8)missing.push('4K nativo e displacement no runtime');if(p.level>=9)missing.push('scan real, GI e streaming');if(p.level>=10)missing.push('8K nativo, bake high-low e path tracing');return {schema:p.schema,level:p.level,target:levels[p.level-1],nativeMax:2048,capability:profiles[p.level-1][2],missing,certified:false};}


function preview(input,size=128,{light=[-.5,.65,1],exposure=1}={}){
 const p=normalize(input);if(![64,128,256,512].includes(size)||!Array.isArray(light)||light.length!==3||!light.every(Number.isFinite)||light[2]<=0||!Number.isFinite(exposure)||exposure<=0||exposure>3)throw Error('Prévia inválida');
 const unit=v=>{const n=Math.hypot(...v);return v.map(x=>x/n);},dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),L=unit(light),H=unit([L[0],L[1],L[2]+1]),V=[0,0,1],linear=x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4,srgb=x=>x<=.0031308?12.92*x:1.055*x**(1/2.4)-.055;
 const fields=new Array(size*size);for(let y=0;y<size;y++)for(let x=0;x<size;x++)fields[y*size+x]=sample(p,(x+.5)/size,(y+.5)/size);
 const at=(x,y)=>fields[mod(y,size)*size+mod(x,size)].height,out=new Uint8ClampedArray(size*size*4);
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const i=y*size+x,s=fields[i],dx=p.level>=4?(at(x+1,y)-at(x-1,y))*size*.025:0,dy=p.level>=4?(at(x,y+1)-at(x,y-1))*size*.025:0,N=unit([-dx,dy,1]);
  const nl=Math.max(0,dot(N,L)),nv=Math.max(.0001,dot(N,V)),nh=Math.max(0,dot(N,H)),vh=Math.max(0,dot(V,H)),base=s.color.map(linear),rough=clamp(s.rough,.04,1),metal=p.level>=5?s.metal:0,alpha=rough*rough,a2=alpha*alpha,den=nh*nh*(a2-1)+1,D=a2/(Math.PI*den*den),k=(rough+1)**2/8,G1=t=>t/(t*(1-k)+k),visibility=G1(nv)*G1(nl);
  const c=base.map(b=>{const F0=mix(.04,b,metal),F=F0+(1-F0)*(1-vh)**5,diff=(1-F)*(1-metal)*b/Math.PI,spec=D*visibility*F/Math.max(.0001,4*nv*nl),radiance=p.level>=5?(.24*b*(1-metal)+.12*F0)*s.ao+2.4*nl*(diff+spec):b*(.28+.85*nl);return Math.round(clamp(srgb(Math.max(0,radiance*exposure)))*255);});
  out.set([...c,255],i*4);
 }return out;
}
function previewCanvas(input,size=128,options){const c=document.createElement('canvas');c.width=c.height=size;c.getContext('2d').putImageData(new ImageData(preview(input,size,options),size,size),0,0);return c;}

function available(level){return level===1?['albedo']:level<4?['albedo']:level===4?['albedo','height','normal']:level<6?['albedo','height','normal','roughness','metallic','ao']:['albedo','height','normal','roughness','metallic','ao','mask'];}
function render(input,size,map='albedo'){const p=normalize(input);if(![64,128,256,512,1024,2048].includes(size))throw Error('Resolução nativa suportada: 64 a 2048');if(!available(p.level).includes(map))throw Error('Mapa indisponível neste nível');const out=new Uint8ClampedArray(size*size*4);let heights;if(map==='normal'){heights=new Float32Array(size*size);for(let y=0;y<size;y++)for(let x=0;x<size;x++)heights[y*size+x]=sample(p,(x+.5)/size,(y+.5)/size).height;}
for(let y=0;y<size;y++)for(let x=0;x<size;x++){let c;const i=y*size+x;if(map==='normal'){const at=(a,b)=>heights[mod(b,size)*size+mod(a,size)],dx=(at(x+1,y)-at(x-1,y))*size*.025,dy=(at(x,y+1)-at(x,y-1))*size*.025,l=Math.hypot(dx,dy,1);c=[.5-.5*dx/l,.5+.5*dy/l,.5+.5/l];}else{const s=sample(p,(x+.5)/size,(y+.5)/size);const v=map==='roughness'?s.rough:map==='metallic'?s.metal:s[map];c=map==='albedo'?s.color:[v,v,v];}out.set([Math.round(c[0]*255),Math.round(c[1]*255),Math.round(c[2]*255),255],i*4);}return out;}
function estimate(size,maps,mips=true){if(!Number.isInteger(size)||size<1||!Number.isInteger(maps)||maps<1)throw Error('Parâmetros inválidos');return size*size*maps*4*(mips?4/3:1);}
function canvas(p,size=128,map='albedo'){const c=document.createElement('canvas');c.width=c.height=size;const ctx=c.getContext('2d');ctx.putImageData(new ImageData(render(p,size,map),size,size),0,0);return c;}
const cache=new Map();function tile(recipe){if(!recipe)return null;const p=normalize(recipe),k=JSON.stringify(p);if(!cache.has(k)){if(cache.size>=24)cache.delete(cache.keys().next().value);cache.set(k,canvas(p,128));}return cache.get(k);}
function drawTile(ctx,recipe,x,y,w,h){if(!recipe)return false;try{ctx.drawImage(tile(recipe),x,y,w,h);return true;}catch(e){return false;}}

const tileKinds=['#','B','='];
function cellKey(x,y){if(!Number.isInteger(x)||!Number.isInteger(y)||x<0||y<0)throw Error('Coordenadas inválidas');return x+':'+y;}
function setCell(f,x,y,recipe){const k=cellKey(x,y),ch=f?.mapa?.[y]?.[x];if(!tileKinds.includes(ch))throw Error('Selecione uma célula de chão, parede ou plataforma');const cells={...(f.texturasCells||{})};if(recipe===null)delete cells[k];else cells[k]={ch,recipe:normalize(recipe)};return cells;}
function resolveTile(f,ch,x,y){if(!tileKinds.includes(ch))return null;const q=f?.texturasCells?.[x+':'+y];return q?.ch===ch&&q.recipe?q.recipe:f?.texturasTiles?.[ch]||null;}

const api={preview,previewCanvas,profiles,preset,mipmap,inspectProfile,brushes,stamp,strokePath,setCell,resolveTile,kinds,levels,normalize,noise,sample,available,render,estimate,canvas,drawTile};if(typeof module==='object'&&module.exports)module.exports=api;else G.PlayerTexture=api;
})(typeof globalThis!=='undefined'?globalThis:this);
