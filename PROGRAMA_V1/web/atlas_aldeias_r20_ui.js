'use strict';(function(){
 const el=i=>document.getElementById(i),A=PlayerAldeiasR20,R=SGRenderer;let id=location.hash.slice(1);if(!A.ids.includes(id))id=A.ids[0];
 const r=R.create(el("scene")),key="PLAYER.aldeias.r20."+id;let game,timer;
 function init(){try{const raw=localStorage.getItem(key);game=A.create(id,raw===null?undefined:JSON.parse(raw));el("storage").textContent=raw?"Partida restaurada por replay.":"Nova partida.";}catch{game=A.create(id);el("storage").textContent="Registro inválido; partida limpa."}}
 init();el("title").textContent=A.meta[id].title;el("desc").textContent=A.meta[id].desc;
 function stop(){clearInterval(timer);timer=undefined;el("play").disabled=game.view().status!=="playing";el("pause").disabled=true;}window.addEventListener("hashchange",()=>{stop();if(location.hash.slice(1)!==id)location.reload()});
 for(let i=-4;i<=4;i++)for(const f of ["x","z"]){let opt=document.createElement("option");opt.value=i;opt.textContent=i;el(f).append(opt);}el("x").value=0;el("z").value=-1;
 const view={yaw:.55,pitch:.7,zoom:1.08,dynamic:true};
 function drawScene(){const p=SGCore.clone(game.native.p);p.camera=el("camera").value;if(el("dim").checked)p.environment.light=.42;if(el("flat").checked)for(const e of p.entities)if(e.surface?.asset)e.surface={kind:"solid",roughness:e.surface.roughness,metallic:e.surface.metallic,scale:1};r.draw(p,view);el("quality").textContent=r.mode+" · "+p.entities.length+" entidades geométricas · "+(el("flat").checked?"superfícies lisas":"materiais procedurais nativos");return p;}
 const resources={ "-2,-2":"food","2,-2":"wood","-2,1":"stone","2,1":"metal"};
 function drawMap(){const v=game.view(),build=new Map(v.buildings),known=new Set(v.seen),selected=el("x").value+","+el("z").value;el("map").replaceChildren();for(let z=4;z>=-4;z--)for(let x=-4;x<=4;x++){const k=x+","+z,b=document.createElement("button"),type=build.get(k),unit=v.units.some(u=>u.pos.join(",")===k),hidden=id==="fronteira"&&!known.has(k);b.type="button";b.dataset.cell=k;b.dataset.kind=hidden?"fog":type||(resources[k]?"resource":"");b.textContent=hidden?"?":unit?"U":type?({base:"B",house:"H",workshop:"W",market:"M",outpost:"P"}[type]):resources[k]?"R":"·";b.setAttribute("aria-label","Lote "+k);b.setAttribute("aria-pressed",String(k===selected));b.onclick=()=>{el("x").value=x;el("z").value=z;drawMap()};el("map").append(b)}}
 function draw(){const v=game.view();drawScene();drawMap();el("status").dataset.status=v.status;el("status").textContent=v.status==="won"?"VITÓRIA":v.status==="lost"?"FIM DE JOGO":"EM JOGO";
 el("metrics").textContent="Ciclo "+v.tickNo+"/"+v.limit+" · população "+v.units.length+"/"+v.cap+" · treino "+v.queue.length+" · influência "+v.influence+" / rival "+v.rival+" · marcos "+v.found.length;
 el("resources").textContent="Estoque: "+Object.entries(v.stock).map(([k,n])=>k+" "+n).join(" · ")+" · trocas "+v.trades+" · pesquisa "+(v.tech?"sim":"não");
 el("units").textContent=v.units.map(u=>"U"+u.id+": "+(u.job?.kind==="gather"?u.job.type:u.job?.kind||"livre")+(u.carry?" transporta "+u.carry:"")).join(" | ");el("feedback").textContent=v.message;
 const old=el("unit").value;el("unit").replaceChildren();for(const u of v.units){let o=document.createElement("option");o.value=u.id;o.textContent="U"+u.id;el("unit").append(o)}if(v.units.some(u=>String(u.id)===old))el("unit").value=old;
 el("undo").disabled=game.save().actions.length===0;for(const b of document.querySelectorAll("[data-action],#build,#gather,#scout,#trade"))b.disabled=v.status!=="playing";if(v.status!=="playing")stop();}
 function save(){try{localStorage.setItem(key,JSON.stringify(game.save()));el("storage").textContent="Progresso salvo.";}catch{el("storage").textContent="Armazenamento indisponível.";}draw()}
 function act(a){if(game.act(a))save();else el("feedback").textContent="Ordem recusada: recursos, ocupação, alcance ou território."}
 const coord=()=>el("x").value+","+el("z").value;
 el("gather").onclick=()=>act("gather:"+el("unit").value+":"+el("resource").value);el("scout").onclick=()=>act("scout:"+el("unit").value+":"+coord());el("build").onclick=()=>act("build:"+el("build-kind").value+":"+coord());el("trade").onclick=()=>act("trade:"+el("from").value+":"+el("to").value);
 for(const b of document.querySelectorAll("[data-action]"))b.onclick=()=>act(b.dataset.action);
 el("play").onclick=()=>{if(!timer){timer=setInterval(()=>act("tick"),900);el("play").disabled=true;el("pause").disabled=false;}};el("pause").onclick=stop;
 for(const f of ["x","z"])el(f).onchange=drawMap;el("reset").onclick=()=>{stop();game=A.create(id);save();stop()};el("undo").onclick=()=>{stop();const rec=game.save();rec.actions.pop();game=A.create(id,rec);save()};
 for(const f of ["flat","dim","camera"])el(f).onchange=drawScene;el("turn").onclick=()=>{view.yaw+=.35;drawScene()};
 r.canvas.addEventListener("keydown",e=>{if(e.key==="Enter"){e.preventDefault();act("tick")}else if(["ArrowLeft","ArrowRight"].includes(e.key)){e.preventDefault();view.yaw+=e.key==="ArrowLeft"?-.35:.35;drawScene()}});
 function frame(){const p=drawScene(),c=r.canvas,gl=c.getContext("webgl");if(r.mode!=="WebGL"||!gl)return {mode:r.mode};gl.finish();const pixels=new Uint8Array(c.width*c.height*4);gl.readPixels(0,0,c.width,c.height,gl.RGBA,gl.UNSIGNED_BYTE,pixels);if(gl.getError()!==gl.NO_ERROR)throw Error("WebGL readback");return {mode:r.mode,camera:R.camera(p,view,c.width,c.height),geometry:p.entities.map(({surface,...e})=>e),pixels,triangles:R.geometry(p).length};}
 window.PlayerAldeiasQA={frame,status:()=>game.view(),mode:()=>r.mode};draw();stop();
})();