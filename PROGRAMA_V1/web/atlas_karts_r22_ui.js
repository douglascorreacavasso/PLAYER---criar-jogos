'use strict';(function(){
 const el=i=>document.getElementById(i),A=PlayerKartsR22,R=SGRenderer;let id=location.hash.slice(1);if(!A.ids.includes(id))id=A.ids[0];const r=R.create(el("scene")),key="PLAYER.karts.r22."+id;let game,timer;
 function init(){try{const raw=localStorage.getItem(key);game=A.create(id,raw===null?undefined:JSON.parse(raw));el("storage").textContent=raw?"Partida restaurada por replay.":"Nova partida.";}catch{game=A.create(id);el("storage").textContent="Registro inválido; partida limpa."}}
 init();el("title").textContent=A.meta[id].title;el("desc").textContent=A.meta[id].desc;
 function stop(){clearInterval(timer);timer=undefined;el("play").disabled=game.view().status!=="playing";el("pause").disabled=true;}window.addEventListener("hashchange",()=>{stop();if(location.hash.slice(1)!==id)location.reload()});
 const view={yaw:.55,pitch:.72,zoom:1.0,dynamic:true};
 function drawScene(){const p=SGCore.clone(game.native.p);p.camera=el("camera").value;if(el("dim").checked)p.environment.light=.42;if(el("flat").checked)for(const e of p.entities)if(e.surface?.asset)e.surface={kind:"solid",roughness:e.surface.roughness,metallic:e.surface.metallic,scale:1};r.draw(p,view);el("quality").textContent=r.mode+" · "+p.entities.length+" entidades 3D · "+(el("flat").checked?"superfícies lisas":"materiais procedurais nativos");return p;}
 function draw(){const v=game.view();drawScene();el("status").dataset.status=v.status;el("status").textContent=v.status==="won"?"VITÓRIA":v.status==="lost"?"FIM DE JOGO":"EM JOGO";
 el("progress").max=v.targetLap;el("progress").value=Math.min(v.targetLap,v.progress/(Math.PI*2));el("metrics").textContent="Voltas "+v.laps+"/"+v.targetLap+" · passos "+v.turns+"/"+v.limit+" · velocidade "+v.speed.toFixed(2)+" · linha "+v.lane.toFixed(1);
 el("extra").textContent="Aceleração "+v.throttle+" · derrapagem "+(v.drifting?"ativa":"inativa")+" ("+v.meter+") · impulso "+v.boost+" · nitro "+v.nitro+" · itens "+v.pickups.length+" · colisões "+v.collisions;el("feedback").textContent=v.message;
 el("rivals").replaceChildren();for(const ai of v.ai){const li=document.createElement("li");li.textContent=ai.name+" · "+(ai.progress/(Math.PI*2)).toFixed(2)+" voltas";el("rivals").append(li)}
 el("undo").disabled=game.save().actions.length===0;for(const b of document.querySelectorAll("[data-action]"))b.disabled=v.status!=="playing"||(b.dataset.action==="nitro"&&(id!=="circuito"||!v.nitro));if(v.status!=="playing")stop();}
 function save(){try{localStorage.setItem(key,JSON.stringify(game.save()));el("storage").textContent="Progresso salvo.";}catch{el("storage").textContent="Armazenamento indisponível.";}draw()}
 function act(a){if(game.act(a))save();else el("feedback").textContent="Comando indisponível neste momento."}
 for(const b of document.querySelectorAll("[data-action]"))b.onclick=()=>act(b.dataset.action);
 el("play").onclick=()=>{if(!timer){timer=setInterval(()=>act("tick"),650);el("play").disabled=true;el("pause").disabled=false;}};el("pause").onclick=stop;
 el("reset").onclick=()=>{stop();game=A.create(id);save();stop()};el("undo").onclick=()=>{stop();const rec=game.save();rec.actions.pop();game=A.create(id,rec);save()};
 for(const f of ["flat","dim","camera"])el(f).onchange=drawScene;
 el("scene").addEventListener("keydown",e=>{const a={ArrowUp:"more",ArrowDown:"less",ArrowLeft:"left",ArrowRight:"right",w:"more",s:"less",a:"left",d:"right"," ":"drift",n:"nitro",Enter:"tick"}[e.key];if(a){e.preventDefault();act(a)}});
 function frame(){const p=drawScene(),c=r.canvas,gl=c.getContext("webgl");if(r.mode!=="WebGL"||!gl)return {mode:r.mode};gl.finish();const pixels=new Uint8Array(c.width*c.height*4);gl.readPixels(0,0,c.width,c.height,gl.RGBA,gl.UNSIGNED_BYTE,pixels);if(gl.getError()!==gl.NO_ERROR)throw Error("WebGL readback");return {mode:r.mode,camera:R.camera(p,view,c.width,c.height),geometry:p.entities.map(({surface,...e})=>e),pixels,triangles:R.geometry(p).length};}
 window.PlayerKartsQA={frame,status:()=>game.view(),mode:()=>r.mode};draw();stop();
})();