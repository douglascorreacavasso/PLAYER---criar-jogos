'use strict';
(function(G){
const W=G.PlayerWorld3D;
function draw(canvas,world,{body=null,removed=[],selected=-1,follow=false}={}){
 const cx=canvas.getContext('2d'),cw=canvas.width,ch=canvas.height,objs=world.objetos||[],all=objs.flatMap(o=>[W.box(o).min,W.box(o).max]);
 let center=[0,0,0],scale=32;if(follow&&body)center=body.min.map((v,k)=>(v+body.max[k])/2);else if(all.length){const lo=[0,1,2].map(k=>Math.min(...all.map(v=>v[k]))),hi=[0,1,2].map(k=>Math.max(...all.map(v=>v[k])));center=lo.map((v,k)=>(v+hi[k])/2);scale=Math.min(55,Math.min(cw,ch)*.75/Math.max(1,...hi.map((v,k)=>v-lo[k])));}
 const project=p=>{const [x,y,z]=p.map((v,k)=>v-center[k]);return [cw/2+scale*(x-.62*z),ch/2-scale*(y-.35*x-.45*z)];};
 cx.fillStyle=world.ceu||'#2a3350';cx.fillRect(0,0,cw,ch);const faces=[];
 function add(a,color,id){const v=[];for(let i=0;i<8;i++)v.push([0,1,2].map(k=>i&(1<<k)?a.max[k]:a.min[k]));for(const [ids,shade] of [[[4,5,7,6],.72],[[1,3,7,5],.84],[[2,6,7,3],1]]){const ps=ids.map(i=>v[i]);faces.push({ps,depth:ps.reduce((s,p)=>s+p[0]*.62+p[1]*.45+p[2],0)/4,color,shade,id});}}
 objs.forEach((o,i)=>{if(removed.includes(i)||o.t==='inicio'&&follow)return;add(W.box(o),o.cor||'#a5b3bc',i);});if(body)add(body,'#55e6dd',-2);
 faces.sort((a,b)=>a.depth-b.depth);for(const f of faces){cx.beginPath();f.ps.forEach((p,i)=>{const q=project(p);i?cx.lineTo(...q):cx.moveTo(...q);});cx.closePath();const n=parseInt(f.color.slice(1),16);cx.fillStyle='rgb('+[16,8,0].map(k=>Math.round(((n>>k)&255)*f.shade)).join(',')+')';cx.fill();cx.strokeStyle=f.id===selected?'#ffdc79':'rgba(0,0,0,.35)';cx.lineWidth=f.id===selected?2:1;cx.stroke();}
}
function jogar(area,p,{aoFim}={}){
 const game=W.create(p),state=game.state,canvas=document.createElement('canvas'),hud=document.createElement('p'),keys={},map={ArrowLeft:'esq',a:'esq',ArrowRight:'dir',d:'dir',ArrowUp:'cima',w:'cima',ArrowDown:'baixo',s:'baixo',' ':'pulo'};
 canvas.width=960;canvas.height=540;canvas.id='teste-canvas';canvas.tabIndex=0;canvas.style.maxWidth='100%';canvas.style.maxHeight='75vh';area.append(hud,canvas);
 let stopped=false,raf=null,last=null,acc=0,reported=false;
 const press=(k,v)=>{keys[k]=v;},key=(e,v)=>{const k=map[e.key]||map[String(e.key).toLowerCase()];if(k){e.preventDefault();press(k,v);}},down=e=>key(e,true),up=e=>key(e,false),blur=()=>{for(const k of Object.keys(keys))keys[k]=false;};
 canvas.addEventListener('keydown',down);canvas.addEventListener('keyup',up);canvas.addEventListener('blur',blur);
 function tick(now){if(stopped)return;if(last!==null)acc+=Math.min(.1,Math.max(0,(now-last)/1000));last=now;let n=0;while(acc>=1/60&&n++<6){game.step(keys);acc-=1/60;}draw(canvas,game.world,{body:state.body,removed:state.removed,follow:true});hud.textContent='Vidas '+state.vidas+' · moedas '+state.moedas+' · '+state.t.toFixed(1)+' s · WASD/setas, espaço para pular'+(state.pausa?' · pausado':'')+(state.fim?' · '+(state.fim.venceu?'Vitória':'Fim: '+state.fim.motivo):'');if(state.fim&&!reported){reported=true;if(aoFim)aoFim(state.fim);}raf=requestAnimationFrame(tick);}
 raf=requestAnimationFrame(tick);canvas.focus();
 return {estado:state,pressionar:press,parar(){if(stopped)return;stopped=true;if(raf!==null)cancelAnimationFrame(raf);canvas.removeEventListener('keydown',down);canvas.removeEventListener('keyup',up);canvas.removeEventListener('blur',blur);blur();}};
}
G.Mundo3D={jogar,draw};
})(window);
