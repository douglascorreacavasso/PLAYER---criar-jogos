'use strict';(function(){
const el=id=>document.getElementById(id),api=PlayerRotas3DR9,R=SGRenderer;let id=location.hash.slice(1)||"farol";if(!api.ids.includes(id))id="farol";
const key="PLAYER.rotas3d.r9."+id,r=R.create(el("scene"));let game,pbrReceipt=null;
function init(){try{let raw=localStorage.getItem(key);game=api.create(id,raw===null?undefined:JSON.parse(raw));el("storage").textContent=raw?"Partida restaurada pelo replay.":"Nova partida."}catch{game=api.create(id);el("storage").textContent="Registro inválido; partida limpa."}}
init();el("title").textContent=api.meta[id].title;el("desc").textContent=api.meta[id].desc;el("camera").value=id==="farol"?"first":"third";
window.addEventListener("hashchange",()=>{if(location.hash.slice(1)!==id)location.reload()});
const view={yaw:0,pitch:0,zoom:1,dynamic:true};
function render(){
 const p=SGCore.clone(game.native.p);p.camera=el("camera").value;
 if(pbrReceipt&&el("cc0").checked&&!el("flat").checked)RotasVerifiedPBR.apply(p,pbrReceipt);
 if(el("flat").checked)for(const e of p.entities)if(e.surface?.asset)e.surface={kind:"solid",roughness:e.surface.roughness,metallic:e.surface.metallic,scale:1};
 p.environment.lights[0].enabled=el("lamp").checked;
 view.pointShadowLightId=el("shadow").checked?"traveler-lamp":undefined;r.draw(p,view);
 const ps=r.pointShadowStatus();
 el("quality").textContent=r.mode+" · materiais "+(el("flat").checked?"simples":pbrReceipt&&el("cc0").checked?"CC0 verificados":"procedurais nativos")+" · sombra "+(ps.active?"ativa":el("shadow").checked?"fallback "+ps.reason:"desligada");
 return p
}
function button(a,t){let e=document.createElement("button");e.type="button";e.textContent=t;e.dataset.action=a;e.onclick=()=>act(a);el("controls").append(e)}
function draw(){let v=game.view();render();el("status").dataset.status=v.status;el("status").textContent=v.status==="won"?"VITÓRIA":v.status==="lost"?"FIM DE JOGO":v.status==="question"?"Registros reunidos: qual é a causa da falha?":"EM JOGO · "+v.done.length+"/"+(id==="farol"?3:4)+" marcadores";el("metrics").textContent="Tempo "+v.seconds.toFixed(2)+"/"+v.deadline+" s · coordenadas "+v.pose.map(x=>x.toFixed(1)).join(", ")+(id==="pista"?" · velocidade "+v.speed:"");
 el("controls").replaceChildren();el("clues").replaceChildren();for(const c of v.clues){let e=document.createElement("li");e.textContent=c;el("clues").append(e)}
 if(v.status==="question"){button("filtro","Filtro de sal");button("lente","Lente quebrada");button("alimentacao","Falta de alimentação")}
 else if(v.status==="playing"){for(const [a,t] of Object.entries({north:"↑ Avançar",south:"↓ Recuar",west:"← Esquerda",east:"→ Direita",idle:"Aguardar"}))button(a,t);if(id==="pista"){button("accelerate","Acelerar");button("brake","Frear")}}
}
function act(a){if(game.act(a)){try{localStorage.setItem(key,JSON.stringify(game.save()));el("storage").textContent="Progresso salvo."}catch{el("storage").textContent="Progresso somente nesta sessão."}draw();}}
for(const x of ["lamp","shadow","flat","camera","cc0"])el(x).onchange=draw;
el("reset").onclick=()=>{try{localStorage.removeItem(key)}catch{}game=api.create(id);el("storage").textContent="Nova partida.";draw()};
el("scene").addEventListener("keydown",e=>{const d={ArrowUp:"north",ArrowDown:"south",ArrowLeft:"west",ArrowRight:"east",w:"north",s:"south",a:"west",d:"east",q:"accelerate",e:"brake"," ":"idle"}[e.key];if(d){e.preventDefault();act(d)}});
function frame(){const p=render(),c=r.canvas,gl=c.getContext("webgl");if(r.mode!=="WebGL"||!gl)return {mode:r.mode};gl.finish();let pixels=new Uint8Array(c.width*c.height*4);gl.readPixels(0,0,c.width,c.height,gl.RGBA,gl.UNSIGNED_BYTE,pixels);if(gl.getError()!==gl.NO_ERROR)throw Error("WebGL readback falhou");return {mode:r.mode,pose:game.view().pose,light:R.lightWorldPosition(p,p.environment.lights[0]),camera:R.camera(p,view,c.width,c.height),geometry:p.entities.map(({surface,...e})=>e),pixels,point:r.pointShadowStatus(),audit:SGTexture.auditScene(p,id=>r.materialStatus(id,6),r.mode),png:c.toDataURL("image/png")}}
el("load-maps").onclick=async()=>{el("load-maps").disabled=true;el("map-status").textContent="Verificando o manifesto…";try{pbrReceipt=await RotasVerifiedPBR.install(r,[...el("maps").files]);el("cc0").disabled=false;el("cc0").checked=true;el("map-status").textContent="13 fontes verificadas, três materiais CC0 com cinco canais.";draw()}catch(e){pbrReceipt=null;el("cc0").disabled=true;el("cc0").checked=false;el("map-status").textContent="HOLD: "+e.message;draw()}finally{el("load-maps").disabled=false}};
el("load-archive").onclick=async()=>{el("load-archive").disabled=true;el("load-maps").disabled=true;el("map-status").textContent="Verificando arquivo local…";try{pbrReceipt=await RotasVerifiedPBR.installArchive(r);el("cc0").disabled=false;el("cc0").checked=true;el("map-status").textContent="8 fontes CC0 locais verificadas, madeira e pedra (5 canais cada); metal procedural nativo.";draw()}catch(e){pbrReceipt=null;el("cc0").disabled=true;el("cc0").checked=false;el("map-status").textContent="HOLD: "+e.message;draw()}finally{el("load-archive").disabled=false;el("load-maps").disabled=false}};
window.PlayerRotasQA={pbrReceipt:()=>pbrReceipt,frame,status:()=>game.view(),mode:()=>r.mode};draw();el("scene").focus();
})();