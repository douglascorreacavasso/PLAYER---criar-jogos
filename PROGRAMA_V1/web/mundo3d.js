'use strict';
(function(G){
const W=G.PlayerWorld3D,Light=G.PlayerSceneLight,M=G.PlayerTexture,Optics=G.PlayerSceneOptics,cache=new Map();let budget=12;
const vec=(a,b)=>a.map((v,k)=>v-b[k]),unit=v=>{const l=Math.hypot(...v);return v.map(x=>x/l);};
function texture(recipe,c,time){const t=recipe.voxel?.physical&&['water','lava'].includes(recipe.voxel.id)?Math.floor(time*4)/4:0,key=JSON.stringify([recipe,c,t]);if(cache.has(key))return cache.get(key);if(budget<=0)return null;budget--;if(cache.size>=192)cache.delete(cache.keys().next().value);const n=32,cv=document.createElement('canvas');cv.width=cv.height=n;cv.getContext('2d').putImageData(new ImageData(Light.render(M,recipe,c,n,t),n,n),0,0);cache.set(key,cv);return cv;}
function draw(canvas,world,{body=null,removed=[],selected=-1,follow=false,time=0,orientation={}}={}){
 budget=12;const cx=canvas.getContext('2d'),cw=canvas.width,ch=canvas.height,objs=world.objetos||[],all=objs.flatMap(o=>[W.box(o).min,W.box(o).max]);
 let center=[0,0,0],scale=32;if(follow&&body)center=body.min.map((v,k)=>(v+body.max[k])/2);else if(all.length){const lo=[0,1,2].map(k=>Math.min(...all.map(v=>v[k]))),hi=[0,1,2].map(k=>Math.max(...all.map(v=>v[k])));center=lo.map((v,k)=>(v+hi[k])/2);scale=Math.min(55,Math.min(cw,ch)*.75/Math.max(1,...hi.map((v,k)=>v-lo[k])));}
 const cam=W.camera(orientation);
 if(cam.mode==='orbit'){if(cam.target)center=cam.target;scale*=cam.zoom;}
 const project=p=>{const [x,y,z]=cam.transform(p.map((v,k)=>v-center[k]));return cam.mode==='orbit'?[cw*(.5+cam.pan[0])+scale*x,ch*(.5+cam.pan[1])-scale*y]:[cw/2+scale*(x-.62*z),ch/2-scale*(y-.35*x-.45*z)];};
 cx.fillStyle=world.ceu||'#2a3350';cx.fillRect(0,0,cw,ch);const faces=[],scene=Light&&M&&(world.appearance||objs.some(o=>o.material||o.faceMaterials))?Light.normalize(world.appearance):null,boxes=scene?objs.flatMap((o,i)=>W.solid(o)?[{...W.box(o),i,color:o.material?.color||o.cor}]:[]):[];
 function add(a,color,id,object){for(const f of W.visibleFaces(a,object,orientation))faces.push({...f,color,id});}
 objs.forEach((o,i)=>{if(removed.includes(i)||o.t==='inicio'&&follow)return;add(W.box(o),o.cor||'#a5b3bc',i,o);});if(body)add(body,'#55e6dd',-2);
 faces.sort((a,b)=>a.depth-b.depth);canvas.__faces=faces.filter(f=>f.id>=0).map(f=>({id:f.id,pts:f.ps.map(project)}));for(const f of faces){cx.beginPath();f.ps.forEach((p,i)=>{const q=project(p);i?cx.lineTo(...q):cx.moveTo(...q);});cx.closePath();const n=parseInt(f.color.slice(1),16);cx.fillStyle='rgb('+[16,8,0].map(k=>Math.round(((n>>k)&255)*f.shade)).join(',')+')';if(!scene||!f.material)cx.fill();
 if(scene&&f.normal){const mid=[0,1,2].map(k=>f.ps.reduce((s,p)=>s+p[k],0)/4),u=unit(vec(f.ps[1],f.ps[0])),v=unit(vec(f.ps[3],f.ps[0])),recipe=f.material?M.normalize(f.material):M.normalize({...M.preset('stone',scene.level),color:f.color,rough:.8,metal:0}),c=Light.context(scene,mid,f.normal,u,v,boxes.filter(b=>b.i!==f.id),recipe.level>=7?Optics:null,recipe.rough,cam.view);
 const pts=f.ps.map(project);cx.save();cx.clip();
 if(f.material){const img=texture(recipe,c,time),a=pts[0],b=pts[1],d=pts[3];if(img){cx.setTransform((b[0]-a[0])/img.width,(b[1]-a[1])/img.width,(d[0]-a[0])/img.height,(d[1]-a[1])/img.height,a[0],a[1]);cx.drawImage(img,0,0);}else{cx.fillStyle=recipe.color;cx.fill();}cx.restore();}else{const sample={color:[1,3,5].map(i=>parseInt(recipe.color.slice(i,i+2),16)/255),metal:recipe.metal,rough:recipe.rough,ao:1};cx.fillStyle='rgb('+Light.shade(sample,[0,0,1],c,recipe.level).map(x=>Math.round(x*255)).join(',')+')';cx.fill();cx.restore();}
 const fog=Light.fog(scene,Math.hypot(...vec(mid,center)));if(fog){cx.save();cx.globalAlpha=fog;cx.fillStyle=scene.fogColor;cx.fill();cx.restore();}
 }cx.strokeStyle=f.id===selected?'#ffdc79':'rgba(0,0,0,.35)';cx.lineWidth=f.id===selected?2:1;cx.stroke();}
 if(scene){for(const q of Light.particles(scene,time,center)){if(Optics&&scene.level>=7&&!Optics.visible(q.p,cam.view,boxes))continue;const [x,y]=project(q.p);cx.save();cx.globalAlpha=q.alpha;cx.fillStyle=scene.pointColor;cx.beginPath();cx.arc(x,y,q.size,0,Math.PI*2);cx.fill();cx.restore();}}
}
function jogar(area,p,{aoFim}={}){
 const game=W.create(p),state=game.state,canvas=document.createElement('canvas'),hud=document.createElement('p'),keys={},map={ArrowLeft:'esq',a:'esq',ArrowRight:'dir',d:'dir',ArrowUp:'cima',w:'cima',ArrowDown:'baixo',s:'baixo',' ':'pulo'};
 canvas.width=960;canvas.height=540;canvas.id='teste-canvas';canvas.tabIndex=0;canvas.style.maxWidth='100%';canvas.style.maxHeight='75vh';area.append(hud,canvas);
 let stopped=false,raf=null,last=null,acc=0,reported=false;
 const press=(k,v)=>{keys[k]=v;},key=(e,v)=>{const k=map[e.key]||map[String(e.key).toLowerCase()];if(k){e.preventDefault();press(k,v);}},down=e=>key(e,true),up=e=>key(e,false),blur=()=>{for(const k of Object.keys(keys))keys[k]=false;};
 canvas.addEventListener('keydown',down);canvas.addEventListener('keyup',up);canvas.addEventListener('blur',blur);
 function tick(now){if(stopped)return;if(last!==null)acc+=Math.min(.1,Math.max(0,(now-last)/1000));last=now;let n=0;while(acc>=1/60&&n++<6){game.step(keys);acc-=1/60;}draw(canvas,game.world,{body:state.body,removed:state.removed,follow:true,time:state.t});hud.textContent='Vidas '+state.vidas+' · moedas '+state.moedas+' · '+state.t.toFixed(1)+' s · WASD/setas, espaço para pular'+(state.pausa?' · pausado':'')+(state.fim?' · '+(state.fim.venceu?'Vitória':'Fim: '+state.fim.motivo):'');if(state.fim&&!reported){reported=true;if(aoFim)aoFim(state.fim);}raf=requestAnimationFrame(tick);}
 raf=requestAnimationFrame(tick);canvas.focus();
 return {estado:state,pressionar:press,parar(){if(stopped)return;stopped=true;if(raf!==null)cancelAnimationFrame(raf);canvas.removeEventListener('keydown',down);canvas.removeEventListener('keyup',up);canvas.removeEventListener('blur',blur);blur();}};
}
G.Mundo3D={jogar,draw};
})(window);
