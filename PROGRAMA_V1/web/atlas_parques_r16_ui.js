'use strict';(function(){
 const el=i=>document.getElementById(i),A=PlayerParquesR16,R=SGRenderer;let id=location.hash.slice(1);if(!A.ids.includes(id))id=A.ids[0];
 const r=R.create(el("scene")),key="PLAYER.parques.r16."+id;let game;
 function init(){try{const raw=localStorage.getItem(key);game=A.create(id,raw===null?undefined:JSON.parse(raw));el("storage").textContent=raw?"Partida restaurada por replay.":"Nova partida.";}catch{game=A.create(id);el("storage").textContent="Registro inválido; partida limpa."}}
 init();el("title").textContent=A.meta[id].title;el("desc").textContent=A.meta[id].desc;
 window.addEventListener("hashchange",()=>{if(location.hash.slice(1)!==id)location.reload()});
 for(let i=-3;i<=3;i++)for(const f of ["x","z"]){let opt=document.createElement("option");opt.value=i;opt.textContent=i;el(f).append(opt);}el("x").value=0;el("z").value=-2;
 for(let i=1;i<=8;i++){const opt=document.createElement("option");opt.value=i;opt.textContent=i;el("price").append(opt);}
 const view={yaw:.55,pitch:.7,zoom:1.08,dynamic:true};
 function drawScene(){const p=SGCore.clone(game.native.p);p.camera=el("camera").value;if(el("dim").checked)p.environment.light=.42;if(el("flat").checked)for(const e of p.entities)if(e.surface?.asset)e.surface={kind:"solid",roughness:e.surface.roughness,metallic:e.surface.metallic,scale:1};r.draw(p,view);el("quality").textContent=r.mode+" · "+p.entities.length+" entidades geométricas · "+(el("flat").checked?"superfícies lisas":"materiais procedurais nativos");return p;}
 function drawMap(){const cells=new Map(game.view().cells),selected=el("x").value+","+el("z").value;el("map").replaceChildren();for(let z=3;z>=-3;z--)for(let x=-3;x<=3;x++){const k=x+","+z,type=cells.get(k),b=document.createElement("button");b.type="button";b.dataset.cell=k;b.dataset.kind=type||"";b.textContent=k==="0,-3"?"E":({path:"C",ride:"A",stall:"L",garden:"J",station:"S",track:"T"}[type]||"·");b.setAttribute("aria-label","Lote "+k+" "+(type||"vazio"));b.setAttribute("aria-pressed",String(k===selected));b.onclick=()=>{el("x").value=x;el("z").value=z;drawMap()};el("map").append(b)}}
 function draw(){const v=game.view();drawScene();drawMap();el("status").dataset.status=v.status;el("status").textContent=v.status==="won"?"VITÓRIA":v.status==="lost"?"FIM DE JOGO":"EM JOGO";
 el("metrics").textContent="Dia "+v.day+"/"+v.limit+" · visitantes atendidos "+v.served+" · felicidade "+v.happiness+"/100 · filas "+v.queue+" · desistências "+v.abandoned;
 el("operations").textContent="Atrações acessíveis "+v.rides+" · lojas "+v.stalls+" · jardins "+v.gardens+" · lixo "+v.litter+" · operador "+v.staff.operators+" · limpeza "+v.staff.cleaners+" · trilhos "+v.track.length+" · "+(v.closed?"circuito fechado":"circuito aberto");
 el("finance").textContent="Caixa "+v.cash+" · saldo operacional "+v.net+" · refeições "+v.food+" · ingresso "+v.price;el("feedback").textContent=v.message;el("price").value=v.price;
 el("undo").disabled=game.save().actions.length===0;for(const b of document.querySelectorAll("[data-action],#build,#track,#price"))b.disabled=v.status!=="playing";
 el("track").disabled=v.status!=="playing"||id==="jardim";document.querySelector('[data-action="close-track"]').disabled=v.status!=="playing"||id==="jardim";document.querySelector('[data-action="clean"]').disabled=v.status!=="playing"||id!=="jardim";
 }
 function persist(){try{localStorage.setItem(key,JSON.stringify(game.save()));el("storage").textContent="Progresso salvo.";}catch{el("storage").textContent="Armazenamento indisponível.";}draw()}
 function act(a){if(game.act(a))persist();else el("feedback").textContent="Pedido recusado: confira acesso, ocupação, orçamento, adjacência ou regra do cenário."}
 el("build").onclick=()=>act("build:"+el("kind").value+":"+el("x").value+","+el("z").value);el("track").onclick=()=>act("track:"+el("x").value+","+el("z").value+","+el("height").value);el("price").onchange=()=>act("price:"+el("price").value);
 for(const b of document.querySelectorAll("[data-action]"))b.onclick=()=>act(b.dataset.action);
 for(const f of ["x","z"])el(f).onchange=drawMap;
 el("reset").onclick=()=>{game=A.create(id);persist()};el("undo").onclick=()=>{const rec=game.save();rec.actions.pop();game=A.create(id,rec);persist()};
 for(const f of ["flat","dim","camera"])el(f).onchange=drawScene;el("turn").onclick=()=>{view.yaw+=.35;drawScene()};
 r.canvas.addEventListener("click",e=>{const k=r.pick(e.clientX,e.clientY);if(typeof k!=="string")return;const match=/^(?:tile:|cell:)(-?[0-3]),(-?[0-3])/.exec(k);if(match){el("x").value=match[1];el("z").value=match[2];drawMap()}});
 r.canvas.addEventListener("keydown",e=>{if(e.key==="Enter"){e.preventDefault();act("day")}else if(["ArrowLeft","ArrowRight"].includes(e.key)){e.preventDefault();view.yaw+=e.key==="ArrowLeft"?-.35:.35;drawScene()}});
 function frame(){const p=drawScene(),c=r.canvas,gl=c.getContext("webgl");if(r.mode!=="WebGL"||!gl)return {mode:r.mode};gl.finish();const pixels=new Uint8Array(c.width*c.height*4);gl.readPixels(0,0,c.width,c.height,gl.RGBA,gl.UNSIGNED_BYTE,pixels);if(gl.getError()!==gl.NO_ERROR)throw Error("WebGL readback");return {mode:r.mode,camera:R.camera(p,view,c.width,c.height),geometry:p.entities.map(({surface,...e})=>e),pixels,triangles:R.geometry(p).length};}
 window.PlayerParquesQA={frame,status:()=>game.view(),mode:()=>r.mode};draw();
})();