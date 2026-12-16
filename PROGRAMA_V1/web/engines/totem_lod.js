'use strict';
(function(G){
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),mix=(a,b,t)=>a+(b-a)*t,mod=(x,n)=>(x%n+n)%n,TAU=Math.PI*2,unit=a=>{let n=Math.hypot(...a)||1;return a.map(v=>v/n);},dot=(a,b)=>a.reduce((s,v,k)=>s+v*b[k],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],sub=(a,b)=>a.map((v,k)=>v-b[k]),lin=x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4,srgb=x=>x<=.0031308?12.92*x:1.055*x**(1/2.4)-.055;
const quality=[{s:8,r:12,tex:1},{s:12,r:18,tex:256},{s:16,r:24,tex:512},{s:24,r:36,tex:1024},{s:32,r:48,tex:1024},{s:48,r:64,tex:2048},{s:64,r:96,tex:2048},{s:96,r:128,tex:4096},{s:128,r:160,tex:4096},{s:192,r:256,tex:8192}];
const kinds=['wood','stone','fire','ice','clay','mud'], profiles={wood:[[0,.52],[.05,.61],[.12,.61],[.16,.45],[.25,.37],[.30,.50],[.34,.51],[.38,.43],[.63,.46],[.68,.55],[.74,.50],[.80,.39],[.86,.54],[.93,.50],[1,.22]],stone:[[0,.53],[.05,.65],[.12,.65],[.17,.48],[.21,.50],[.25,.42],[.31,.55],[.37,.55],[.42,.46],[.67,.49],[.72,.62],[.78,.62],[.83,.45],[.94,.40],[1,.26]],fire:[[0,.53],[.06,.62],[.13,.60],[.20,.42],[.30,.34],[.37,.54],[.42,.50],[.63,.43],[.72,.49],[.78,.41],[.85,.48],[.94,.24],[1,.015]],ice:[[0,.50],[.06,.63],[.12,.57],[.18,.37],[.26,.42],[.35,.52],[.45,.39],[.64,.52],[.75,.36],[.82,.50],[.92,.24],[1,.01]]};
function check(kind,level){if(!kinds.includes(kind)||!Number.isInteger(level)||level<1||level>10)throw Error('Material ou nível inválido');return quality[level-1];}
function grain(M,u,v,level){const warp=M.noise(u,v,8,210)-.5,flow=v+warp*.036,lines=Math.sin(TAU*(flow*42+M.noise(u,v,14,211)*.6)),pores=M.noise(u,v,96,212),fine=M.noise(u,v,level>=10?1024:level>=9?512:192,213),crack=clamp((.10-Math.abs(Math.sin(TAU*(flow*17+M.noise(u,v,23,214)*.22))))*11)*clamp((M.noise(u,v,20,215)-.46)*4),splinter=clamp((M.noise(u,v,160,216)-.79)*7)*clamp((lines+.05)*2);return {lines,pores,fine,crack,splinter};}
function legacyFields(M,recipe,kind,level,u,v,{finish='oil'}={}){
 const q=check(kind,level);u=mod(u,1);v=clamp(v);const a=level===1?.5:v,b=level===1?.5:u;let color,rough=.6,height=0,emit=0,metal=0,coat=0,transmission=0;
 const detail=Math.max(0,(level-3)/7),micro=Math.max(0,(level-6)/4),n=M.noise(u,v,24,430),fine=M.noise(u,v,level>=10?1024:level>=9?512:128,431);
 if(kind==='wood'||kind==='stone'){const p=M.sample(recipe,kind==='wood'?a:u,kind==='wood'?b:v);color=p.color.slice();rough=kind==='wood'?(finish==='oil'?.28:.78):.88;
 if(kind==='wood'){const g=grain(M,u,v,level);if(level>=4)height+=detail*(g.lines*.0018-g.crack*.012+g.splinter*.006);if(level>=6){color=color.map((x,k)=>clamp(x+(g.lines*.012+(g.pores-.5)*.035)*detail));rough=clamp(rough+(g.pores-.5)*.24*detail+g.crack*.12,.09,.97);}if(level>=8)height+=micro*((g.fine-.5)*.003+g.splinter*.006);if(level>=9)color=color.map(x=>clamp(x+(g.fine-.5)*.022*micro));coat=finish==='oil'&&level>=5?.48*detail:0;}
 else {const coarse=M.noise(u,v,12,440),edge=clamp((.10-Math.abs(Math.sin(TAU*(v*9+M.noise(u,v,9,441)*.55))))*10);if(level>=4)height+=detail*((coarse-.5)*.022-edge*.009);if(level>=6){height+=detail*(n-.5)*.012;color=color.map(x=>clamp(x+(n-.5)*.08*detail));rough=clamp(.82+(n-.5)*.22);}if(level>=8)height+=micro*(fine-.5)*.008;}
 }else if(kind==='fire'){const wave=v*7+Math.sin(TAU*(u*3+v*.6))*.25+M.noise(u,v,8,450)*.7,vein=clamp((.16-Math.abs(Math.sin(Math.PI*wave)))*6.5),split=clamp((.09-Math.abs(Math.sin(TAU*(u*11+M.noise(u,v,13,451)*.4))))*8)*n,hot=level===1?.28:clamp(vein+split*.6);color=[.18+.68*hot,.065+.23*hot,.035+.055*hot];emit=level>=5?hot*(.5+detail*2.2):0;rough=.72-hot*.28;if(level>=4)height=detail*(n*.018-hot*.012);if(level>=8)height+=micro*(fine-.5)*.008;
 }else{const vein=clamp((.13-Math.abs(Math.sin(TAU*(u*3+v*5+M.noise(u,v,7,460)*.7))))*7),cloud=M.noise(u,v,8,461),white=level===1?.3:clamp(cloud*.5+vein*.65);color=[.20+.44*white,.49+.39*white,.64+.33*white];rough=clamp(.14+white*.28+(level>=6?(n-.5)*.1:0),.08,.8);transmission=level>=5?.72:0;coat=level>=5?.55:0;if(level>=4)height=detail*(vein*.009+(n-.5)*.015);if(level>=8)height+=micro*(fine-.5)*.004;}
 if((kind==='fire'||kind==='ice')&&recipe?.reference){const p=M.sample(recipe,u,v);color=p.color.slice();}return {color,rough,height,metal,coat,emit,transmission};
}
// Face bands reflect the modeled collars, shaft and crown. UV positions use metres.
const cuts={wood:[0,.12,.25,.38,.63,.74,.86,1],stone:[0,.12,.25,.42,.67,.78,1],fire:[0,.13,.30,.42,.63,.78,1],ice:[0,.12,.35,.64,.82,1]};
function surface(kind,v){const c=cuts[kind]||cuts.wood;v=clamp(v);let id=0;while(id<c.length-2&&v>=c[id+1])id++;return {id,start:c[id],end:c[id+1],local:(v-c[id])/(c[id+1]-c[id])};}
function scaleOptions(o={}){const height=o.heightM??1,diameter=o.diameterM??.5,board=o.boardM??.1;if(![height,diameter,board].every(v=>Number.isFinite(v)&&v>0)||height>20||diameter>20||board<.005||board>2)throw Error('Dimensões físicas inválidas');return {heightM:height,diameterM:diameter,boardM:board};}
const stoneCache=new WeakMap();
function stonePatches(recipe){
 if(stoneCache.has(recipe))return stoneCache.get(recipe);
 const p=recipe.reference?.pyramid?.[256],out=[];if(!p)return [{u:.18,v:.16,w:.085}];
 const n=256,w=16, candidates=[];
 for(let y=0;y<=n-w;y+=8)for(let x=0;x<=n-w;x+=8){let sum=0,sq=0,min=1;for(let j=y;j<y+w;j++)for(let i=x;i<x+w;i++){const k=(j*n+i)*6,r=parseInt(p.slice(k,k+2),16),g=parseInt(p.slice(k+2,k+4),16),b=parseInt(p.slice(k+4,k+6),16),v=(r*.2126+g*.7152+b*.0722)/255;sum+=v;sq+=v*v;min=Math.min(min,v);}const mean=sum/(w*w),variance=Math.max(0,sq/(w*w)-mean*mean);candidates.push({x,y,u:x/n,v:y/n,w:w/n,mean,min,variance,score:min+mean*.3-Math.sqrt(variance)*2});}
 candidates.sort((a,b)=>b.score-a.score);for(const c of candidates)if(out.every(p=>Math.abs(p.x-c.x)>=w||Math.abs(p.y-c.y)>=w)){out.push(c);if(out.length===3)break;}
 stoneCache.set(recipe,out);return out;
}
function rings(kind,r){const c=cuts[kind]||cuts.wood,counts=c.slice(1).map((v,i)=>Math.max(1,Math.floor((v-c[i])*r)));while(counts.reduce((a,b)=>a+b,0)<r){let i=counts.map((n,j)=>(c[j+1]-c[j])*r-n).reduce((best,v,j,a)=>v>a[best]?j:best,0);counts[i]++;}while(counts.reduce((a,b)=>a+b,0)>r){let i=counts.map((n,j)=>n>1?n-(c[j+1]-c[j])*r:-Infinity).reduce((best,v,j,a)=>v>a[best]?j:best,0);counts[i]--;}const result=[0];counts.forEach((n,i)=>{for(let j=1;j<=n;j++)result.push(j===n?c[i+1]:c[i]+(c[i+1]-c[i])*j/n);});return result;}
function fields(M,recipe,kind,level,u,v,opts={}){
 check(kind,level);const {heightM,diameterM,boardM}=scaleOptions(opts),finish=opts.finish||'oil';u=mod(u,1);v=clamp(v);
 const seg=surface(kind,v),x=u*Math.PI*diameterM,y=v*heightM,localY=(v-seg.start)*heightM,detail=Math.max(0,(level-3)/7),micro=Math.max(0,(level-6)/4);
 const noise=(a,b,n,seed)=>M.noise(mod(a,1),mod(b,1),n,seed);
 if(kind==='clay'||kind==='mud'){
  // Preserve approved optical character without plank lines or wood grain.
  const wet=kind==='mud'||finish==='oil',soft=noise(u,v,13,155),fine=noise(u,v,92,156),base=kind==='mud'?[.33,.235,.15]:[.62,.355,.22];
  return {color:base.map(c=>clamp(c+(soft-.5)*.09*detail+(fine-.5)*.025*micro)),rough:wet?.22:.75,height:detail*(soft-.5)*.018,coat:wet?.65:0,emit:0,metal:0,transmission:0,material:wet?'clay-wet':'clay-fired',ior:1.48};
 }
 if(kind==='wood'){
  // A 10 cm plank is a physical period; fibers run along the circumference,
  // with a distinct seed per board, not the shape's vertical UV.
  const idx=Math.floor((y+1e-9)/boardM),band=mod(y/boardM,1),seam=level>=2?clamp((.035-Math.min(band,1-band))/.035):0,
  longitudinal=x/.65,warp=(noise(longitudinal,band,7,idx+51)-.5)*.11,grainV=band+warp,
  knotX=.24+.12*noise(idx*.13,0,8,54),knotY=.47,dx=mod(longitudinal+.5,1)-.5-knotX+.2,dy=band-knotY,
  knot=Math.exp(-(dx*dx*38+dy*dy*13)),phase=grainV*15+1.8*knot*Math.sin(Math.atan2(dy,dx)),
  fiber=Math.sin(TAU*phase),fine=Math.sin(TAU*(grainV*93+noise(longitudinal,band,15,idx+88)*.65)),pores=noise(longitudinal*.23,band,115,idx+115),
  splits=clamp((.10-Math.abs(Math.sin(TAU*(grainV*9+noise(longitudinal,band,12,idx+92)*.12))))*10)*clamp((noise(longitudinal,band,8,idx+42)-.53)*4),
  splinter=clamp((noise(longitudinal,band,128,idx+23)-.85)*6)*seam;
  const p=M.sample(recipe,.09+.045*Math.sin(TAU*grainV)+.026*fiber,mod(longitudinal,1)),base=level===1?[.49,.30,.15]:p.color;
  const tone=level>=3?.09*fiber+.032*fine+.04*(noise(longitudinal,band,8,idx+41)-.5)-.10*knot:0;
  const color=base.map((c,k)=>clamp(c+tone*(k===0?1:k===1?.8:.55)-seam*.20-splits*.055*detail));
  return {color,rough:clamp((finish==='oil'?.29:.72)+detail*(pores-.5)*.18+splits*.08,.12,.95),height:detail*(fiber*.00065-seam*.004-splits*.002+splinter*.0015)+micro*fine*.00028,coat:finish==='oil'&&level>=5?.35:0,emit:0,metal:0,transmission:0,material:'wood',ior:1.47,board:idx};
 }
 if(kind==='stone'){
  // Sample only interior of a single R17 stone (no dark mortar). Each face
  // band uses its own transform and the texture repeats in physical metres.
  const variant=seg.id%3,px=mod(x/.22+seg.id*.173,1),py=mod(localY/.20+seg.id*.117,1),
  patches=stonePatches(recipe),patch=patches[variant%patches.length],p=M.sample(recipe,patch.u+px*patch.w,patch.v+py*patch.w),n=noise(px,py,15,440+seg.id),fine=noise(px,py,95,461+seg.id),
  palette=[[.70,.69,.65],[.50,.48,.44],[.66,.59,.48]][variant],color=palette.map((c,k)=>clamp(.55*c+.45*p.color[k]+(n-.5)*.075*detail+(fine-.5)*.035*micro));
  return {color,rough:clamp(.83+(n-.5)*.17),height:detail*((n-.5)*.008)+(fine-.5)*.003*micro,coat:0,emit:0,metal:0,transmission:0,material:'stone-'+variant,ior:1.52};
 }
 if(kind==='fire'){
  const flame=seg.id===5||seg.id===3,edge=Math.min(seg.local,1-seg.local),a=noise(u,seg.local,10,270+seg.id),flow=seg.local+.14*Math.sin(TAU*(u*4+seg.local*.35)),
  fissure=clamp((.10-Math.abs(Math.sin(TAU*(flow*2+a*.2))))*10)*clamp(edge*9),hot=flame?clamp(.55+.35*a):fissure,
  color=flame?[1,.25+.48*hot,.035+.18*hot]:[.16+.55*hot,.105+.18*hot,.08+.03*hot];
  return {color,rough:flame?.30:.81,height:flame?0:detail*((a-.5)*.009-hot*.003),coat:0,emit:flame?1.5+hot:hot*(level>=5?1.8:.6),metal:0,transmission:flame?.25:0,material:flame?'flame':'magma',ior:1.1};
 }
 const type=seg.id===0||seg.id===3?'glass':seg.id===2?'water':'ice',n=noise(u,seg.local,12,620+seg.id),vein=clamp((.07-Math.abs(Math.sin(TAU*(u*6+seg.local*3+n*.3))))*14),wave=Math.sin(TAU*(seg.local*10+.4*Math.sin(u*TAU*5)));
 if(type==='glass')return {color:[.44,.79,.86],rough:.07,height:0,coat:.7,emit:0,metal:0,transmission:.91,material:type,ior:1.50};
 if(type==='water')return {color:[.09,.52,.73],rough:.12,height:detail*wave*.003,coat:.55,emit:0,metal:0,transmission:.86,material:type,ior:1.333};
 return {color:[.54+.26*vein,.78+.15*vein,.91+.07*vein],rough:.26+n*.24,height:detail*((n-.5)*.009-vein*.002),coat:.35,emit:0,metal:0,transmission:.48,material:type,ior:1.31};
}
function radius(M,recipe,kind,level,u,v,opts){const p=profiles[kind]||profiles.wood;let j=1;while(j<p.length-1&&p[j][0]<v)j++;let t=clamp((v-p[j-1][0])/(p[j][0]-p[j-1][0])),r=mix(p[j-1][1],p[j][1],t);const angle=TAU*(u-.5),a=Math.atan2(Math.sin(angle),Math.cos(angle)),ga=(x,y,sx,sy)=>Math.exp(-(((a-x)/sx)**2)-(((v-y)/sy)**2));
 if(level>=2){r+=.055*ga(0,.53,.19,.065)+.060*ga(0,.58,.18,.045)-.065*(ga(-.33,.60,.20,.028)+ga(.33,.60,.20,.028))-.048*ga(0,.48,.34,.019)+.04*ga(0,.67,.56,.025);r+=.022*Math.cos(angle*8)*Math.exp(-(((v-.26)/.06)**2));}
 if(level>=4){r+=.018*Math.cos(angle*12)*Math.exp(-(((v-.77)/.035)**2))+.018*Math.cos(angle*10)*Math.exp(-(((v-.12)/.025)**2));}
 if(kind==='fire')r*=1+.09*Math.sin(angle*5+v*8)*clamp((v-.75)*4);
 if(kind==='ice')r*=1+.075*Math.cos(angle*7+v*2);
 if(level>=8)r+=fields(M,recipe,kind,level,u,v,opts).height*.42;
 return Math.max(.008,r);
}
function mesh(M,recipe,kind,level,opts={}){const {s,r}=check(kind,level),physical=scaleOptions(opts),ys=rings(kind,r),verts=[],faces=[];for(let j=0;j<=r;j++)for(let k=0;k<=s;k++){const u=k/s,v=ys[j],a=TAU*(u-.5),rad=radius(M,recipe,kind,level,u,v,opts);verts.push({p:[Math.sin(a)*rad,v*2.6,Math.cos(a)*rad],u,v});}for(let j=0;j<r;j++)for(let k=0;k<s;k++){const a=j*(s+1)+k,b=a+1,c=a+s+1,d=c+1;faces.push([a,b,d],[a,d,c]);}
 // caps use a separate center vertex; no open ends
 for(const j of [0,r]){const c=verts.length;verts.push({p:[0,j/r*2.6,0],u:.5,v:j/r});for(let k=0;k<s;k++){const a=j*(s+1)+k;faces.push(j===0?[c,a+1,a]:[c,a,a+1]);}}
 const normals=verts.map(()=>[0,0,0]);for(const f of faces){const n=cross(sub(verts[f[1]].p,verts[f[0]].p),sub(verts[f[2]].p,verts[f[0]].p));for(const id of f)for(let k=0;k<3;k++)normals[id][k]+=n[k];}
 for(let j=0;j<=r;j++){let a=j*(s+1),b=a+s,n=normals[a].map((v,k)=>v+normals[b][k]);normals[a]=n;normals[b]=n.slice();}verts.forEach((v,k)=>v.n=unit(normals[k]));return {verts,faces,level,kind,physical,faceSurfaces:faces.map(f=>surface(kind,f.reduce((s,i)=>s+verts[i].v,0)/3).id),textureTarget:quality[level-1].tex};}
function tile(M,recipe,kind,level,{x=0,y=0,size=128,finish='oil',heightM=1,diameterM=.5,boardM=.1}={}){const resolution=check(kind,level).tex;if(!Number.isInteger(size)||size<1||size>256||!Number.isInteger(x)||!Number.isInteger(y)||x<0||y<0||x+size>resolution||y+size>resolution)throw Error('Tile fora do atlas virtual');const albedo=new Uint8ClampedArray(size*size*4),height=new Float32Array(size*size),roughness=new Float32Array(size*size);for(let j=0;j<size;j++)for(let k=0;k<size;k++){const f=fields(M,recipe,kind,level,(x+k+.5)/resolution,(y+j+.5)/resolution,{finish,heightM,diameterM,boardM}),i=j*size+k;albedo.set([...f.color.map(v=>Math.round(v*255)),255],i*4);height[i]=f.height;roughness[i]=f.rough;}return {resolution,albedo,height,roughness};}
function render(M,recipe,kind,level,{width=144,height=192,finish='oil',angle=0,zoom=1,targetY=1.29,heightM=1,diameterM=.5,boardM=.1,lightDirection=[-.85,.72,.65]}={}){const opts={finish,heightM,diameterM,boardM},q=mesh(M,recipe,kind,level,opts),data=new Uint8ClampedArray(width*height*4),depth=new Float32Array(width*height).fill(-Infinity),shadow=new Uint8Array(width*height),scale=height*.302*zoom,el=.11,ce=Math.cos(el),se=Math.sin(el),ca=Math.cos(angle),sa=Math.sin(angle),light=unit(lightDirection),view=unit([0,se,ce]),H=unit(light.map((v,k)=>v+view[k]));
 const rot=p=>[ca*p[0]+sa*p[2],p[1],-sa*p[0]+ca*p[2]],proj=p=>[width/2+p[0]*scale,height*.50-(p[1]*ce-p[2]*se-targetY)*scale,p[2]*ce+p[1]*se];
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){const k=(y*width+x)*4,t=y/height,glow=Math.max(0,1-Math.hypot((x-width*.5)/(width*.72),(y-height*.42)/(height*.82)));data.set([Math.round(16+14*glow+9*t),Math.round(24+16*glow+8*t),Math.round(34+20*glow+7*t),255],k);}
 function raster(a,b,c,fn){const area=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);if(Math.abs(area)<1e-8)return;for(let y=Math.max(0,Math.floor(Math.min(a[1],b[1],c[1])));y<=Math.min(height-1,Math.ceil(Math.max(a[1],b[1],c[1])));y++)for(let x=Math.max(0,Math.floor(Math.min(a[0],b[0],c[0])));x<=Math.min(width-1,Math.ceil(Math.max(a[0],b[0],c[0])));x++){const px=x+.5-a[0],py=y+.5-a[1],v=(px*(c[1]-a[1])-py*(c[0]-a[0]))/area,w=((b[0]-a[0])*py-(b[1]-a[1])*px)/area,u=1-v-w;if(u>=-1e-7&&v>=-1e-7&&w>=-1e-7)fn(y*width+x,u,v,w);}}
 const vv=q.verts.map(v=>({...v,world:rot(v.p),normal:rot(v.n)}));vv.forEach(v=>{v.screen=proj(v.world);const p=v.world;v.shadow=proj([p[0]-p[1]*light[0]/Math.max(.1,light[1]),0,p[2]-p[1]*light[2]/Math.max(.1,light[1])]);});
 if(zoom===1){for(const f of q.faces)raster(...f.map(k=>vv[k].shadow),(j)=>shadow[j]=1);for(let y=0;y<height;y++)for(let x=0;x<width;x++){let n=0;for(let a=-2;a<=2;a++)for(let b=-2;b<=2;b++)if(y+a>=0&&y+a<height&&x+b>=0&&x+b<width)n+=shadow[(y+a)*width+x+b];if(n)for(let k=0;k<3;k++)data[(y*width+x)*4+k]*=1-.48*n/25;}}
 for(const face of q.faces){const [A,B,C]=face.map(k=>vv[k]),Nf=unit(cross(sub(B.world,A.world),sub(C.world,A.world)));if(dot(Nf,view)<-.03)continue;
 raster(A.screen,B.screen,C.screen,(j,a,b,c)=>{const d=a*A.screen[2]+b*B.screen[2]+c*C.screen[2];if(d<=depth[j])return;depth[j]=d;const u=a*A.u+b*B.u+c*C.u,v=a*A.v+b*B.v+c*C.v,F=fields(M,recipe,kind,level,u,v,opts);let N=level<=2?Nf:unit(A.normal.map((n,k)=>a*n+b*B.normal[k]+c*C.normal[k]));
 if(level>=4){const e=Math.max(1/(level>=9?2048:512),.70/(scale*2.6)),du=(fields(M,recipe,kind,level,u+e,v,opts).height-fields(M,recipe,kind,level,u-e,v,opts).height)/(2*e),dv=(fields(M,recipe,kind,level,u,v+e,opts).height-fields(M,recipe,kind,level,u,v-e,opts).height)/(2*e),T=rot([Math.cos(TAU*(u-.5)),0,-Math.sin(TAU*(u-.5))]),V=[0,1,0];N=unit(N.map((n,k)=>n-clamp(du,-2,2)*.085*T[k]-clamp(dv,-2,2)*.085*V[k]));}
 const nl=Math.max(0,dot(N,light)),nv=Math.max(.001,dot(N,view)),nh=Math.max(0,dot(N,H)),fres=(1-nv)**5,rough=F.rough,spec=level>=5?Math.pow(nh,Math.max(3,2/(rough*rough)))*(.10+F.coat*.42):0,env=level>=7?.12*fres:0;
 let out=F.color.map((v,k)=>{let b=lin(v),light=(.24+nl*.88);if(level===1)light=.47+nl*.53;let c=b*(.12+nl*1.22)+spec*(k===2?.92:1)+env;if(kind==='fire')c+=F.emit*[.60,.21,.025][k];if(kind==='ice'){const bg=lin(data[j*4+k]/255),tr=F.transmission*(1-.55*fres);c=c*(1-tr)+bg*tr+[.09,.20,.30][k]*F.transmission*(.5+fres)+spec*.65;}return Math.round(clamp(srgb(Math.max(0,c)))*255);});data.set([...out,255],j*4);});}
 // Distinct volumetric-looking effects, depth-aware approximate compositing.
 function blend(x,y,c,a){x=Math.round(x);y=Math.round(y);if(x<0||x>=width||y<0||y>=height)return;const j=(y*width+x)*4;for(let k=0;k<3;k++)data[j+k]=Math.round(mix(data[j+k],c[k],clamp(a)));}
 if(kind==='fire'||kind==='ice'){const hash=n=>{const x=Math.sin(n*127.1+311.7)*43758.5453;return x-Math.floor(x);};
 for(let j=0;j<(level>=6?42:level>=3?22:10);j++){const h=hash(j+9),side=j%2?1:-1,yy=height*(.19+.62*h),xx=width*.5+side*scale*(.45+.31*hash(j+31)),color=kind==='fire'?[255,107+Math.round(90*h),30]:[166,220,241];
  if(kind==='fire'){const len=(level>=5?8:5)+hash(j+15)*12;for(let k=0;k<len;k++){const t=k/len,w=(1-t)*(2+hash(j+11)*3),cx=xx+Math.sin(t*4+j)*2;for(let z=-w;z<=w;z++)blend(cx+z,yy-k,color,(1-t)*.44*(1-Math.abs(z)/(w+1)));}if(level>=4)blend(xx+side*hash(j+71)*9,yy-len-6,[255,184,62],.9);}
  else if(h>.40){const r=3+hash(j+18)*7;for(let a=-r;a<=r;a++)for(let b=-r;b<=r;b++){const d=(a*a+b*b)/(r*r);if(d<1)blend(xx+a,yy+b,color,(1-d)*.075);}}
 }}
 return {width,height,pixels:data,triangles:q.faces.length,vertices:q.verts.length,textureTarget:q.textureTarget};}
