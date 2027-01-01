'use strict';
(function(){
const C=SGCore,W=SGWorkspace,R=SGRenderer,G=SGGame,T=PlayerTexture,roles=['piso','parede','detalhe'];
const el=id=>document.getElementById(id),copy=x=>JSON.parse(JSON.stringify(x));
const state={epoch:0,ready:false,mode:'base',scene:null,game:null,renderer:null,manifest:null,receipt:null};
const ids={piso:['floor'],parede:['backwall','leftwall','rightwall','pillar'],detalhe:['metal-stand','metal-sphere']};
const name=(mode,role)=>'Custom'+(mode==='base'?'Source':'Fotriz')+role;
const hex=b=>Array.from(new Uint8Array(b),x=>x.toString(16).padStart(2,'0')).join('');
const sha=async b=>hex(await crypto.subtle.digest('SHA-256',b));
const enc=new TextEncoder();
const sorted=x=>Array.isArray(x)?x.map(sorted):x&&typeof x==='object'?Object.fromEntries(Object.keys(x).sort().map(k=>[k,sorted(x[k])])):x;
function canvas(data,size){const c=document.createElement('canvas');c.width=c.height=size;const ctx=c.getContext('2d',{willReadFrequently:true});if(data)ctx.putImageData(new ImageData(new Uint8ClampedArray(data),size,size),0,0);return c;}
async function imageCanvas(file,dataMap=false){const img=await createImageBitmap(file,dataMap?{colorSpaceConversion:'none'}:{});try{if(img.width!==1024||img.height!==1024)throw Error('Mapa deve ser 1024²: '+file.name);const c=canvas(null,1024);c.getContext('2d').drawImage(img,0,0);return c;}finally{img.close();}}
async function png(c,name){const b=await new Promise(resolve=>c.toBlob(resolve,'image/png'));if(!b)throw Error('PNG indisponível');return new File([b],name+'.png',{type:'image/png'});}
function alias(file,channel){return new File([file],channel+(file.type==='image/png'?'.png':'.jpg'),{type:file.type});}
function sampleRecipe(recipe,map){const c=canvas(T.render(recipe,64,map),64),d=canvas(null,1024),ctx=d.getContext('2d',{willReadFrequently:true});ctx.imageSmoothingEnabled=true;ctx.drawImage(c,0,0,1024,1024);return ctx.getImageData(0,0,1024,1024);}
const lin=x=>{x/=255;return x<=.04045?x/12.92:((x+.055)/1.055)**2.4;};
const srgb=x=>Math.round(255*(x<=.0031308?12.92*x:1.055*x**(1/2.4)-.055));
async function composite(original,recipe,channel){
 const c=await imageCanvas(original,channel!=='albedo'),ctx=c.getContext('2d'),a=ctx.getImageData(0,0,1024,1024),b=sampleRecipe(recipe,channel);
 // Artistic modulation in linear light. Preserve source detail; no claim of physical measurement.
 const mean=[0,0,0];if(channel==='albedo')for(let i=0;i<b.data.length;i+=4)for(let k=0;k<3;k++)mean[k]+=lin(b.data[i+k])/(1024*1024);
 for(let i=0;i<a.data.length;i+=4)for(let k=0;k<3;k++){
  if(channel==='albedo'){const ratio=Math.max(.65,Math.min(1.35,(lin(b.data[i+k])+.03)/(mean[k]+.03)));a.data[i+k]=srgb(Math.min(1,Math.max(0,lin(a.data[i+k])*(1+.25*(ratio-1)))));}
  else a.data[i+k]=Math.round(.75*a.data[i+k]+.25*b.data[i+k]);
 }
 ctx.putImageData(a,0,0);return png(c,channel);
}
async function verifyFiles(manifest,files){
 const by=new Map();for(const f of files){if(by.has(f.name))throw Error('Mapa duplicado: '+f.name);by.set(f.name,f);}
 if(by.size!==manifest.maps.length)throw Error('Selecione exatamente os 13 mapas listados.');
 const result={piso:{},parede:{},detalhe:{}};
 for(const m of manifest.maps){const f=by.get(m.file);if(!f||f.size!==m.size||await sha(await f.arrayBuffer())!==m.sha256)throw Error('Mapa ausente ou SHA divergente: '+m.file);result[m.role][m.channel]=f;}
 return result;
}
async function dielectricMetal(){const c=canvas(null,1024),ctx=c.getContext('2d');ctx.fillStyle='#000';ctx.fillRect(0,0,1024,1024);return png(c,'metallic');}
async function metalFromARM(arm){const c=await imageCanvas(arm,true),ctx=c.getContext('2d'),img=ctx.getImageData(0,0,1024,1024);for(let i=0;i<img.data.length;i+=4){const x=img.data[i+2];img.data[i]=img.data[i+1]=img.data[i+2]=x;}ctx.putImageData(img,0,0);return png(c,'metallic');}
async function materials(files,receipt,renderer,epoch){
 const recipes=receipt.surfaces;
 if(!receipt.complete||receipt.applied||recipes?.map(x=>x.role).join(',')!==roles.join(','))throw Error('Recibo de convergência inválido');
 const packs=[];
 for(const role of roles){
  const rec=recipes.find(x=>x.role===role),recipe=T.importRecipe(rec.recipe),native=T.render(recipe,64,'albedo'),rgb=new Uint8Array(64*64*3);for(let i=0,j=0;i<native.length;i+=4){rgb[j++]=native[i];rgb[j++]=native[i+1];rgb[j++]=native[i+2];}
  if(await sha(rgb)!==rec.albedo_sha256)throw Error('Albedo MOTRIZ divergente');
  const f=files[role],metal=role==='detalhe'?await metalFromARM(f.arm):await dielectricMetal();
  const shared=[alias(f.normal,'normal'),alias(f.ao,'ao'),...(metal?[metal]:[])];
  const base=[alias(f.albedo,'albedo'),alias(f.roughness,'roughness'),...shared];
  const candidate=[await composite(f.albedo,recipe,'albedo'),await composite(f.roughness,recipe,'roughness'),...shared];
  for(const [variant,list] of [['base',base],['factory',candidate]]){
   if(epoch!==state.epoch)throw Error('Prévia obsoleta');
   const id=name(variant,role),channels=await renderer.installMaterial(id,list);
   if(!['albedo','normal','roughness','ao'].every(k=>channels.includes(k))||(metal&&!channels.includes('metallic')))throw Error('Canal PBR ausente');
   packs.push({id,role,variant,channels,sha256:Object.fromEntries(await Promise.all(list.map(async f=>[f.name.split('.')[0],await sha(await f.arrayBuffer())])))});
  }
 }
 return packs;
}
function buildScene(){
 const s=C.blank('Galeria de materiais · laboratório');s.area=18;s.genre='aventura';s.camera='first';s.environment={biome:'flat',sky:'#2c3740',ground:'#303837',light:.52,fog:0,sunDirection:[.4,.8,.35],atmosphere:{count:0,speed:0,size:1,opacity:0,color:'#a3b2bf',reflection:.38,haze:0,seed:1},lights:[{id:'player-lamp',name:'Luz transportada',position:[0,1.65,-3.95],color:'#ffd7a5',intensity:4.8,range:7,enabled:true,attachment:{entityId:'player',localOffset:[0,1.65,.55]}}]};
 s.render={style:'realistic',quality:'medium',level:6,settings:{tiling:1,normalStrength:1,microStrength:.18,shadowStrength:.65,exposure:1.15}};
 const surf=(role,kind,repeat)=>({kind,asset:name('base',role),roughness:.7,metallic:kind==='metal'?0:0,scale:1,finish:'natural',uvMode:'metric-planar',repeatMeters:repeat});
 const env=(id,pos,size,role,kind,repeat,extra={})=>C.entity(id,{role:'environment',position:pos,size,color:'#ffffff',surface:surf(role,kind,repeat),...extra});
 s.entities=[
 env('floor',[0,-.1,1.5],[7,.1,15],'piso','wood',[2.2,2.2],{collision:'decoration',shape:'slab'}),
 env('backwall',[0,0,8.5],[7,4,.25],'parede','stone',[2.5,2.5]),
 env('leftwall',[-3.5,0,1.5],[.25,4,14],'parede','stone',[2.5,2.5]),
 env('rightwall',[3.5,0,1.5],[.25,4,14],'parede','stone',[2.5,2.5]),
 env('pillar',[-2,0,3.3],[.7,2.8,.7],'parede','stone',[1.2,1.2]),
 env('metal-stand',[1.75,0,2.9],[.95,1.25,.95],'detalhe','metal',[1,1]),
 env('metal-sphere',[1.75,1.25,2.9],[.95,.95,.95],'detalhe','metal',[1,1],{shape:'sphere',collision:'decoration',surface:{...surf('detalhe','metal',[1,1]),uvMode:'auto'}}),
 C.entity('player',{role:'character',position:[0,0,-4.5],size:[.45,1.1,.45],body:'kinematic',color:'#baafa2',surface:{kind:'solid',roughness:.7,metallic:0,scale:1}}),
 C.entity('exit',{role:'item',position:[0,0,7.2],size:[.3,.35,.3],shape:'sphere',collision:'decoration',color:'#d6d4c4',surface:{kind:'solid',roughness:.6,metallic:0,scale:1}})
 ];
 s.actors=[{id:'player',kind:'player',speed:2,initial:'idle',home:[0,0,-4.5],route:[[0,0,-4.5]],rules:[]}];
 s.challenge={id:1,mode:'exit',description:'Percorra a galeria de materiais.',seconds:120,targets:['exit']};
 return C.validate(s);
}
function actor(){return state.game.p.entities.find(e=>e.id==='player');}
function lamp(){const l=state.game.p.environment.lights[0];l.enabled=el('lamp').checked;return R.lightWorldPosition(state.game.p,l);}
const view={yaw:0,pitch:0,zoom:1,dynamic:true};
function setMode(mode){if(!state.ready)return;if(!['base','factory'].includes(mode))throw Error('Modo inválido');state.mode=mode;view.advisorSceneKey=(state.receipt?.factory?.pack_sha256||'gallery')+':'+mode;for(const role of roles)for(const id of ids[role]){const e=state.game.p.entities.find(x=>x.id===id);e.surface.asset=name(mode,role);}C.validate(state.game.p);draw();}
function draw(){if(!state.ready)return;lamp();view.pointShadowLightId=el('point-shadow').checked?'player-lamp':undefined;state.game.p.camera=el('camera').value;state.renderer.draw(state.game.p,view);const ps=state.renderer.pointShadowStatus(),ad=state.renderer.frameAdvice();
 el('point-status').textContent=el('point-shadow').checked?(ps.active?'Sombra pontual ativa · '+ps.passes+' passes cumulativos · aproximação experimental.':'Sombra em fallback: '+ps.reason+' (não certificada)'):'Sombra pontual desativada.';
 el('advisor-status').textContent=el('advisor').checked?(ad?.state==='advisory'?'Advisor: '+ad.geometry.triangles+' triângulos · '+ad.materials.length+' materiais no quadro · inventário sem certificação, sem alteração automática.':'Advisor HOLD: '+(ad?.reason||'não disponível')):'Advisor desativado.';
 el('status').textContent=(state.mode==='base'?'PBR original':'PBR minifábrica')+' · '+state.renderer.mode+' · nível 6 prévia · posição '+actor().position.map(x=>x.toFixed(2)).join(', ')+' · '+(state.game.challenge?.status||'jogo');}
function move(x,z,dt=.1){if(!state.ready)return;G.step(state.game,dt,{x,z});draw();}
function reset(){if(!state.ready)return;state.game=G.create(W.create(state.scene));setMode(state.mode);}
function controls(on){for(const id of ['base','factory','lamp','reset','forward','left','right','back','point-shadow','advisor','camera'])el(id).disabled=!on;}
async function build(){
 const epoch=++state.epoch;state.ready=false;controls(false);el('build').disabled=true;el('status').textContent='Verificando materiais…';
 try{
  const manifest=await (await fetch('data/fotriz-pbr-sources.json')).json();const files=await verifyFiles(manifest,[...el('maps').files]);
  const request={schema:'player.visual.factory/1',palette:el('palette').value.split(',').map(x=>x.trim()),seed:123,style:'natureza',explore:true,lanes:{piso:{mode:'madeira',finish:'fosco'},parede:{mode:'pedra',finish:'natural'},detalhe:{mode:'granulado',finish:'acetinado'}}};
  const response=await fetch('/api/player/visual/factory',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(request)});const data=await response.json();if(!response.ok||!data.ok)throw Error(data.erro||'Minifábrica indisponível');
  const r=state.renderer||R.create(el('scene'));state.renderer=r;if(r.mode!=='WebGL')throw Error('WebGL indisponível: comparação PBR em HOLD');
  const packs=await materials(files,data.result,r,epoch);if(epoch!==state.epoch)return;
  state.scene=buildScene();state.game=G.create(W.create(state.scene));state.manifest=manifest;state.receipt={factory:data.result,materials:packs};state.ready=true;state.renderer.enableFrameAdvisor(el('advisor').checked);controls(true);setMode('factory');el('scene').focus();
 }catch(e){if(epoch===state.epoch){state.ready=false;controls(false);el('status').textContent='HOLD: '+e.message;}}
 finally{if(epoch===state.epoch)el('build').disabled=false;}
}
el('point-shadow').onchange=draw;el('camera').onchange=draw;el('advisor').onchange=()=>{if(state.renderer)state.renderer.enableFrameAdvisor(el('advisor').checked);draw();};el('build').onclick=build;el('base').onclick=()=>setMode('base');el('factory').onclick=()=>setMode('factory');el('lamp').onchange=draw;el('reset').onclick=reset;
el('forward').onclick=()=>move(0,1,.25);el('back').onclick=()=>move(0,-1,.25);el('left').onclick=()=>move(-1,0,.25);el('right').onclick=()=>move(1,0,.25);
const directions={w:[0,1],s:[0,-1],a:[-1,0],d:[1,0],ArrowUp:[0,1],ArrowDown:[0,-1],ArrowLeft:[-1,0],ArrowRight:[1,0]};
el('scene').addEventListener('keydown',e=>{const d=directions[e.key];if(d){e.preventDefault();move(...d,.1);}});
function frame(){if(!state.ready)throw Error('Sem prévia');draw();const c=state.renderer.canvas,gl=c.getContext('webgl');gl.finish();const pixels=new Uint8Array(c.width*c.height*4);gl.readPixels(0,0,c.width,c.height,gl.RGBA,gl.UNSIGNED_BYTE,pixels);if(gl.getError()!==gl.NO_ERROR)throw Error('Falha WebGL');return {png:c.toDataURL('image/png'),pixels,pose:copy(actor().position),rotation:actor().rotationY,camera:R.camera(state.game.p,view,c.width,c.height),light:{...copy(state.game.p.environment.lights[0]),position:lamp()},pointShadow:state.renderer.pointShadowStatus(),advice:state.renderer.frameAdvice(),materialAudit:SGTexture.auditScene(state.game.p,id=>state.renderer.materialStatus(id,6),state.renderer.mode)};}
window.FotrizSceneLab={ready:()=>state.ready,mode:setMode,move,reset,frame,receipt:()=>state.receipt,geometry:()=>state.game.p.entities.map(({surface,...e})=>e),setLamp:on=>{el('lamp').checked=on;draw();},setPointShadow:on=>{el('point-shadow').checked=on;draw();},setCamera:mode=>{if(!['first','third'].includes(mode))throw Error('Câmera inválida');el('camera').value=mode;draw();},setAdvisor:on=>{el('advisor').checked=on;state.renderer.enableFrameAdvisor(on);draw();},sceneSnapshot:()=>copy(state.game.p),renderer:()=>state.renderer.mode,shadow:()=>state.renderer.shadows};
})();