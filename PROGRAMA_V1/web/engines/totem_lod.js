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
const faceU=[0,.38,.44,.48,.5,.52,.56,.62,1],faceV=[0,.12,.25,.38,.46,.50,.54,.59,.64,.70,.82,1];
function semantic(u,v,cap=null){
 if(cap)return {name:cap,u,v};
 u=mod(u,1);v=clamp(v);
 if(v<.12)return {name:'base',u,v:v/.12};
 if(v<.25)return {name:'pedestal',u,v:(v-.12)/.13};
 if(v<.38)return {name:'waist',u,v:(v-.25)/.13};
 if(v>=.82)return {name:'crown',u,v:(v-.82)/.18};
 if(v>=.70)return {name:'hat',u,v:(v-.70)/.12};
 if(u<.38||u>=.62)return {name:'back_side',u,v:(v-.38)/.32};
 if(v>=.64)return {name:'forehead',u:(u-.38)/.24,v:(v-.64)/.06};
 if(v<.46)return {name:'chin',u:(u-.38)/.24,v:(v-.38)/.08};
 if(v<.50&&u>=.44&&u<.56)return {name:'mouth',u:(u-.44)/.12,v:(v-.46)/.04};
 if(v>=.50&&v<.59&&u>=.48&&u<.52)return {name:'nose',u:(u-.48)/.04,v:(v-.50)/.09};
 if(v>=.59&&v<.64&&((u>=.38&&u<.48)||(u>=.52&&u<.62)))return {name:u<.5?'eye_left':'eye_right',u:u<.5?(u-.38)/.10:(u-.52)/.10,v:(v-.59)/.05};
 return {name:u<.5?'cheek_left':'cheek_right',u:u<.5?(u-.38)/.12:(u-.5)/.12,v:(v-.46)/.18};
}
function partition(c,count){if(count<c.length-1)throw Error('Subdivisão insuficiente');const counts=c.slice(1).map((v,i)=>Math.max(1,Math.floor((v-c[i])*count)));while(counts.reduce((a,b)=>a+b,0)<count){let i=counts.map((n,j)=>(c[j+1]-c[j])*count-n).reduce((best,v,j,a)=>v>a[best]?j:best,0);counts[i]++;}while(counts.reduce((a,b)=>a+b,0)>count){let i=counts.map((n,j)=>n>1?n-(c[j+1]-c[j])*count:-Infinity).reduce((best,v,j,a)=>v>a[best]?j:best,0);counts[i]--;}const a=[c[0]];counts.forEach((n,i)=>{for(let j=1;j<=n;j++)a.push(j===n?c[i+1]:c[i]+(c[i+1]-c[i])*j/n);});return a;}
// Geometric bands use the actual generator profile, not guessed height bands.
// Angles are measured relative to the vertical axis in physical metres.
function inclinationBands(kind,opts={}){
 const p=profiles[kind]||profiles.wood,{heightM,diameterM}=scaleOptions(opts),out=[];
 for(let i=1;i<p.length;i++){const [a,r0]=p[i-1],[b,r1]=p[i],dy=(b-a)*heightM,dr=(r1-r0)*diameterM/1.3,angle=Math.atan2(dr,dy)*180/Math.PI,len=Math.hypot(dy,dr);
 const previous=out.at(-1);if(previous&&Math.abs(angle-previous.angle)<8&&Math.sign(angle)===Math.sign(previous.angle)){previous.end=b;previous.length+=len;previous.angle=Math.atan2((r1-previous.r0)*diameterM/1.3,(b-previous.start)*heightM)*180/Math.PI;}
 else out.push({id:out.length,start:a,end:b,angle,length:len,r0});}
 return out;
}
function inclination(kind,v,opts={}){const bands=opts.bands||inclinationBands(kind,opts);v=clamp(v);const b=bands.find(x=>v<x.end)||bands.at(-1);return {...b,local:clamp((v-b.start)/(b.end-b.start))};}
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
 const seg=surface(kind,v),region=semantic(u,v,opts.cap),x=u*Math.PI*diameterM,y=v*heightM,localY=(v-seg.start)*heightM,detail=Math.max(0,(level-3)/7),micro=Math.max(0,(level-6)/4);
 const noise=(a,b,n,seed)=>M.noise(mod(a,1),mod(b,1),n,seed);
 if(kind==='clay'||kind==='mud'){
  // Preserve approved optical character without plank lines or wood grain.
  const wet=kind==='mud'||finish==='oil',soft=noise(u,v,13,155),fine=noise(u,v,92,156),base=kind==='mud'?[.33,.235,.15]:[.62,.355,.22];
  return {color:base.map(c=>clamp(c+(soft-.5)*.09*detail+(fine-.5)*.025*micro)),rough:wet?.22:.75,height:detail*((noise(u,v,7,430)-.5)*.044+(noise(u,v,23,212)-.5)*.015+clamp((noise(u,v,11,219)-.57)*3)*.028),coat:wet?.65:0,emit:0,metal:0,transmission:0,material:kind==='mud'?'mud':wet?'clay-wet':'clay-fired',ior:1.48};
 }
 if(kind==='wood'&&opts.woodMode!=='planks'){
  const board=Math.floor((y+1e-9)/boardM),p=M.sample(recipe,.11+.027*noise(u,v,5,84),mod(v*.5+.25,1)),base=level===1?[.49,.30,.15]:p.color;
  if(opts.cap){const r=clamp(opts.capRadius??0),ring=Math.sin(TAU*(r*12+.11*noise(u,v,5,21))),tone=level>=3?.067*ring:0;return {color:base.map((c,k)=>clamp(c+tone*(1-k*.2))),rough:finish==='oil'?.29:.72,height:detail*ring*.0006,coat:finish==='oil'?.32:0,emit:0,metal:0,transmission:0,material:'wood-endgrain',ior:1.47,board};}
  const band=inclination(kind,v,opts),assembled=opts.woodMode==='assembled',seed=assembled?37+band.id*31:37,
  localV=assembled?band.local*band.length/heightM:v,
  // Slope-local tangent mapping. Separate cut pieces have phase/rotation
  // differences, while a true one-piece trunk retains a continuous grain.
  a=u+(noise(u,localV,5,seed)-.5)*.008+(assembled?band.id*.071:0),
  axis=a+(assembled?Math.sin(band.angle*Math.PI/180)*localV*.20:0),
  grain=Math.sin(TAU*(axis*31+noise(u,localV,5,seed)*.18)),fine=Math.sin(TAU*(axis*107+noise(u,localV,8,seed+1)*.25)),
  broad=noise(u,localV,7,seed+2),dark=clamp((noise(u,localV,9,seed+3)-.73)*3),crack=clamp((.07-Math.abs(Math.sin(TAU*(axis*43))))*14)*clamp((noise(u,localV,12,seed+4)-.69)*4),
  tone=level>=3?.016*grain+.007*fine+.035*(broad-.5)-.019*dark+(assembled?.012*Math.sin(band.id*2.4):0):0;
  return {color:base.map((c,k)=>clamp(c+tone*(1-k*.2))),rough:clamp((finish==='oil'?.29:.72)+detail*(broad-.5)*.13,.12,.94),height:detail*(grain*.00014-crack*.00065)+micro*fine*.00008,coat:finish==='oil'&&level>=5?.35:0,emit:0,metal:0,transmission:0,material:'wood-longitudinal',ior:1.47,board,band:band.id,angle:band.angle};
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
  const facial=['forehead','chin','mouth','nose','eye_left','eye_right','cheek_left','cheek_right'].includes(region.name);
  const a=noise(region.u,region.v,11,270+seg.id),flow=region.v+.12*Math.sin(TAU*(region.u*3+region.v*.35)),edge=Math.min(region.u,1-region.u,region.v,1-region.v),fissure=clamp((.065-Math.abs(Math.sin(TAU*(flow*2+a*.28))))*16)*clamp(edge*12),hot=facial?fissure*(region.name.startsWith('eye')?.8:.38):fissure;
  return {color:[.18+.43*hot,.105+.13*hot,.08+.025*hot],rough:.82,height:detail*((a-.5)*.006-hot*.0018),coat:0,emit:region.name==='crown'?.20:hot*(level>=5?1.35:.55),metal:0,transmission:0,material:'magma',ior:1.52,region:region.name};
 }
 const type=v<.12||v>=.70&&v<.82?'glass':v>=.12&&v<.38?'water':'ice',n=noise(region.u,region.v,12,620+seg.id),cloud=noise(u,v,11,621),vein=clamp((.07-Math.abs(Math.sin(TAU*(region.u*6+region.v*3+n*.3))))*14),wave=Math.sin(TAU*(region.v*10+.4*Math.sin(u*TAU*5)));
 if(type==='glass')return {color:[.72,.89,.92],rough:.045,height:0,coat:.65,emit:0,metal:0,transmission:.89,material:type,ior:1.50,region:region.name};
 if(type==='water')return {color:[.45,.82,.91],rough:.075,height:detail*wave*.0012,coat:.40,emit:0,metal:0,transmission:.97,material:type,ior:1.333,region:region.name};
 const frost=clamp((cloud-.46)*1.35+vein*.20),white=.43+frost*.38;
 return {color:[white*.87,white*.96,Math.min(1,white*1.05)],rough:.22+frost*.28,height:detail*((n-.5)*.007-vein*.002),coat:.20,emit:0,metal:0,transmission:.48*(1-frost*.8),material:type,ior:1.31,region:region.name};

}
function radius(M,recipe,kind,level,u,v,opts){const p=profiles[kind]||profiles.wood;let j=1;while(j<p.length-1&&p[j][0]<v)j++;let t=clamp((v-p[j-1][0])/(p[j][0]-p[j-1][0])),r=mix(p[j-1][1],p[j][1],t);const angle=TAU*(u-.5),a=Math.atan2(Math.sin(angle),Math.cos(angle)),ga=(x,y,sx,sy)=>Math.exp(-(((a-x)/sx)**2)-(((v-y)/sy)**2));
 if(level>=2){r+=.055*ga(0,.53,.19,.065)+.060*ga(0,.58,.18,.045)-.065*(ga(-.33,.60,.20,.028)+ga(.33,.60,.20,.028))-.048*ga(0,.48,.34,.019)+.04*ga(0,.67,.56,.025);r+=.022*Math.cos(angle*8)*Math.exp(-(((v-.26)/.06)**2));}
 if(level>=4){r+=.018*Math.cos(angle*12)*Math.exp(-(((v-.77)/.035)**2))+.018*Math.cos(angle*10)*Math.exp(-(((v-.12)/.025)**2));}
 if(kind==='fire')r*=1+.09*Math.sin(angle*5+v*8)*clamp((v-.75)*4);
 if(kind==='ice')r*=1+.075*Math.cos(angle*7+v*2);
 if(level>=8)r+=fields(M,recipe,kind,level,u,v,opts).height*((kind==='clay'||kind==='mud')?.80:.42);
 return Math.max(.008,r);
}
function mesh(M,recipe,kind,level,opts={}){const {s,r}=check(kind,level),physical=scaleOptions(opts),bands=inclinationBands(kind,opts),cutsY=[...new Set([...(cuts[kind]||cuts.wood),...faceV,...bands.flatMap(b=>[b.start,b.end])])].sort((a,b)=>a-b),ys=level>=4?partition(cutsY,r):rings(kind,r),xs=level>=4?partition(faceU,s):Array.from({length:s+1},(_,k)=>k/s),verts=[],faces=[];for(let j=0;j<=r;j++)for(let k=0;k<=s;k++){const u=xs[k],v=ys[j],a=TAU*(u-.5),rad=radius(M,recipe,kind,level,u,v,{...opts,bands});verts.push({p:[Math.sin(a)*rad,v*2.6,Math.cos(a)*rad],u,v});}for(let j=0;j<r;j++)for(let k=0;k<s;k++){const a=j*(s+1)+k,b=a+1,c=a+s+1,d=c+1;faces.push([a,b,d],[a,d,c]);}
 // caps use a separate center vertex; no open ends
 for(const j of [0,r]){const cap=j===0?'ground_cap':'top_cap',c=verts.length;verts.push({p:[0,j/r*2.6,0],u:.5,v:j/r,cap,capUV:[.5,.5]});for(let k=0;k<=s;k++){const a=verts[j*(s+1)+k],rad=Math.hypot(a.p[0],a.p[2])||1;verts.push({...a,p:a.p.slice(),cap,capUV:[.5+a.p[0]/rad*.5,.5+a.p[2]/rad*.5]});}for(let k=0;k<s;k++){const a=c+1+k;faces.push(j===0?[c,a+1,a]:[c,a,a+1]);}}
 const normals=verts.map(()=>[0,0,0]);for(const f of faces){const n=cross(sub(verts[f[1]].p,verts[f[0]].p),sub(verts[f[2]].p,verts[f[0]].p));for(const id of f)for(let k=0;k<3;k++)normals[id][k]+=n[k];}
 for(let j=0;j<=r;j++){let a=j*(s+1),b=a+s,n=normals[a].map((v,k)=>v+normals[b][k]);normals[a]=n;normals[b]=n.slice();}verts.forEach((v,k)=>v.n=unit(normals[k]));return {verts,faces,level,kind,physical,faceSurfaces:faces.map(f=>surface(kind,f.reduce((s,i)=>s+verts[i].v,0)/3).id),faceRegions:faces.map(f=>semantic(f.reduce((s,i)=>s+verts[i].u,0)/3,f.reduce((s,i)=>s+verts[i].v,0)/3,verts[f[0]].cap).name),faceBands:faces.map(f=>verts[f[0]].cap||inclination(kind,f.reduce((s,i)=>s+verts[i].v,0)/3,{bands}).id),bands,textureTarget:quality[level-1].tex};}
