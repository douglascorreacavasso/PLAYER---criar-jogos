'use strict';(function(){
 const el=i=>document.getElementById(i),A=PlayerNucleosR14,R=SGRenderer;let id=location.hash.slice(1);if(!A.ids.includes(id))id=A.ids[0];
 const sea=id==="ocean",r=R.create(el("scene"));let mode="survival",seed=17,game;
 const activeKey=()=>"PLAYER.nucleos.r14."+id+"."+mode+"."+seed;
 function init(){try{const raw=localStorage.getItem(activeKey());game=A.create(id,{mode,seed},raw===null?undefined:JSON.parse(raw));el("storage").textContent=raw?"Partida restaurada por replay.":"Nova partida.";}catch{game=A.create(id,{mode,seed});el("storage").textContent="Registro inválido; partida limpa.";}}
 if(!sea){try{const c=JSON.parse(localStorage.getItem("PLAYER.nucleos.r14.configuration"));if(c&&["creative","survival"].includes(c.mode)&&Number.isInteger(c.seed)&&c.seed>=0&&c.seed<=4294967295){mode=c.mode;seed=c.seed;}}catch{}el("mode").value=mode;el("seed").value=seed;el("world").hidden=el("edits").hidden=false;el("camera").value="orbit";}
 for(const [name,from,to] of [["vx",-4,4],["vy",-1,4],["vz",-4,4]])for(let i=from;i<=to;i++){let opt=document.createElement("option");opt.value=i;opt.textContent=i;el(name).append(opt);}for(const n of ["vx","vy","vz"])el(n).value="0";
 init();el("title").textContent=A.meta[id].title;el("desc").textContent=A.meta[id].desc;el("help").textContent=sea?"Setas/WASD: quatro direções. Q/E: subir/descer. Próximo aos minerais, recolha; fabrique na superfície, instale próximo da base e recarregue antes da leitura.":"Setas/WASD: quatro direções. Em criativo Q/E: subir/descer. Em sobrevivência use Salto N/S/L/O para subir degrau. Minere e coloque por coordenadas. Abrigo objetivo: paredes x=±1,z=2 e x=0,z=3 nos níveis y=0,1; teto central (0,2,2).";
 window.addEventListener("hashchange",()=>{if(location.hash.slice(1)!==id)location.reload()});
 const view={yaw:.45,pitch:.55,zoom:1.15,dynamic:true};
 function drawScene(){const p=SGCore.clone(game.native.p);p.camera=el("camera").value;if(el("flat").checked)for(const e of p.entities)if(e.surface?.asset)e.surface={kind:"solid",roughness:e.surface.roughness,metallic:e.surface.metallic,scale:1};p.environment.lights[0].enabled=el("lamp").checked;r.draw(p,view);el("quality").textContent=r.mode+" · "+(el("flat").checked?"lisas":"materiais procedurais nativos")+" · "+p.entities.length+" entidades geométricas";return p;}
 function btn(a,label){const b=document.createElement("button");b.dataset.action=a;b.type="button";b.textContent=label;b.onclick=()=>act(a);el("controls").append(b);}
 function draw(){const v=game.view();drawScene();el("status").dataset.status=v.status;el("status").textContent=v.status==="won"?"VITÓRIA":v.status==="lost"?"FIM DE JOGO":"EM JOGO";
 el("metrics").textContent=(sea?"Profundidade "+v.depth.toFixed(1)+" · oxigênio "+v.oxygen+"/26 · habitat "+(v.habitat?"sim":"não")+" · recarga "+(v.charged?"sim":"não")+" · leitura "+(v.scan?"sim":"não"):"Modo "+mode+" · semente "+seed+" · "+v.day+" · saúde "+v.health+" · fome/energia "+v.hunger+" · blocos "+v.blocks+" · abrigo "+(v.sheltered?"sim":"não"))+" · ações "+v.turns+" · posição "+v.pose.map(x=>x.toFixed(1)).join(", ");
 el("inventory").textContent="Inventário: "+Object.entries(v.stock).filter(([,n])=>n).map(([k,n])=>k+" "+n).join(" · ")+(sea?" · kits "+v.kit:" · ferramenta "+(v.tools?"sim":"não"));
 el("feedback").textContent=v.message;el("controls").replaceChildren();el("undo").disabled=game.save().actions.length===0;el("mine").disabled=el("place").disabled=v.status!=="playing";
 if(v.status==="playing"){for(const [a,t] of Object.entries({north:"↑ Avançar",south:"↓ Recuar",west:"← Esquerda",east:"→ Direita",wait:"Aguardar"}))btn(a,t);
 if(sea||mode==="creative"){btn("up","Subir");btn("down","Descer");}
 else for(const [a,t] of Object.entries({north:"Salto N",south:"Salto S",west:"Salto O",east:"Salto L"}))btn("jump:"+a,t);
 const options=sea?{collect:"Recolher",craft:"Fabricar habitat",build:"Instalar habitat",recharge:"Recarregar",scan:"Ler marcador",finish:"Concluir na superfície"}:mode==="survival"?{tool:"Fabricar ferramenta",panel:"Fabricar painéis",eat:"Alimentar",finish:"Validar abrigo"}:{finish:"Concluir demonstração criativa"};
 for(const [a,t] of Object.entries(options))btn(a,t);}}
 function persist(){try{localStorage.setItem(activeKey(),JSON.stringify(game.save()));el("storage").textContent="Progresso salvo.";}catch{el("storage").textContent="Armazenamento indisponível.";}draw();}
 function act(a){if(game.act(a))persist();else el("feedback").textContent="Ação indisponível: alcance, colisão, posição ou material.";}
 el("reset").onclick=()=>{game=A.create(id,{mode,seed});persist()};el("undo").onclick=()=>{const rec=game.save();rec.actions.pop();game=A.create(id,{mode,seed},rec);persist()};
 el("regenerate").onclick=()=>{const n=Number(el("seed").value),m=el("mode").value;if(!Number.isInteger(n)||n<0||n>4294967295)return;mode=m;seed=n;try{localStorage.setItem("PLAYER.nucleos.r14.configuration",JSON.stringify({mode,seed}));}catch{}init();draw()};
 const coords=()=>[el("vx").value,el("vy").value,el("vz").value].join(",");
 el("mine").onclick=()=>act("mine:any:"+coords());el("place").onclick=()=>act("place:"+el("type").value+":"+coords());
 r.canvas.addEventListener("click",e=>{if(sea)return;const name=r.pick(e.clientX,e.clientY);if(typeof name==="string"&&name.startsWith("voxel:")){const [x,y,z]=name.slice(6).split(",");el("vx").value=x;el("vy").value=y;el("vz").value=z;}});
 for(const x of ["lamp","flat","camera"])el(x).onchange=drawScene;
 el("scene").addEventListener("keydown",e=>{const d={ArrowUp:"north",ArrowDown:"south",ArrowLeft:"west",ArrowRight:"east",w:"north",s:"south",a:"west",d:"east",q:"up",e:"down"," ":"wait"}[e.key];if(d){e.preventDefault();act(d);}});
 function frame(){const p=drawScene(),c=r.canvas,gl=c.getContext("webgl");if(r.mode!=="WebGL"||!gl)return {mode:r.mode};gl.finish();const pixels=new Uint8Array(c.width*c.height*4);gl.readPixels(0,0,c.width,c.height,gl.RGBA,gl.UNSIGNED_BYTE,pixels);if(gl.getError()!==gl.NO_ERROR)throw Error("WebGL readback falhou");return {mode:r.mode,pose:game.view().pose,light:R.lightWorldPosition(p,p.environment.lights[0]),camera:R.camera(p,view,c.width,c.height),geometry:p.entities.map(({surface,...e})=>e),pixels,triangles:R.geometry(p).length,png:c.toDataURL("image/png")};}
 window.PlayerNucleosQA={frame,status:()=>game.view(),mode:()=>r.mode};draw();el("scene").focus();
})();