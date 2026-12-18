(function(){'use strict';
const $=id=>document.getElementById(id),C=SGCore,W=SGWorkspace,G=SGGame;
let workspace=null,game=null,renderer=null,token=null,paused=false,failed=false,last=0,drawAt=0,frames=0,sampleAt=0,rate=0,drag=null,level=null;
const view={yaw:.65,pitch:.55,zoom:1,solo:null,target:null,distance:null,dynamic:true};
const bootToken=new URLSearchParams(location.search).get('request');
const held=new Set(),keys={w:'up',a:'left',s:'down',d:'right',arrowup:'up',arrowleft:'left',arrowdown:'down',arrowright:'right'};
const send=(kind,detail={})=>parent.postMessage({type:'player.studio.workspace/1',token,kind,...detail},'*');
function resetView(){Object.assign(view,{yaw:.65,pitch:.55,zoom:1,target:null,distance:null});}
function materialNotice(){const missing=new Set();for(const e of game.p.entities)for(const s of [e.surface,e.surface?.layer,...Object.values(e.surface?.slots||{})])if(s?.asset&&!SGTexture.recipes[s.asset])missing.add(s.asset);
 $('materials').textContent=missing.size?'Mapas externos não incorporados no JSON: '+[...missing].join(', ')+'. Prévia sem esses mapas.':'Receitas locais procedurais, não digitalizações. O motor de iluminação é o do Studio Games, não o R42.';}
function reset(){game=G.create(workspace,'entry');paused=false;failed=false;held.clear();resetView();level=game.level;last=0;drawAt=0;frames=0;sampleAt=0;rate=0;$('pause').textContent='Pausar';$('pause').disabled=false;$('restart').disabled=false;materialNotice();}
function error(e){failed=true;paused=true;held.clear();$('info').textContent='Erro de execução: '+e.message;send('error',{message:e.message});}
window.addEventListener('message',e=>{const d=e.data;if(e.source!==parent||token!==null||!d||d.type!=='player.studio.workspace/1'||typeof d.token!=='string'||d.token!==bootToken)return;
 token=d.token;try{workspace=d.project?.schema==='studio.games.workspace/1'?C.clone(W.validate(d.project)):W.create(C.validate(d.project));renderer=SGRenderer.create($('view'));if(!renderer)throw Error('Renderizador indisponível');bindCanvas(renderer.canvas);reset();$('name').textContent=workspace.name;renderer.draw(game.p,view);$('info').textContent='Nível '+game.level+' · '+renderer.mode;send('ready',{name:workspace.name,levels:workspace.levels.length,level:game.level,mode:renderer.mode});}catch(e){error(e);}});
$('pause').onclick=()=>{if(!game||failed)return;paused=!paused;held.clear();$('pause').textContent=paused?'Retomar':'Pausar';};
$('restart').onclick=()=>{try{if(workspace)reset();}catch(e){error(e);}};$('reset-camera').onclick=resetView;
window.addEventListener('keydown',e=>{const k=keys[e.key.toLowerCase()];if(k&&game){e.preventDefault();held.add(k);}});
window.addEventListener('keyup',e=>{const k=keys[e.key.toLowerCase()];if(k)held.delete(k);});window.addEventListener('blur',()=>held.clear());document.addEventListener('visibilitychange',()=>{if(document.hidden)held.clear();});
function bindCanvas(canvas){canvas.addEventListener('pointerdown',e=>{drag=[e.clientX,e.clientY];canvas.setPointerCapture(e.pointerId);});canvas.addEventListener('pointermove',e=>{if(drag){view.yaw+=(e.clientX-drag[0])*.008;view.pitch=C.clamp(view.pitch+(e.clientY-drag[1])*.008,.08,1.5);drag=[e.clientX,e.clientY];}});for(const ev of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(ev,()=>drag=null);canvas.addEventListener('wheel',e=>{e.preventDefault();view.zoom=C.clamp(view.zoom*Math.exp(-e.deltaY*.001),.25,6);},{passive:false});}
function frame(t){try{if(game&&!failed){const dt=last?Math.min(.05,(t-last)/1000):0;last=t;if(!paused)G.step(game,dt,{x:Number(held.has('right'))-Number(held.has('left')),z:Number(held.has('down'))-Number(held.has('up'))});if(level!==game.level){level=game.level;resetView();held.clear();materialNotice();send('level',{level,name:game.p.name});}
 if(t-drawAt>=33){renderer.draw(game.p,{...view,dynamic:!paused});drawAt=t;frames++;}if(!sampleAt)sampleAt=t;if(t-sampleAt>=1000){rate=frames*1000/(t-sampleAt);frames=0;sampleAt=t;}
 $('info').textContent=game.p.name+' · Nível '+game.level+' · '+renderer.mode+' · '+game.runtime.t.toFixed(2)+' s · '+rate.toFixed(1)+' render/s'+(paused?' · Pausado':'');$('goal').textContent=game.challenge?SGMini.hud(game.challenge):'';}}
 catch(e){error(e);}requestAnimationFrame(frame);}
requestAnimationFrame(frame);parent.postMessage({type:'player.studio.workspace/1',kind:'boot',token:bootToken},'*');
})();
