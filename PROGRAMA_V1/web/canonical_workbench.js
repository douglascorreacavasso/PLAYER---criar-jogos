'use strict';
(function(){
 const C=globalThis.PlayerCanonicalProject,$=id=>document.getElementById(id);
 let s, disk=0, selected=null, savedRevision=null,busy=false;
 const uid=()=> 'p-'+(globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+'-'+Math.random().toString(36).slice(2));
 const fresh=()=>C.blank('Novo projeto',uid());
 const dirty=()=>savedRevision!==s.get().revision;
 const confirmDiscard=()=>!dirty()||confirm('Descartar alterações não salvas nesta bancada?');
 function status(msg){$('status').textContent=msg;}
 function use(p,rev=0){s=C.store(p);disk=rev;savedRevision=rev?p.revision:null;selected=null;render();}
 async function api(action,body={}){const res=await fetch('/api/player/canonical/'+action,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});const data=await res.json();if(!res.ok||!data.ok)throw Error(data.erro||'Falha da API');return data;}
 function command(kind,params={}){const p=s.get();s.apply({kind,expectedRevision:p.revision,sceneId:p.activeScene,...params});render();}
 function action(id,fn){$(id).addEventListener('click',async()=>{if(busy)return;busy=true;try{await fn();}catch(e){status(e.message);}finally{busy=false;}});}
 function row(parent,name,active,fn){const b=document.createElement('button');b.textContent=name;b.setAttribute('aria-current',String(active));b.onclick=()=>{if(!busy)try{fn();}catch(e){status(e.message);}};parent.append(b);}
 const fields=['X','Y','Z','Largura','Altura','Profundidade'];
 fields.forEach((f,i)=>{const label=document.createElement('label');label.textContent=f;const input=document.createElement('input');input.type='number';input.step='any';input.id='v'+i;label.append(input);$('transform').append(label);});
 function render(){
  const p=s.get(),scene=p.scenes.find(x=>x.id===p.activeScene),e=scene.entities.find(x=>x.id===selected);if(!e)selected=null;
  $('projectname').value=p.name;$('scenes').replaceChildren();$('entities').replaceChildren();
  p.scenes.forEach(sc=>row($('scenes'),sc.name+' · '+sc.dimension,sc.id===scene.id,()=>{selected=null;command('scene.select',{sceneId:sc.id});}));
  scene.entities.forEach(ent=>row($('entities'),ent.name,ent.id===selected,()=>{selected=ent.id;render();}));
  $('inspector').disabled=!e;$('remove').disabled=!e;$('recover').disabled=disk<2;
  $('entityname').value=e?.name||'';fields.forEach((_,i)=>$('v'+i).value=e?(i<3?e.transform.position[i]:e.transform.size[i-3]):'');
  $('meta').textContent='Revisão de edição '+p.revision+' · disco '+disk+' · '+(dirty()?'alterações não salvas':'salvo')+' · '+scene.units;
  $('diagnostics').textContent=(p.extensions?.diagnostics||[]).map(d=>d.code+': '+d.message).join('\n')||'Sem diagnósticos de importação.';
  const svg=$('viewport'),ns='http://www.w3.org/2000/svg';svg.replaceChildren();
  const extent=Math.max(5,...scene.entities.map(o=>Math.max(Math.abs(o.transform.position[0])+o.transform.size[0]/2,Math.abs(o.transform.position[2])+o.transform.size[2]/2))),scale=155/extent;
  for(const o of scene.entities){const {position,size}=o.transform,r=document.createElementNS(ns,'rect');r.setAttribute('x',300+(position[0]-size[0]/2)*scale);r.setAttribute('y',180+(position[2]-size[2]/2)*scale);r.setAttribute('width',Math.max(1,size[0]*scale));r.setAttribute('height',Math.max(1,size[2]*scale));r.setAttribute('fill',o.id===selected?'#60e7c8':'#536c89');r.setAttribute('stroke','#e7f0fc');const title=document.createElementNS(ns,'title');title.textContent=o.name;r.append(title);r.onclick=()=>{if(!busy){selected=o.id;render();}};svg.append(r);}
 }
 async function refresh(){const data=await api('list');const sel=$('projects');sel.replaceChildren();for(const p of data.projects){const o=document.createElement('option');o.value=p.id;o.textContent=p.nome+(p.erro?' (erro)':'');sel.append(o);}}
 action('new',()=>{if(confirmDiscard()){use(fresh());status('Novo documento independente.');}});
 $('import').addEventListener('change',async()=>{if(busy)return;const file=$('import').files[0];if(!file)return;busy=true;try{if(!confirmDiscard())return;if(file.size>10000000)throw Error('Arquivo acima do limite de 10 MB');const result=C.migrate(JSON.parse(await file.text()));const p=result.project;p.id=uid();p.revision=0;use(p);status('Importado como nova cópia; original intacto.');}catch(e){status(e.message);}finally{$('import').value='';busy=false;}});
 action('refresh',refresh);action('open',async()=>{if(!$('projects').value||!confirmDiscard())return;const d=await api('read',{id:$('projects').value});use(d.document,d.diskRevision);status('Documento aberto.');});
 action('save',async()=>{const p=s.get(),d=await api('save',{document:p,diskRevision:disk});disk=d.diskRevision;savedRevision=p.revision;render();status('Salvo no disco.');await refresh();});
 action('recover',async()=>{if(!confirm('Restaurar a versão de disco anterior? Alterações não salvas serão descartadas.'))return;const d=await api('recover',{id:s.get().id,diskRevision:disk});use(d.document,d.diskRevision);status('Checkpoint restaurado.');});
 action('export',()=>{const url=URL.createObjectURL(new Blob([s.serialize()],{type:'application/json'})),a=document.createElement('a');a.href=url;a.download=s.get().id+'.player.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);});
 action('undo',()=>{s.undo(s.get().revision);render();});action('redo',()=>{s.redo(s.get().revision);render();});
 action('rename',()=>command('project.rename',{name:$('projectname').value}));
 action('addscene',()=>command('scene.add',{id:uid(),name:'Cena '+(s.get().scenes.length+1),dimension:$('dimension').value}));
 action('addentity',()=>{const id=uid();command('entity.add',{entity:{id,name:'Caixa',parent:null,transform:{position:[0,0,0],rotation:[0,0,0,1],size:[1,1,1],pivot:'center'},components:{geometry:{shape:'box'}},assetRefs:[]}});selected=id;render();});
 action('remove',()=>{if(selected&&confirm('Remover entidade selecionada?'))command('entity.remove',{entityId:selected});});
 action('apply',()=>{const p=s.get(),e=p.scenes.find(x=>x.id===p.activeScene).entities.find(x=>x.id===selected);if(!e)return;const inputs=fields.map((_,i)=>$('v'+i));if(inputs.some(i=>i.value===''||!Number.isFinite(i.valueAsNumber)))throw Error('Preencha todos os campos numéricos.');const v=inputs.map(i=>i.valueAsNumber),name=$('entityname').value;
  const t={...e.transform,position:v.slice(0,3),size:v.slice(3)};const draft=C.store(p);draft.apply({kind:'entity.transform',expectedRevision:p.revision,sceneId:p.activeScene,entityId:selected,transform:t});draft.apply({kind:'entity.rename',expectedRevision:p.revision+1,sceneId:p.activeScene,entityId:selected,name});
  s.apply({kind:'entity.transform',expectedRevision:p.revision,sceneId:p.activeScene,entityId:selected,transform:t});s.apply({kind:'entity.rename',expectedRevision:p.revision+1,sceneId:p.activeScene,entityId:selected,name});render();});
 window.addEventListener('beforeunload',e=>{if(dirty()){e.preventDefault();e.returnValue='';}});
 use(fresh());refresh().catch(e=>status('API local indisponível: '+e.message));
})();
