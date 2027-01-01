'use strict';(function(){
 const el=id=>document.getElementById(id),A=PlayerVariantesR12,R=SGRenderer;let id=location.hash.slice(1);if(!A.ids.includes(id))id=A.ids[0];
 const key="PLAYER.variantes.r12."+id,r=R.create(el("scene"));let game;
 function init(){try{const raw=localStorage.getItem(key);game=A.create(id,raw===null?undefined:JSON.parse(raw));el("storage").textContent=raw?"Partida restaurada por replay.":"Nova partida.";}catch{game=A.create(id);el("storage").textContent="Registro inválido; partida limpa.";}}
 init();el("title").textContent=A.meta[id].title;el("desc").textContent=A.meta[id].desc;if(id==="terracos")el("camera").value="orbit";el("voxel-controls").hidden=id!=="terracos";window.addEventListener("hashchange",()=>{if(location.hash.slice(1)!==id)location.reload()});
 const view={yaw:.4,pitch:.55,zoom:1.05,dynamic:true};
 function drawScene(){const p=SGCore.clone(game.native.p);p.camera=el("camera").value;if(el("flat").checked)for(const e of p.entities)if(e.surface?.asset)e.surface={kind:"solid",roughness:e.surface.roughness,metallic:e.surface.metallic,scale:1};p.environment.lights[0].enabled=el("lamp").checked;r.draw(p,view);el("quality").textContent=r.mode+" · "+(el("flat").checked?"lisas":"materiais procedurais nativos")+" · "+p.entities.length+" entidades geométricas";return p;}
 function button(a,label){const b=document.createElement("button");b.type="button";b.dataset.action=a;b.textContent=label;b.onclick=()=>act(a);el("controls").append(b);}
 function draw(){let v=game.view();drawScene();el("status").dataset.status=v.status;el("status").textContent=v.status==="won"?"VITÓRIA":v.status==="lost"?"FIM DE JOGO":"EM JOGO";
 let extra=id==="fendas"?"estrato "+v.depth+" · amostras "+v.done.length+"/2":id==="habitat"?"minérios "+v.stock+" · módulos fabricados "+v.crafted+" · habitat "+v.built.length+" · recarga "+(v.charged?"sim":"não"):id==="refugio"?"madeira "+v.wood+" · pedra "+v.stone+" · ferramenta "+(v.tool?"sim":"não")+" · paredes prontas "+v.crafted+" / erguidas "+v.built.length:"blocos "+Object.keys(v.blocks).length+"/8";
 el("metrics").textContent="Reserva "+v.left+" · "+extra+" · posição "+v.pose.map(x=>x.toFixed(1)).join(", ");el("feedback").textContent=v.message;el("controls").replaceChildren();el("undo").disabled=game.save().actions.length===0;el("place").disabled=el("remove").disabled=v.status!=="playing";
 if(v.status==="playing"){for(const [a,t] of Object.entries({north:"↑ Avançar",south:"↓ Recuar",west:"← Esquerda",east:"→ Direita",wait:"Aguardar"}))button(a,t);
  const actions=id==="fendas"?{dive:"Mergulhar estrato",ascend:"Subir estrato",scan:"Escanear",recharge:"Recarga no cais",finish:"Entregar amostras"}:id==="habitat"?{collect:"Recolher minério",craft:"Fabricar módulo",build:"Instalar habitat",recharge:"Recarga no habitat",scan:"Leitura ambiental"}:id==="refugio"?{mine:"Minerar",tool:"Fabricar ferramenta",craft:"Fabricar parede",build:"Construir parede"}:{verify:"Verificar estrutura"};
  for(const [a,t] of Object.entries(actions))button(a,t);
 }}
 function persist(){try{localStorage.setItem(key,JSON.stringify(game.save()));el("storage").textContent="Progresso salvo.";}catch{el("storage").textContent="Armazenamento indisponível.";}draw();}
 function act(a){if(game.act(a))persist();else el("feedback").textContent="Ação indisponível nesta posição ou sem material suficiente.";}
 el("reset").onclick=()=>{game=A.create(id);persist()};el("undo").onclick=()=>{const old=game.save();old.actions.pop();game=A.create(id,old);persist()};
 const coords=()=>[el("vx").value,el("vz").value,el("vy").value].join(",");el("place").onclick=()=>act("place:"+coords());el("remove").onclick=()=>act("remove:"+coords());
 for(const x of ["lamp","flat","camera"])el(x).onchange=drawScene;
 el("scene").addEventListener("keydown",e=>{const d={ArrowUp:"north",ArrowDown:"south",ArrowLeft:"west",ArrowRight:"east",w:"north",s:"south",a:"west",d:"east"," ":"wait"}[e.key];if(d){e.preventDefault();act(d);}});
 function frame(){const p=drawScene(),c=r.canvas,gl=c.getContext("webgl");if(r.mode!=="WebGL"||!gl)return {mode:r.mode};gl.finish();const pixels=new Uint8Array(c.width*c.height*4);gl.readPixels(0,0,c.width,c.height,gl.RGBA,gl.UNSIGNED_BYTE,pixels);if(gl.getError()!==gl.NO_ERROR)throw Error("WebGL readback falhou");return {mode:r.mode,camera:R.camera(p,view,c.width,c.height),geometry:p.entities.map(({surface,...e})=>e),pixels,triangles:R.geometry(p).length,png:c.toDataURL("image/png")};}
 window.PlayerVariantesQA={frame,status:()=>game.view(),mode:()=>r.mode};draw();el("scene").focus();
})();