function tile(M,recipe,kind,level,{x=0,y=0,size=128,finish='oil',heightM=1,diameterM=.5,boardM=.1,woodMode='log'}={}){const resolution=check(kind,level).tex;if(!Number.isInteger(size)||size<1||size>256||!Number.isInteger(x)||!Number.isInteger(y)||x<0||y<0||x+size>resolution||y+size>resolution)throw Error('Tile fora do atlas virtual');const albedo=new Uint8ClampedArray(size*size*4),height=new Float32Array(size*size),roughness=new Float32Array(size*size);for(let j=0;j<size;j++)for(let k=0;k<size;k++){const f=fields(M,recipe,kind,level,(x+k+.5)/resolution,(y+j+.5)/resolution,{finish,heightM,diameterM,boardM,woodMode}),i=j*size+k;albedo.set([...f.color.map(v=>Math.round(v*255)),255],i*4);height[i]=f.height;roughness[i]=f.rough;}return {resolution,albedo,height,roughness};}
function render(M,recipe,kind,level,{width=144,height=192,finish='oil',angle=0,zoom=1,targetY=1.29,heightM=1,diameterM=.5,boardM=.1,lightDirection=[-.85,.72,.65],woodMode='log',time=0,transmissionTest=false,showRegions=false,showInclination=false}={}){const opts={finish,heightM,diameterM,boardM,woodMode,bands:inclinationBands(kind,{heightM,diameterM,boardM})},q=mesh(M,recipe,kind,level,opts),data=new Uint8ClampedArray(width*height*4),depth=new Float32Array(width*height).fill(-Infinity),shadow=new Uint8Array(width*height),scale=height*(kind==='fire'&&zoom===1?.245:.302)*zoom,el=.11,ce=Math.cos(el),se=Math.sin(el),ca=Math.cos(angle),sa=Math.sin(angle),light=unit(lightDirection),view=unit([0,se,ce]),H=unit(light.map((v,k)=>v+view[k]));
 const ratio=diameterM/(.5*heightM),rot=p=>[ratio*(ca*p[0]+sa*p[2]),p[1],ratio*(-sa*p[0]+ca*p[2])],proj=p=>[width/2+p[0]*scale,height*(kind==='fire'&&zoom===1?.62:.50)-(p[1]*ce-p[2]*se-targetY)*scale,p[2]*ce+p[1]*se];
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){const k=(y*width+x)*4,t=y/height,glow=Math.max(0,1-Math.hypot((x-width*.5)/(width*.72),(y-height*.42)/(height*.82)));data.set([Math.round(16+14*glow+9*t),Math.round(24+16*glow+8*t),Math.round(34+20*glow+7*t),255],k);}
 if(kind==='ice'&&transmissionTest){for(let y=0;y<height;y++)for(let x=0;x<width;x++)if((x%28<3||y%28<3)&&y<height*.88){const j=(y*width+x)*4;data[j]=65;data[j+1]=98;data[j+2]=113;}}
 const materialMask=new Uint8Array(width*height),effectMask=new Uint8Array(width*height),background=new Uint8ClampedArray(data),regionNames=['base','pedestal','waist','chin','mouth','nose','cheek_left','cheek_right','eye_left','eye_right','forehead','hat','crown','back_side','top_cap','ground_cap'];
 function raster(a,b,c,fn){const area=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);if(Math.abs(area)<1e-8)return;for(let y=Math.max(0,Math.floor(Math.min(a[1],b[1],c[1])));y<=Math.min(height-1,Math.ceil(Math.max(a[1],b[1],c[1])));y++)for(let x=Math.max(0,Math.floor(Math.min(a[0],b[0],c[0])));x<=Math.min(width-1,Math.ceil(Math.max(a[0],b[0],c[0])));x++){const px=x+.5-a[0],py=y+.5-a[1],v=(px*(c[1]-a[1])-py*(c[0]-a[0]))/area,w=((b[0]-a[0])*py-(b[1]-a[1])*px)/area,u=1-v-w;if(u>=-1e-7&&v>=-1e-7&&w>=-1e-7)fn(y*width+x,u,v,w);}}
 const vv=q.verts.map(v=>({...v,world:rot(v.p),normal:unit([ (ca*v.n[0]+sa*v.n[2])/ratio,v.n[1],(-sa*v.n[0]+ca*v.n[2])/ratio])}));vv.forEach(v=>{v.screen=proj(v.world);const p=v.world;v.shadow=proj([p[0]-p[1]*light[0]/Math.max(.1,light[1]),0,p[2]-p[1]*light[2]/Math.max(.1,light[1])]);});
 if(zoom===1){for(const f of q.faces)raster(...f.map(k=>vv[k].shadow),(j)=>shadow[j]=1);for(let y=0;y<height;y++)for(let x=0;x<width;x++){let n=0;for(let a=-2;a<=2;a++)for(let b=-2;b<=2;b++)if(y+a>=0&&y+a<height&&x+b>=0&&x+b<width)n+=shadow[(y+a)*width+x+b];if(n)for(let k=0;k<3;k++)data[(y*width+x)*4+k]*=1-.48*n/25;}}
 for(const face of q.faces){const [A,B,C]=face.map(k=>vv[k]),Nf=unit(cross(sub(B.world,A.world),sub(C.world,A.world)));if(dot(Nf,view)<-.03)continue;
 raster(A.screen,B.screen,C.screen,(j,a,b,c)=>{const d=a*A.screen[2]+b*B.screen[2]+c*C.screen[2];if(d<=depth[j])return;depth[j]=d;const u=a*A.u+b*B.u+c*C.u,v=a*A.v+b*B.v+c*C.v,cap=A.cap,capRadius=cap?Math.hypot(a*A.capUV[0]+b*B.capUV[0]+c*C.capUV[0]-.5,a*A.capUV[1]+b*B.capUV[1]+c*C.capUV[1]-.5)*2:0,F=fields(M,recipe,kind,level,u,v,{...opts,cap,capRadius});materialMask[j]=F.material==='water'?1:F.material==='glass'?2:F.material==='ice'?3:4;let N=level<=2?Nf:unit(A.normal.map((n,k)=>a*n+b*B.normal[k]+c*C.normal[k]));
 if(level>=4&&!cap){const e=Math.max(1/(level>=9?2048:512),.70/(scale*2.6)),du=(fields(M,recipe,kind,level,u+e,v,opts).height-fields(M,recipe,kind,level,u-e,v,opts).height)/(2*e),dv=(fields(M,recipe,kind,level,u,v+e,opts).height-fields(M,recipe,kind,level,u,v-e,opts).height)/(2*e),T=rot([Math.cos(TAU*(u-.5)),0,-Math.sin(TAU*(u-.5))]),V=[0,1,0];N=unit(N.map((n,k)=>n-clamp(du,-2,2)*.085*T[k]-clamp(dv,-2,2)*.085*V[k]));}
 const nl=Math.max(0,dot(N,light)),nv=Math.max(.001,dot(N,view)),nh=Math.max(0,dot(N,H)),fres=(1-nv)**5,rough=F.rough,spec=level>=5?Math.pow(nh,Math.max(3,2/(rough*rough)))*(.10+F.coat*.42):0,env=level>=7?.12*fres:0;
 let out=F.color.map((v,k)=>{let b=lin(v),light=(.24+nl*.88);if(level===1)light=.47+nl*.53;let c=b*(.12+nl*1.22)+spec*(k===2?.92:1)+env;if(kind==='fire')c+=F.emit*[.60,.21,.025][k];if(kind==='ice'){const px=j%width,py=Math.floor(j/width),offset=(F.ior-1)*scale*.19,bx=Math.round(clamp(px-N[0]*offset,0,width-1)),by=Math.round(clamp(py+N[1]*offset,0,height-1)),bg=lin(background[(by*width+bx)*4+k]/255),tr=F.transmission*(1-.68*fres);c=c*(1-tr)+bg*tr+[.018,.036,.045][k]*F.transmission+spec*.85+fres*(F.material==='glass'?.15:.065);}return Math.round(clamp(srgb(Math.max(0,c)))*255);});if(showRegions||showInclination){const i=showInclination?(cap?(cap==='top_cap'?23:24):inclination(kind,v,opts).id):regionNames.indexOf(semantic(u,v,cap).name),col=[.25+.55*((i*7)%13)/12,.25+.55*((i*11+2)%17)/16,.25+.55*((i*5+3)%11)/10];out=col.map(x=>Math.round(x*255*(.55+.45*nl)));}data.set([...out,255],j*4);});}
 // Distinct volumetric-looking effects, depth-aware approximate compositing.
 function blend(x,y,c,a){x=Math.round(x);y=Math.round(y);if(x<0||x>=width||y<0||y>=height)return;const j=(y*width+x)*4;for(let k=0;k<3;k++)data[j+k]=Math.round(mix(data[j+k],c[k],clamp(a)));}
 const hash=n=>{const x=Math.sin(n*127.1+311.7)*43758.5453;return x-Math.floor(x);};
 // Camera-independent vertical rise and descent are projected from world y.
 if(!showRegions&&!showInclination&&kind==='fire'){
  const top=proj([0,2.6,0]),bottom=proj([0,0,0]),bodyH=bottom[1]-top[1],
  D=2*Math.max(...profiles.fire.map(p=>p[1]))*ratio*scale;
  function flame(cx,cy,len,wide,seed,power,side=0){if(len<1||wide<.2)return;for(let yy=Math.max(0,Math.floor(cy-len));yy<=Math.min(height-1,Math.ceil(cy));yy++){
   const t=clamp((cy-yy)/len),bend=side*wide*.28*Math.sin(Math.PI*t)+wide*.13*Math.sin(t*8+seed+time*2)*t,
   w=wide*(.64+.48*Math.sin(Math.PI*t))*Math.pow(1-t,.60);
   for(let xx=Math.max(0,Math.floor(cx+bend-w*1.5));xx<=Math.min(width-1,Math.ceil(cx+bend+w*1.5));xx++){
    const j=yy*width+xx;if(materialMask[j]&&t>.08)continue;
    const d=Math.abs(xx-cx-bend)/Math.max(.5,w),n=M.noise(mod(xx/width,1),mod(yy/height+time*.028,1),level>=6?34:12,seed+90),
    fil=M.noise(mod(xx/width,1),mod(yy/height+time*.035,1),level>=8?85:22,seed+37),
    density=clamp((1-d)*1.6+(n-.5)*.42+(fil-.5)*.17)*Math.pow(1-t,.22)*power;
    if(density<=.015)continue;const hot=clamp((1-d)*.74+(1-t)*.22+fil*.12);
    blend(xx,yy,[255,Math.round(65+175*hot),Math.round(10+155*hot**3)],density);effectMask[j]=1;
   }}}
  // Symmetric emitter envelope about the axis; central tongue plus paired
  // tongues taper into a curved tip. Diameter and height are both constraints.
  const crown=proj([0,2.48,0]),L=Math.min(bodyH*.34,D*1.08,crown[1]-3),W=D*.22;
  flame(crown[0],crown[1],L,W,7,.97,0);
  for(const side of [-1,1])for(let k=0;k<(level>=6?3:2);k++)flame(crown[0]+side*D*(.10+.067*k),crown[1]+D*.025*k,L*(.88-.14*k),W*(.63-.11*k),15+k,.85,side);
  for(const side of [-1,1])for(let k=0;k<(level>=6?6:3);k++){const v=.10+.70*(k+.5)/(level>=6?6:3),y=proj([0,v*2.6,0])[1],rad=radius(M,recipe,'fire',level,side===1?.75:.25,v,opts)*ratio*scale;flame(top[0]+side*(rad+D*.025),y,Math.min(bodyH*(.035+.10*v),D*(.14+.16*v)),D*(.025+.035*v),35+k,.68,side);}
  if(level>=4)for(let k=0;k<30;k++){const t=mod(hash(k+33)+time*.25,1),x=Math.round(crown[0]+(hash(k+61)-.5)*D*(.55+.4*t)),y=Math.round(crown[1]-t*L*1.12);if(x>=0&&x<width&&y>=0&&y<height&&!materialMask[y*width+x]){blend(x,y,[255,177,60],.48+.36*(1-t));effectMask[y*width+x]=1;}}
 }else if(!showRegions&&!showInclination&&kind==='ice'){
  const optical=new Uint8ClampedArray(data);
  // Sphere-normal approximation: thin refractive rim, distorted interior
  // and specular highlight from the same scene light, not a flat circle.
  for(let k=0;k<(level>=6?5:2);k++){const t=mod(hash(k+4)+time*.24,1),v=.14+.21*t,p=proj([(hash(k+22)-.5)*.48*ratio,v*2.6,.36*ratio]),r=Math.max(1.35,scale*ratio*(.022+.023*hash(k+50)));
   for(let yy=-Math.ceil(r);yy<=r;yy++)for(let xx=-Math.ceil(r);xx<=r;xx++){const px=Math.round(p[0]+xx),py=Math.round(p[1]+yy);if(px<0||py<0||px>=width||py>=height)continue;const j=py*width+px;if(materialMask[j]!==1)continue;
   const nx=(px+.5-p[0])/r,ny=-(py+.5-p[1])/r,d=nx*nx+ny*ny;if(d>1)continue;
   const nz=Math.sqrt(1-d),fres=.025+.72*(1-nz)**4,spec=Math.max(0,dot([nx,ny,nz],H))**34,
   bx=Math.round(clamp(px+nx*r*.48,0,width-1)),by=Math.round(clamp(py-ny*r*.48,0,height-1)),bj=(materialMask[by*width+bx]===1?by*width+bx:j)*4;
   const edge=clamp((1-d)*r*2),col=[0,1,2].map(c=>clamp(optical[bj+c]*(1-fres)+(c===0?153:c===1?201:223)*fres+spec*118,0,255));blend(px,py,col,edge*.88);effectMask[j]=2;
  }}
  // Mist descends from only frozen surfaces. Reject glass/water and
  // their immediate silhouette neighbourhood to keep optical zones clean.
  function nearClear(x,y){for(let a=-2;a<=2;a++)for(let b=-2;b<=2;b++){let xx=x+a,yy=y+b;if(xx>=0&&xx<width&&yy>=0&&yy<height){const t=materialMask[yy*width+xx];if(t===1||t===2)return true;}}return false;}
  for(const side of [-1,1])for(let k=0;k<(level>=6?16:7);k++){const t=mod(hash(k+2)+time*.13,1),origin=k%3===0?.97:.67-.16*hash(k+17),v=origin-.17*t,rad=radius(M,recipe,'ice',level,side===1?.75:.25,origin,opts)*ratio,p=proj([side*(rad+ratio*(.05+.09*t)),v*2.6,.20*ratio]),r=scale*ratio*(.035+.065*t);
   for(let yy=-Math.ceil(r);yy<=r;yy++)for(let xx=-Math.ceil(r);xx<=r;xx++){const d=(xx*xx+yy*yy)/(r*r);if(d>=1)continue;const px=Math.round(p[0]+xx),py=Math.round(p[1]+yy);if(px<0||px>=width||py<0||py>=height||nearClear(px,py))continue;const j=py*width+px,mat=materialMask[j];if(mat!==0&&mat!==3)continue;const n=M.noise(mod(px/width,1),mod(py/height-time*.015,1),24,62),alpha=(1-d)**2*.15*(1-t)*(.6+.4*n);if(alpha>.003){blend(px,py,[180,211,231],alpha);effectMask[j]=3;}}
  }
 }

 return {width,height,pixels:data,triangles:q.faces.length,vertices:q.verts.length,textureTarget:q.textureTarget,materialMask,effectMask};}
