'use strict';
window.playerF5=(()=>{
const ids=[10,30,32,33,34,38];
const clone=x=>JSON.parse(JSON.stringify(x));
function ok(value,message){if(!value)throw Error(message);}
function deny(fn,re){let text='';try{fn()}catch(e){text=e.message;}ok(re.test(text),'Negativo inesperado: '+text);}
function attach(id,{bar,run,on,download}){
 if(!ids.includes(id))return;
 if(id===10){
  const c=on('canvas');c.hidden=true;c.className='f3-output';c.setAttribute('aria-label','Cena autoral para comparação local');bar.append(c);
  run('Reconhecer mudança e marcar fase fictícia',()=>{
   const M=PlayerMimetismo,w=32,h=18,blank=new Uint8ClampedArray(w*h*4),a=blank.slice(),b=blank.slice();
   for(let i=3;i<a.length;i+=4){a[i]=b[i]=255;}
   for(let y=6;y<12;y++)for(let x=8;x<15;x++)for(let valid=0;valid<3;valid++){a[(y*w+x)*4+valid]=220;b[(y*w+x+2)*4+valid]=220;}
   const s=M.signature(a,w,h),t=M.signature(b,w,h),diff=M.difference(s,t);
   const obs=PlayerObservationPipeline.analyze({motion:PlayerMotionEngine,tracking:PlayerTrackingEngine,behavior:PlayerBehaviorEngine},[{time:0,rgba:a},{time:.1,rgba:b}],w,h);
   let grid=M.paint(M.blank(),2,15,'P');const bad=grid.slice();
   grid=M.paint(grid,28,15,'F');for(let x=0;x<w;x++)grid=M.paint(grid,x,16,'#');
   const phase=M.phase({name:'Fixture de marcação',source:'synthetic',grid});
   deny(()=>M.phase({source:'synthetic',grid:bad}),/exatamente um início/);
   ok(diff>0&&M.difference(s,s)===0&&phase.mapa.length===18&&obs.events.length===1,'Controle visual divergente');
   c.width=w;c.height=h;c.hidden=false;c.getContext('2d').putImageData(new ImageData(b,w,h),0,0);
   return 'Mudança '+(100*diff).toFixed(2)+'% na assinatura; identidade 0%; '+obs.events[0].regions.length+' regiões; fase manual 32×18, sem chegada recusada. Sem leitura de tela externa.';
  });
 }
 if(id===30){
  let snapshot=null;
  run('Montar hierarquia canônica e provar revisão',()=>{
   const C=PlayerCanonicalProject,start=C.blank('Fixture hierárquica','f5-canonical'),S=C.store(start);
   const make=(id,parent)=>({id,name:id,parent,transform:{position:[0,0,0],rotation:[0,0,0,1],size:[1,1,1],pivot:'center'},components:{},assetRefs:[]});
   for(const [dim,label] of [['1D','linha'],['2D','mapa']])S.apply({kind:'scene.add',id:label,name:label,dimension:dim,expectedRevision:S.get().revision});
   for(const [eid,parent] of [['pai',null],['filho','pai']])S.apply({kind:'entity.add',sceneId:'scene-1',entity:make(eid,parent),expectedRevision:S.get().revision});
   deny(()=>S.apply({kind:'entity.reparent',sceneId:'scene-1',entityId:'pai',parent:'filho',expectedRevision:S.get().revision}),/Hierarquia inválida/);
   deny(()=>S.apply({kind:'project.rename',name:'Obsoleto',expectedRevision:0}),/Conflito de revisão/);
   const round=C.migrate(JSON.parse(S.serialize())).project;
   const undo=S.undo(S.get().revision),redo=S.redo(undo.revision);
   ok(undo.scenes[0].entities.length===1&&redo.scenes[0].entities[1].parent==='pai'&&JSON.stringify(C.validate(round))===JSON.stringify(round)&&start.scenes[0].entities.length===0,'Round-trip canônico divergente');
   snapshot=S.serialize();
   return 'Hierarquia 1D/2D/3D reabre em JSON; desfazer/refazer comprovados; ciclo e revisão obsoleta recusados. Não compila runtime universal.';
  });
  run('Baixar hierarquia JSON',()=>{ok(snapshot,'Gere a hierarquia primeiro');download('player-hierarquia-f5.json',snapshot,'application/json');return 'Cópia JSON da fixture canônica.';});
  const fi=on('input');fi.type='file';fi.accept='.json,application/json';fi.setAttribute('aria-label','Reabrir JSON da hierarquia');bar.append(fi);
  run('Reabrir JSON canônico selecionado',async()=>{
   const f=fi.files[0];ok(f&&f.size<2_000_000,'Escolha JSON de até 2 MB');
   const body=JSON.parse(await f.text());ok(body.schema===PlayerCanonicalProject.SCHEMA,'Somente JSON canônico nesta banca');
   const p=PlayerCanonicalProject.validate(body);
   return p.scenes.length+' cenas validadas na cópia selecionada; nenhuma escrita no original.';
  });
 }
 if(id===32){
  let receipt=null;
  run('Consultar grafo oficial e validar recibo',async()=>{
   const D=DevelopmentGraph,resp=await fetch('../data/player_learning_graph.json',{credentials:'omit'});
   ok(resp.ok,'Grafo oficial indisponível');const g=D.validate(await resp.json()),before=JSON.stringify(g);
   const root=g.focus[0],neighbors=D.related(g,root),items=D.search(g,'projeto');
   const invalid=clone(g);invalid.edges.push({source:root,target:'id-inexistente-f5',relation:'fixture'});
   deny(()=>D.validate(invalid),/Aresta inválida/);
   ok(g.nodes.length>1&&neighbors.length>0&&JSON.stringify(g)===before,'Grafo ou controle divergente');
   receipt={schema:'player.f5.graph-receipt/1',source:'PLAYER:PROGRAMA_V1/web/data/player_learning_graph.json',sourceId:g.id,focus:root,nodes:g.nodes.length,edges:g.edges.length,related:neighbors.length,matches:items.length,originalChanged:false,trained:false};
   return g.nodes.length+' nós e '+g.edges.length+' relações da fonte oficial; '+neighbors.length+' vizinhos em '+root+'; aresta inválida recusada; sem treino.';
  });
  run('Baixar recibo da consulta',()=>{ok(receipt,'Consulte o grafo antes de baixar');download('player-grafo-recibo-f5.json',JSON.stringify(receipt,null,2),'application/json');return 'Recibo salvo; grafo original não modificado.';});
 }
 if(id===33){
  const a=on('a','Abrir diagnóstico R42 oficial');a.className='btn';a.href='../shadow-check.html';bar.append(a);
  run('Consultar limite de fallback gráfico',()=>{
   const G=PlayerMeshGPU,r=G.qualityLimits(512,6),low=G.qualityLimits(256,4);
   ok(r.shadowSize===512&&r.advanced&&low.shadowSize===0&&!low.advanced,'Controle de fallback gráfico divergente');
   return 'Política R42: capacidade 512/6 habilita sombra 512; perfil 256/4 desativa. São entradas sintéticas, não GPU ou FPS medidos.';
  });
 }
 if(id===34){
  const c=on('canvas');c.className='f3-output';c.hidden=true;c.setAttribute('aria-label','LUT BRDF calculada em CPU');bar.append(c);
  run('Calcular LUT BRDF e sonda CPU',()=>{
   const G=PlayerMeshGPU,R=PlayerSceneOptics,o=[0,0,0],u=[0,0,1],box=[{min:[-1,-1,2],max:[1,1,3],i:'fixture',color:'#4687a0'}],p=R.probe(o,u,u,box),empty=R.probe(o,u,u,[]);
   deny(()=>R.ray(o,[0,0,0],box),/Direção inválida/);
   const lut=G.brdfLUT(16,64);
   ok(lut.data.length===16*16*4&&p.hits===5&&empty.hits===0,'Controle BRDF/sonda divergente');
   c.width=c.height=16;c.hidden=false;c.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(lut.data),16,16),0,0);
   return 'LUT GGX BRDF 16×16 CPU; sonda 5/5 raios versus vazio 0/5; raio sem direção recusado. Não mede material real.';
  });
 }
 if(id===38){
  let state=null;
  const ask=condition=>({label:condition?'Abrir cofre':'Pedir mapa',text:condition?'Você trouxe o selo.':'Leve um mapa do jardim.',when:{seals:condition?1:0,flag:''},complete:!condition,reward:{bonus:condition?0:5,flag:condition?'':'mapa'}});
  run('Abrir diálogo ramificado fictício',()=>{
   const T=SGTemplates,p=T.template('quest');
   p.npcs=[{id:'bimo',name:'Bimo',x:75,y:215,color:'#4d8fd2',dialogue:'Olá, explorador.',choice:true,branches:[ask(false),ask(true)]}];
   const bad=clone(p);bad.npcs[0].branches[0].reward.bonus=-1;
   deny(()=>T.validate(bad),/Ramificação inválida/);
   state=T.create(p);T.tick(state,{action:true});
   ok(state.npcChoice?.indices.length===1&&state.npcChoice.indices[0]===0,'Condições do diálogo divergentes');
   return 'Diálogo nativo: opção Pedir mapa disponível; Abrir cofre bloqueado sem selo. Recompensa inválida recusada.';
  });
  run('Escolher Pedir mapa',()=>{
   ok(state?.npcChoice,'Abra o diálogo antes de escolher');SGTemplates.tick(state,{n1:true});
   ok(state.npcFlags.includes('mapa')&&state.bonus===5&&state.npcProgress===1,'Efeito de diálogo divergente');
   const before=state.bonus;SGTemplates.tick(state,{n1:true});ok(state.bonus===before,'Recompensa duplicada');
   return state.npcMessage.text+' Bônus '+state.bonus+' concedido uma vez. Diálogo declarativo, sem IA.';
  });
 }
}
return {ids,attach};
})();
