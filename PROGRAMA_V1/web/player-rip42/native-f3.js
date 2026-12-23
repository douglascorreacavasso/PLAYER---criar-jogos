'use strict';
window.playerF3=(()=>{
const ids=[6,8,9,11,12,16,17,24];
const equal=(x,y)=>JSON.stringify(x)===JSON.stringify(y);
function deny(fn,match){let message='';try{fn()}catch(e){message=e.message;}if(!message||!match.test(message))throw Error('Controle inválido não foi rejeitado como esperado');return message;}
function must(ok,msg){if(!ok)throw Error(msg);}
function attach(id,{bar,run,on,project,download,jump,setHud}){
 if(!ids.includes(id))return;
 function choice(label,values){
  const select=on('select');select.setAttribute('aria-label',label);
  for(const [v,t] of values){const o=on('option',t);o.value=v;select.append(o);}
  bar.append(on('small',label),select);return select;
 }
 function panel(label){
  const cv=on('canvas');cv.setAttribute('aria-label',label);cv.className='f3-output';cv.hidden=true;bar.append(cv);return cv;
 }
 function rgba(cv,pixels,n){
  must(pixels.length===n*n*4,'RGBA fora da dimensão');cv.width=cv.height=n;cv.hidden=false;
  cv.getContext('2d').putImageData(new ImageData(pixels,n,n),0,0);
 }
 if(id===6){
  const cv=panel('HUD gerado pelo motor original');
  const theme=choice('Tema HUD',Hud.ESTILOS.tema.map(x=>[x.id,x.nome]));
  const life=choice('Vidas HUD',Hud.ESTILOS.vida.map(x=>[x.id,x.nome]));
  const score=choice('Pontos HUD',Hud.ESTILOS.pontos.map(x=>[x.id,x.nome]));
  function settings(){return {tema:theme.value,vida:life.value,pontos:score.value,tempo:'relogio'};}
  function proof(){
   const cfg=settings();cv.width=400;cv.height=65;cv.hidden=false;const ctx=cv.getContext('2d');
   const sample={vidas:2,pontos:40,moedas:2,totalMoedas:4,t:2,combo:1},r={vidas:3,tempo:8};
   Hud.desenhar(ctx,400,65,sample,{vida:'nenhum',pontos:'nenhum',tempo:'nenhum'},r);
   must(!ctx.getImageData(0,0,400,65).data.some(Boolean),'HUD oculto não está vazio');
   Hud.desenhar(ctx,400,65,sample,cfg,r);
   const alpha=ctx.getImageData(0,0,400,65).data.reduce((n,a,i)=>n+(i%4===3&&a?1:0),0);
   must(alpha>0,'HUD visível não desenhou');return alpha;
  }
  run('Renderizar HUD nativo',()=>proof()+' pixels não transparentes; controle oculto = 0.');
  run('Aplicar estilo ao jogo desta sessão',()=>{proof();setHud(settings());return 'HUD aplicado em memória. O estilo não integra o checkpoint F3.';});
  jump('Jogar com o HUD',29);
 }
 if(id===8){
  const n=choice('Perfil da malha',Array.from({length:10},(_,i)=>[i+1,'N'+(i+1)]));n.value='5';
  run('Gerar perfil nativo',()=>{
   const level=Number(n.value),p=PlayerTexture.inspectProfile(PlayerTexture.preset('stone',level));
   deny(()=>PlayerMesh.example(11),/Nível inválido/);
   must(p.level===level&&!p.certified,'Perfil inválido');
   if(level>=8)return 'N'+level+': metadados da receita apenas; geração de malha alta indisponível nesta gaveta por limite de custo. N11 recusado. Sem certificação AAA.';
   const mesh=PlayerMesh.example(level),low=PlayerMesh.example(1);
   must(PlayerMesh.inspect(mesh).ok,'Malha inválida');
   return 'N'+level+' procedural: '+mesh.v.length+' vértices / '+mesh.f.length+' triângulos; N1 '+low.f.length+' triângulos. N11 recusado. Sem certificação visual N10/AAA.';
  });
 }
 if(id===9){
  const n=choice('Primitiva autoral',[['cube','Cubo'],['sphere','Esfera-base'],['plane','Plano']]);
  run('Inspecionar topologia de malha',()=>{
   const m=PlayerMesh.primitive(n.value),copies=JSON.parse(JSON.stringify(m));
   const r=PlayerTopologyEngine.report(PlayerMesh,m);
   const bad=PlayerTopologyEngine.report(PlayerMesh,{v:[[0,0,0]],f:[[0,1,2]]});
   must(r.ok&&!bad.ok&&equal(m,copies),'Controle de topologia divergente');
   return r.basic.vertices+' vértices, '+r.basic.faces+' triângulos, '+r.components.length+' componente(s); face com índices inválidos recusada. Sem teste de auto-interseção.';
  });
 }
 if(id===11){
  const size=choice('Resolução de textura',[['64','64 px'],['128','128 px'],['256','256 px']]);
  const map=choice('Mapa de textura',[['albedo','Albedo'],['normal','Normal'],['roughness','Rugosidade']]);
  const cv=panel('Mapa procedural renderizado');
  run('Renderizar mapa nativo',()=>{
   const p=PlayerTexture.preset('brick',8,42),n=Number(size.value),out=PlayerTexture.render(p,n,map.value);
   deny(()=>PlayerTexture.render(p,4096,map.value),/64 a 2048/);
   rgba(cv,out,n);return 'Textura '+map.value+' '+n+'×'+n+' px renderizada. 4096 px recusados no motor. Não representa material capturado.';
  });
 }
 if(id===12){
  const cv=panel('Normal do laboratório de superfícies');
  const weather=choice('Condição sintética',[['none','Sem efeito'],['wet','Úmido']]);
  const code=()=>({texture:PlayerTexture,layer:PlayerLayerEngine,weather:PlayerWeatherEngine,erosion:PlayerErosionEngine,validation:PlayerMapValidation});
  run('Processar sete mapas nativos',()=>{
   const r=PlayerSurfacePipeline.run(code(),{size:64,blend:.25,weather:weather.value,intensity:.3,iterations:2});
   deny(()=>PlayerSurfacePipeline.run(code(),{size:1024}),/64 a 512/);
   must(Object.keys(r.output).length===7&&r.erosion.massError<1e-6,'Perda de massa de fixture fora da tolerância');
   rgba(cv,r.output.normal,64);return '7 mapas reais em 64×64, 2 passos, resíduo de massa '+r.erosion.massError.toExponential(2)+'; 1024 px recusados nesta bancada.';
  });
 }
 if(id===16){
  run('Calibrar trajetória autoral',()=>{
   const P=PlayerPhysicsRecognition,points=Array.from({length:11},(_,i)=>{const t=i/10;return {time:t,center:[.4,.6-.55*t+.5*1.1*t*t]};});
   const fit=P.fit(points),r=P.calibrate(fit,500,{fixedCamera:true,verifiedObject:true});
   deny(()=>P.calibrate(fit,500,{fixedCamera:false,verifiedObject:true}),/Confirme câmera fixa/);
   must(r.gravidade===550&&r.pulo===275&&fit.rmse<1e-10,'Parâmetros divergentes');
   return 'Trajetória sintética: 550 px/s² e 275 px/s; RMSE '+fit.rmse.toExponential(2)+'. Sem câmera fixa o motor recusou; não mediu a gravidade de um jogo real.';
  });
 }
 if(id===17){
  run('Provar fusão e desfazer em cópia',()=>{
   const A=PlayerComponentMemory,B=PlayerComponentFusion,norm=PlayerTexture.normalize;
   const src={...project(),id:'fixture-src'},target={...project(),id:'fixture-target'},saved=JSON.parse(JSON.stringify(target));
   const packet=A.capture(src,{phase:true,name:'Fase de fixture'},norm);
   const plan=B.prepare(A,target,packet,norm);B.commit(target,plan);
   const stale=deny(()=>B.commit(target,plan),/Projeto alterado/);
   must(target.fases.length===2,'Fusão não acrescentou uma fase');B.undo(target,plan);
   must(equal(saved,target),'Rollback não voltou à cópia inicial');
   return 'Uma fase acrescentada e desfeita em cópia; versão obsoleta recusada ('+stale+'). Projeto aberto intacto.';
  });
 }
 if(id===24){
  const n=choice('Exemplo nativo',[['plataforma','Ilhas de salto'],['aventura','Câmara da chave'],['labirinto','Caminhos cruzados']]);
  run('Validar exemplo original da biblioteca',()=>{
   const lib=PlayerExampleCatalog,p=lib.project(PlayerMechanics,Generos,n.value),report=PlayerGameplayAudit.inspect(p);
   deny(()=>lib.project(PlayerMechanics,Generos,'id-inexistente'),/Exemplo inexistente/);
   must(report.ok&&lib.entries(PlayerMechanics).length===12,'Catálogo ou fase inválida');
   return p.nome+' validado; 12 modelos catalogados, ID desconhecido recusado. Nenhum projeto substituído.';
  });
  run('Baixar cópia JSON do exemplo',()=>{
   const p=PlayerExampleCatalog.project(PlayerMechanics,Generos,n.value);
   must(PlayerGameplayAudit.inspect(p).ok,'Fase inválida');download('player-exemplo.json',JSON.stringify(p),'application/json');return 'Exemplo nativo salvo como JSON, não executável.';
  });
 }
}
return {ids,attach};
})();
