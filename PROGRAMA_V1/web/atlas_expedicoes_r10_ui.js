'use strict';(function(){
 const el=id=>document.getElementById(id),A=PlayerExpedicoesR10,R=SGRenderer;let id=location.hash.slice(1);if(!A.ids.includes(id))id=A.ids[0];
 const key="PLAYER.expedicoes.r10."+id,r=R.create(el("scene"));let game;
 function init(){try{const raw=localStorage.getItem(key);game=A.create(id,raw===null?undefined:JSON.parse(raw));el("storage").textContent=raw?"Partida restaurada por replay.":"Nova partida.";}catch{game=A.create(id);el("storage").textContent="Registro inválido; partida limpa.";}}
 init();el("title").textContent=A.meta[id].title;el("desc").textContent=A.meta[id].desc;window.addEventListener("hashchange",()=>{if(location.hash.slice(1)!==id)location.reload()});
 const view={yaw:.45,pitch:.48,zoom:1,dynamic:true};
 function drawScene(){const p=SGCore.clone(game.native.p);p.camera=el("camera").value;if(el("flat").checked)for(const e of p.entities)if(e.surface?.asset)e.surface={kind:"solid",roughness:e.surface.roughness,metallic:e.surface.metallic,scale:1};
 p.environment.lights[0].enabled=el("lamp").checked;r.draw(p,view);el("quality").textContent=r.mode+" · "+(el("flat").checked?"lisas":"materiais procedurais nativos")+" · "+p.entities.length+" entidades geométricas";return p;}
 function button(a,label){const b=document.createElement("button");b.type="button";b.dataset.action=a;b.textContent=label;b.onclick=()=>act(a);el("controls").append(b);}
 function draw(){const v=game.view();drawScene();el("status").dataset.status=v.status;el("status").textContent=v.status==="won"?"VITÓRIA":v.status==="lost"?"FIM DE JOGO":"EM JOGO";
 el("metrics").textContent=(id==="GAP-006"?"Oxigênio simulado "+v.remaining+" · módulos "+v.done.length+"/2":"Jornada "+v.remaining+" · minérios "+v.done.length+"/3 · estoque "+v.stock+" · construídos "+v.built.length+"/3")+" · posição "+v.pose.map(x=>x.toFixed(1)).join(", ");
 el("feedback").textContent=v.feedback;el("controls").replaceChildren();el("undo").disabled=game.save().actions.length===0;
 if(v.status==="playing")for(const [a,t] of Object.entries({north:"↑ Avançar",south:"↓ Recuar",west:"← Esquerda",east:"→ Direita",wait:"Aguardar",interact:id==="GAP-006"?"Escanear / atracar":"Coletar / construir"}))button(a,t);}
 function persist(){try{localStorage.setItem(key,JSON.stringify(game.save()));el("storage").textContent="Progresso salvo.";}catch{el("storage").textContent="Armazenamento indisponível.";}draw();}
 function act(a){if(game.act(a))persist();}
 el("reset").onclick=()=>{game=A.create(id);persist()};el("undo").onclick=()=>{const old=game.save();old.actions.pop();game=A.create(id,old);persist()};
 for(const x of ["lamp","flat","camera"])el(x).onchange=drawScene;
 el("scene").addEventListener("keydown",e=>{const d={ArrowUp:"north",ArrowDown:"south",ArrowLeft:"west",ArrowRight:"east",w:"north",s:"south",a:"west",d:"east",e:"interact"," ":"wait"}[e.key];if(d){e.preventDefault();act(d);}});
 function frame(){const p=drawScene(),c=r.canvas,gl=c.getContext("webgl");if(r.mode!=="WebGL"||!gl)return {mode:r.mode};gl.finish();const pixels=new Uint8Array(c.width*c.height*4);gl.readPixels(0,0,c.width,c.height,gl.RGBA,gl.UNSIGNED_BYTE,pixels);if(gl.getError()!==gl.NO_ERROR)throw Error("WebGL readback falhou");return {mode:r.mode,pose:game.view().pose,light:R.lightWorldPosition(p,p.environment.lights[0]),camera:R.camera(p,view,c.width,c.height),geometry:p.entities.map(({surface,...e})=>e),pixels,triangles:R.geometry(p).length,png:c.toDataURL("image/png")};}
 window.PlayerExpedicoesQA={frame,status:()=>game.view(),mode:()=>r.mode};draw();el("scene").focus();
})();