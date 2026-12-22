(()=>{'use strict';
let Godot;

const $=(id)=>document.getElementById('godot-'+id),ui=$('inspect');
if (ui) init();

function init(){
 const SVG='http://www.w3.org/2000/svg',MAX_BYTES=16*1024*1024,MAX_ROWS=300,MAX_TRIANGLES=2400;
 const fileInput=$('file'),result=$('result'),run=$('open'),clear=$('clear');
 let generation=0;
 const safe=(x,fallback='—')=>typeof x==='string'&&x.trim()?x.slice(0,180):fallback;
 const fmt=(x)=>Number.isFinite(x)?Number(x.toPrecision(6)).toString():'—';
 const coords=(v)=>Array.isArray(v)||ArrayBuffer.isView(v)?Array.from(v).slice(0,16).map(fmt).join(' · '):'—';
 const list=(node,items,empty)=>{
  node.replaceChildren();for(const value of items.length?items.slice(0,MAX_ROWS):[empty]){
   const li=document.createElement('li');li.textContent=value;node.append(li);
  }
  if(items.length>MAX_ROWS){const li=document.createElement('li');li.textContent=(items.length-MAX_ROWS)+' itens adicionais não exibidos.';node.append(li);}
 };
 const info=(target,pairs)=>{
  target.replaceChildren();for(const [name,value] of pairs){
   const box=document.createElement('div'),dt=document.createElement('dt'),dd=document.createElement('dd');
   dt.textContent=name;dd.textContent=value;box.append(dt,dd);target.append(box);
  }
 };
 function status(msg,error=false){
  const t=$('status');t.textContent=msg;t.dataset.error=String(error);
 }
 function reset(){
  result.hidden=true;
  for(const id of ['counts','tree','node','materials','animations','issues','preview'])$(id).replaceChildren();
  $('preview-wrap').hidden=true;$('pose-controls').hidden=true;$('preview-note').textContent='';
  $('clip').onchange=null;$('seek').oninput=null;$('clip').replaceChildren();
  $('seek').disabled=true;$('seek').value='0';$('time').textContent='0,000 s';
 }
 const disable=(busy)=>{fileInput.disabled=busy;run.disabled=busy||!fileInput.files?.length;clear.disabled=!fileInput.files?.length;};
 fileInput.addEventListener('change',()=>{++generation;reset();disable(false);
  const f=fileInput.files?.[0];status(f?safe(f.name)+' selecionado. Pressione Inspecionar cena.':'Nenhum arquivo selecionado.');
 });
 clear.addEventListener('click',()=>{++generation;fileInput.value='';reset();disable(false);status('Prévia limpa. Nenhum arquivo foi alterado.');});
 run.addEventListener('click',async()=>{
  const f=fileInput.files?.[0];if(!f)return;
  const token=++generation;reset();disable(true);status('Validando conteúdo local…');
  try{
   if(f.size<20||f.size>MAX_BYTES)throw new Error('Selecione um GLB local entre 20 bytes e 16 MiB.');
   if(!/\.glb$/i.test(f.name))throw new Error('Formato ainda não aceito. Exporte como glTF binário (.glb) com os recursos incorporados.');
   if(location.protocol==='file:')throw new Error('Abra pelo servidor local do PLAYER para usar a prévia GLB.');
   Godot=Godot||await import('./godot-glb-import.mjs');
   const buffer=await f.arrayBuffer();if(token!==generation)return;
   const data=Godot.inspectGodotGlb(buffer);
   show(data);
   status(safe(f.name)+' · Prévia pronta. Nenhum arquivo foi alterado ou enviado.');
  }catch(e){if(token!==generation)return;reset();status('Não foi possível inspecionar. '+safe(e?.message,'Erro de leitura.'),true);}
  finally{if(token===generation)disable(false);}
 });
 function show(data){
  const nodes=data.nodes??[],meshes=data.meshes??[],materials=data.materials??[],animations=data.animations??[],warnings=data.warnings??[];
  info($('counts'),[['Nós',nodes.length],['Malhas',meshes.length],['Materiais',materials.length],['Animações',animations.length]]);
  list($('materials'),materials.map((m,i)=>safe(m.name,'Material '+(i+1))+' · cor '+coords(m.baseColor)+' · metal '+fmt(m.metallic)+' · rugosidade '+fmt(m.roughness)), 'Nenhum material declarado.');
  list($('animations'),animations.map((a,i)=>{
   const ch=a.channels??[];const paths=[...new Set(ch.map(c=>safe(c.path)).filter(p=>p!=='—'))].join(', ');
   return safe(a.name,'Animação '+(i+1))+' · '+ch.length+' canal(is)'+(paths?' · '+paths:'');
  }), 'Nenhuma animação declarada.');
  list($('issues'),warnings.map(w=>typeof w==='string'?safe(w):[safe(w?.code,''),safe(w?.message??w?.detail,'')].filter(Boolean).join(' — ')||'Recurso não suportado.'),
       'Nenhum aviso detectado neste importador. Isso não certifica equivalência ao Godot.');
  $('tree').replaceChildren();const buttons=new Map(), byId=new Map(nodes.map(n=>[n.id,n])), children=new Map();
  const top=[];
  for(const n of nodes){
   if(n.parentId===null||n.parentId===undefined||!byId.has(n.parentId)){top.push(n);continue;}
   if(!children.has(n.parentId))children.set(n.parentId,[]);
   children.get(n.parentId).push(n);
  }
  let selected=null,pose=null,framing=null;
  function pick(n){
   selected=n??null;
   for(const [id,b] of buttons)b.setAttribute('aria-pressed',String(id===n?.id));
   const m=typeof n?.mesh==='number'?meshes[n.mesh]:null;
   info($('node'),n?[['Nó',safe(n.name,'ID '+n.id)],['Pai',safe(byId.get(n.parentId)?.name,n.parentId==null?'Sem pai':'ID '+n.parentId)],
     ['Translação local',coords(n.translation)],['Rotação quaternion',coords(n.rotation)],['Escala local',coords(n.scale)],
     ['Matriz local (quando declarada)',coords(n.matrix)],['Matriz global',coords(pose?.[n.id]??n.worldMatrix)],
     ['Malha',m?safe(m.name,'Malha '+n.mesh):'Nenhuma']]:[['Seleção','Nenhum nó de cena.']]);
   framing=preview(nodes,meshes,n?.id,pose,framing);
  }
  let shown=0;const seen=new Set();
  function branch(xs,depth=0){
   const ul=document.createElement('ul');
   if(depth>20)return ul;
   for(const n of xs){
    if(shown>=MAX_ROWS||seen.has(n.id))continue;
    ++shown;seen.add(n.id);
    const li=document.createElement('li'),btn=document.createElement('button');
    btn.type='button';btn.textContent=safe(n.name,'Nó '+n.id)+(n.mesh==null?'':' · malha');
    btn.setAttribute('aria-pressed','false');btn.addEventListener('click',()=>pick(n));buttons.set(n.id,btn);li.append(btn);
    const ch=children.get(n.id);if(ch?.length){const sub=branch(ch,depth+1);if(sub.childElementCount)li.append(sub);}
    ul.append(li);
   }
   return ul;
  }
  $('tree').append(branch(top));
  if(shown<nodes.length){const note=document.createElement('p');note.textContent='Exibição limitada a 300 nós e 21 níveis; '+shown+' de '+nodes.length+' nós visíveis.';$('tree').append(note);}
  if(!nodes.length)$('tree').textContent='Nenhum nó no conjunto inspecionado.';
  const select=$('clip'),seek=$('seek'),clock=$('time');
  function opt(value,label){const el=document.createElement('option');el.value=value;el.textContent=label;select.append(el);}
  opt('','Pose de origem');
  const lengths=[];
  for(let i=0;i<animations.length&&i<MAX_ROWS;i++){
   let limit=0;const a=animations[i];
   for(const ch of a.channels??[]){const q=ch.times;if(q?.length&&Number.isFinite(q[q.length-1]))limit=Math.max(limit,q[q.length-1]);}
   lengths.push(limit);opt(String(i),safe(a.name,'Animação '+(i+1)));
  }
  $('pose-controls').hidden=!lengths.length||typeof Godot.sampleGodotPose!=='function';
  select.onchange=()=>{
   seek.value='0';seek.disabled=select.value==='';
   seek.max=select.value===''?0:lengths[Number(select.value)];
   seek.oninput();
  };
  seek.oninput=()=>{
   try{
    const t=Number(seek.value);clock.textContent=t.toLocaleString('pt-BR',{minimumFractionDigits:3,maximumFractionDigits:3})+' s';
    pose=select.value===''?null:Godot.sampleGodotPose(data,Number(select.value),t);
    pick(selected);
   }catch(e){pose=null;pick(selected);status('Não foi possível visualizar a pose. '+safe(e?.message,'Erro de pose.'),true);}
  };
  pick(top[0]??nodes[0]);result.hidden=false;
 }
 const vec=(p,i)=>ArrayBuffer.isView(p?.[i])||Array.isArray(p?.[i])?Array.from(p[i]).slice(0,3):[p?.[i*3],p?.[i*3+1],p?.[i*3+2]];
 function project(v,m){
  let [x,y,z]=v;if(!v.every(Number.isFinite))return null;
  if(m?.length===16){
   [x,y,z]=[m[0]*x+m[4]*y+m[8]*z+m[12],m[1]*x+m[5]*y+m[9]*z+m[13],m[2]*x+m[6]*y+m[10]*z+m[14]];
  }
  const u=.86*x-.5*z,w=.27*x-.93*y+.47*z;
  return Number.isFinite(u)&&Number.isFinite(w)?[u,w]:null;
 }
 function preview(nodes,meshes,selected,pose,framing){
  let tris=[],captured=0,limited=false;const svg=$('preview');svg.replaceChildren();
  for(const n of nodes){
   const mesh=Number.isSafeInteger(n.mesh)?meshes[n.mesh]:null;
   for(const part of mesh?.primitives??[]){
    const pos=part.positions,vertexCount=Array.isArray(pos?.[0])?pos.length:(pos?.length??0)/3;
    const idx=part.indices,count=idx?.length??vertexCount;
    for(let i=0;i+2<count;i+=3){
     if(captured++>=MAX_TRIANGLES){limited=true;break;}
     const corners=[0,1,2].map(k=>project(vec(pos,idx?idx[i+k]:i+k),(pose?.[n.id]??n.worldMatrix)));
     if(corners.every(Boolean))tris.push({corners,selected:n.id===selected});
    }
    if(limited)break;
   }
   if(limited)break;
  }
  $('preview-wrap').hidden=!tris.length;
  if(!tris.length)return framing;
  let l=Infinity,r=-Infinity,b=Infinity,t=-Infinity;
  for(const {corners} of tris)for(const [x,y] of corners){l=Math.min(l,x);r=Math.max(r,x);b=Math.min(b,y);t=Math.max(t,y);}
  const w=r-l,h=t-b;
  framing=framing??{scale:Math.min(470/Math.max(w,.001),212/Math.max(h,.001)),cx:l+w/2,cy:b+h/2};
  const {scale,cx,cy}=framing;
  for(const {corners,selected:highlight} of tris){
   const q=document.createElementNS(SVG,'polygon');
   q.setAttribute('points',corners.map(([x,y])=>[260+(x-cx)*scale,130+(y-cy)*scale].map(fmt).join(',')).join(' '));
   q.setAttribute('fill',highlight?'#a7f3d0':'#214965');q.setAttribute('fill-opacity',highlight?'.36':'.2');
   q.setAttribute('stroke',highlight?'#a7f3d0':'#75b4d4');q.setAttribute('stroke-width','.9');svg.append(q);
  }
  $('preview-note').textContent='Projeção isométrica diagnóstica, não render do Godot · '+tris.length+' triângulos · câmera fixa na pose inicial.'+(limited?' Prévia limitada aos primeiros '+MAX_TRIANGLES+' triângulos.':'');
  return framing;
 }
}

})();
