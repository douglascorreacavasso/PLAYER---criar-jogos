'use strict';(function(){
const el=x=>document.getElementById(x),api=PlayerInteracoes3DR11,R=SGRenderer;let id=location.hash.slice(1)||"cozinha";if(!api.ids.includes(id))id="cozinha";
const key="PLAYER.interacoes3d.r11."+id,r=R.create(el("scene"));let game,pbr=null;
function init(){try{const raw=localStorage.getItem(key);game=api.create(id,raw===null?undefined:JSON.parse(raw));el("storage").textContent=raw?"Partida restaurada pelo replay.":"Nova partida."}catch{game=api.create(id);el("storage").textContent="Registro inválido; nova partida."}}
init();el("title").textContent=api.meta[id].title;el("desc").textContent=api.meta[id].intro;el("camera").value=id==="cozinha"?"third":"first";
el("lamp").disabled=id==="torre";window.addEventListener("hashchange",()=>{if(location.hash.slice(1)!==id)location.reload()});
const view={yaw:0,pitch:0,zoom:1,dynamic:true};
function render(){
 const p=SGCore.clone(game.native.p);p.camera=el("camera").value;
 if(pbr&&el("cc0").checked&&!el("flat").checked)RotasVerifiedPBR.apply(p,pbr);
 if(el("flat").checked)for(const e of p.entities)if(e.surface?.asset)e.surface={kind:"solid",roughness:e.surface.roughness,metallic:e.surface.metallic,scale:1};
 if(id==="cozinha")p.environment.lights[0].enabled=el("lamp").checked;else el("lamp").checked=game.view().lamp;
 view.pointShadowLightId=el("shadow").checked?"hand-light":undefined;r.draw(p,view);
 const ps=r.pointShadowStatus();el("quality").textContent=r.mode+" · materiais "+(el("flat").checked?"simples":pbr&&el("cc0").checked?"CC0 verificados":"procedurais nativos")+" · sombra "+(ps.active?"ativa":el("shadow").checked?"fallback "+ps.reason:"desligada");return p
}
function button(a,t){let b=document.createElement("button");b.type="button";b.textContent=t;b.dataset.action=a;b.onclick=()=>act(a);el("controls").append(b)}
function draw(){const s=game.view();render();el("status").dataset.status=s.status;el("status").textContent=(s.status==="won"?"VITÓRIA · ":s.status==="lost"?"FIM DE JOGO · ":"EM JOGO · ")+s.msg;
 el("metrics").textContent="Tempo "+s.seconds.toFixed(2)+"/"+s.deadline+" s · posição "+s.pose.map(x=>x.toFixed(1)).join(", ");
 el("clues").replaceChildren();const lines=id==="cozinha"?["Pedido "+Math.min(s.order+1,2)+" · servidos "+s.order+"/2","Mãos: "+({raw:"cru",prepared:"preparado",cooked:"pronto"}[s.carried]||"livres"),"Operações de preparo: "+s.prep,"Cozimento: "+({idle:"livre",heating:"aquecendo",ready:"pronto"}[s.heatState]),"Estações: esquerda inferior estoque, direita inferior preparo, direita superior fogão, esquerda superior serviço."]:["Glifos "+s.glyphs.length+"/2","Luz: "+(s.lamp?"acesa":"apagada"),"Medidor mágico "+s.exposure.toFixed(2)+"/1,5","Leia os dois glifos com luz acesa; saída ao norte. O vigia é um mecanismo fictício do jogo."];
 for(const t of lines){let li=document.createElement("li");li.textContent=t;el("clues").append(li)}
 el("controls").replaceChildren();if(s.status==="playing"){for(const [a,t] of Object.entries({north:"↑ Avançar",south:"↓ Recuar",west:"← Esquerda",east:"→ Direita",idle:"Aguardar",interact:"E · Interagir"}))button(a,t);if(id==="torre")button("lamp","L · Alternar luz")}
}
function act(a){if(game.act(a)){try{localStorage.setItem(key,JSON.stringify(game.save()));el("storage").textContent="Progresso salvo."}catch{el("storage").textContent="Progresso nesta sessão."}draw()}else el("storage").textContent="Ação indisponível: aproxime-se da estação ou confira a etapa."}
for(const x of ["lamp","shadow","flat","camera","cc0"])el(x).onchange=draw;
el("reset").onclick=()=>{try{localStorage.removeItem(key)}catch{}game=api.create(id);draw();el("storage").textContent="Nova partida."};
el("scene").addEventListener("keydown",e=>{const d={ArrowUp:"north",ArrowDown:"south",ArrowLeft:"west",ArrowRight:"east",w:"north",s:"south",a:"west",d:"east",e:"interact",l:"lamp"," ":"idle"}[e.key];if(d){e.preventDefault();act(d)}});
el("load-maps").onclick=async()=>{el("load-maps").disabled=true;el("map-status").textContent="Verificando mapas…";try{pbr=await RotasVerifiedPBR.install(r,[...el("maps").files]);el("cc0").disabled=false;el("cc0").checked=true;el("map-status").textContent="13 fontes CC0 verificadas, 3 materiais de cinco canais.";draw()}catch(e){pbr=null;el("cc0").disabled=true;el("cc0").checked=false;el("map-status").textContent="HOLD: "+e.message;draw()}finally{el("load-maps").disabled=false}};
function frame(){const p=render(),c=r.canvas,gl=c.getContext("webgl");if(r.mode!=="WebGL"||!gl)return {mode:r.mode};gl.finish();const pixels=new Uint8Array(c.width*c.height*4);gl.readPixels(0,0,c.width,c.height,gl.RGBA,gl.UNSIGNED_BYTE,pixels);if(gl.getError()!==gl.NO_ERROR)throw Error("WebGL readback");return {mode:r.mode,pose:game.view().pose,light:R.lightWorldPosition(p,p.environment.lights[0]),camera:R.camera(p,view,c.width,c.height),geometry:p.entities.map(({surface,...e})=>e),pixels,point:r.pointShadowStatus(),audit:SGTexture.auditScene(p,id=>r.materialStatus(id,6),r.mode),png:c.toDataURL("image/png")}}
el("load-archive").onclick=async()=>{el("load-archive").disabled=true;el("load-maps").disabled=true;el("map-status").textContent="Verificando arquivo local…";try{pbr=await RotasVerifiedPBR.installArchive(r);el("cc0").disabled=false;el("cc0").checked=true;el("map-status").textContent="8 fontes CC0 locais verificadas, madeira e pedra (5 canais cada); metal procedural nativo.";draw()}catch(e){pbr=null;el("cc0").disabled=true;el("cc0").checked=false;el("map-status").textContent="HOLD: "+e.message;draw()}finally{el("load-archive").disabled=false;el("load-maps").disabled=false}};
window.PlayerInteracoesQA={frame,status:()=>game.view(),mode:()=>r.mode,pbrReceipt:()=>pbr};draw();el("scene").focus()
})();