function obj(q){if(!q?.verts||!q?.faces)throw Error('Malha inválida');const lines=['# PLAYER R18: malha e UV; mapas exportados separadamente'];for(const v of q.verts){const s=q.physical||scaleOptions();lines.push('v '+[v.p[0]*s.diameterM/1.3,v.p[1]*s.heightM/2.6,v.p[2]*s.diameterM/1.3].join(' '));}for(const v of q.verts)lines.push('vt '+(q.kind==='wood'?v.v+' '+v.u:v.u+' '+v.v));for(const v of q.verts){const s=q.physical||scaleOptions();lines.push('vn '+unit([v.n[0]*1.3/s.diameterM,v.n[1]*2.6/s.heightM,v.n[2]*1.3/s.diameterM]).join(' '));}let faceGroup=-1;for(const [j,f] of q.faces.entries()){const g=q.faceSurfaces?.[j]??0;if(g!==faceGroup){lines.push('g surface_'+g);faceGroup=g;}lines.push('f '+f.map(i=>[i+1,i+1,i+1].join('/')).join(' '));}return lines.join('\n')+'\n';}
const api={quality,fields,mesh,tile,render,obj,surface,scaleOptions,legacyFields,stonePatches,rings};if(typeof module==='object'&&module.exports)module.exports=api;else G.PlayerTotemLOD=api;
})(typeof globalThis!=='undefined'?globalThis:this);