function obj(q){if(!q?.verts||!q?.faces)throw Error('Malha inválida');const lines=['# PLAYER R18: malha e UV; mapas exportados separadamente'];for(const v of q.verts){const s=q.physical||scaleOptions();lines.push('v '+[v.p[0]*s.diameterM/1.3,v.p[1]*s.heightM/2.6,v.p[2]*s.diameterM/1.3].join(' '));}for(const v of q.verts)lines.push('vt '+(v.capUV?v.capUV.join(' '):v.u+' '+v.v));for(const v of q.verts){const s=q.physical||scaleOptions();lines.push('vn '+unit([v.n[0]*1.3/s.diameterM,v.n[1]*2.6/s.heightM,v.n[2]*1.3/s.diameterM]).join(' '));}let faceGroup=-1;for(const [j,f] of q.faces.entries()){const g=(q.faceSurfaces?.[j]??0)+'_'+(q.faceRegions?.[j]||'body')+'_incl_'+(q.faceBands?.[j]??0);if(g!==faceGroup){lines.push('g surface_'+g);faceGroup=g;}lines.push('f '+f.map(i=>[i+1,i+1,i+1].join('/')).join(' '));}return lines.join('\n')+'\n';}
const api={quality,fields,mesh,tile,render,obj,surface,scaleOptions,legacyFields,stonePatches,rings,semantic,partition,inclinationBands,inclination};if(typeof module==='object'&&module.exports)module.exports=api;else G.PlayerTotemLOD=api;
})(typeof globalThis!=='undefined'?globalThis:this);
