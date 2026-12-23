'use strict';
window.playerF4=(()=>{
const ids=[3,13,19,21,27,28];
let game=null;
const stop=()=>{if(game){game.parar();game=null;}};
function need(ok,msg){if(!ok)throw Error(msg);}
function deny(f,re){let s='';try{f();}catch(e){s=e.message;}need(re.test(s),'Controle inválido não foi rejeitado');}
function attach(id,{bar,run,on,status,launch}){
 if(!ids.includes(id))return;
 function output(label){const c=on('canvas');c.className='f3-output';c.setAttribute('aria-label',label);c.hidden=true;bar.append(c);return c;}
 function pixels(c,data,w,h=w){c.width=w;c.height=h;c.hidden=false;c.getContext('2d').putImageData(new ImageData(data,w,h),0,0);}
 if(id===3){
  const host=on('div');host.className='real-game';let ready=null;
  const select=on('select');select.setAttribute('aria-label','Modo de exemplo');
  for(const [v,n] of [['original','Aventura original'],['var','Variação editável']]){const o=on('option',n);o.value=v;select.append(o);}bar.append(select);
  run('Carregar exemplo jogável',()=>{
   const E=PlayerExampleCatalog,M=PlayerMechanics,base=E.project(M,Generos,'aventura'),before=JSON.stringify(base);
   deny(()=>E.change(M,base,'parametro_inexistente=12'),/não reconhecido|não suportado/i);
   ready=select.value==='var'?E.change(M,base,'vidas=4;vel=140'):base;
   need(JSON.stringify(base)===before&&PlayerGameplayAudit.inspect(ready).ok,'Exemplo inválido');
   return ready.nome+' · '+ready.regras.vidas+' vidas · variante em cópia · comando inválido rejeitado.';
  });
  run('Jogar exemplo nativo',()=>{if(!ready)throw Error('Carregue o exemplo antes de jogar');launch(host,status,ready);});bar.append(host);
 }
 if(id===13){
  const c=output('Quadro sintético de rastreamento');
  run('Rastrear sequência de quadros sintética',()=>{
   const T=PlayerTrackingEngine,M=PlayerMotionEngine,w=48,h=32;
   const frame=(x,cut=false)=>{
    const a=new Uint8ClampedArray(w*h*4);for(let j=0;j<h;j++)for(let i=0;i<w;i++){
     const v=cut?240:(x>=0&&j>=10&&j<16&&i>=x&&i<x+6?230:0),k=(j*w+i)*4;a.set([v,v,v,255],k);
    }return a;
   };
   const bg=frame(-1),f1=frame(12),f2=frame(14),cut=frame(-1,true);
   let s=T.update(T.create(),M.compare(bg,f1,w,h),.1);
   s=T.update(s,M.compare(bg,f2,w,h),.2);
   need(s.active.length===1&&s.active[0].points.length===2,'Rota sintética não foi associada');
   deny(()=>T.update(s,M.compare(bg,f2,w,h),.2),/Tempo ou limite inválido/);
   const r=T.update(s,M.compare(f2,cut,w,h),.3);
   need(r.cuts===1&&r.active.length===0&&T.all(r).length===1,'Corte não encerrou trilha');
   pixels(c,f2,w,h);return '1 trilha, 2 quadros associados; troca global encerrou a trilha; PTS repetido recusado. Não abre vídeo ou janela real.';
  });
 }
 if(id===19){
  const cv=output('Trajeto NPC em grade de navegação fictícia');
  run('Calcular rota NPC nativa',()=>{
   const S=PlayerNPCNavigation,grid=['.....','.###.','.....'],a={x:0,y:1},b={x:4,y:1};
   const route=S.path(grid,a,b),bad=S.path(['.....','#####','.....'],{x:0,y:0},{x:4,y:2});
   need(route?.length===7&&bad===null,'Controle de rota divergente');
   cv.width=160;cv.height=96;cv.hidden=false;const ctx=cv.getContext('2d');
   for(let j=0;j<3;j++)for(let i=0;i<5;i++){ctx.fillStyle=grid[j][i]==='#'?'#293145':'#294856';ctx.fillRect(i*32,j*32,31,31);}
   ctx.fillStyle='#4de7d9';for(const p of route)ctx.fillRect(p.x*32+10,p.y*32+10,12,12);
   return 'Rota nativa: 7 posições / 6 passos; parede contínua não tem rota. É grafo 2D, sem rig, NPC 3D ou navmesh.';
  });
 }
 if(id===21){
  const host=on('div');host.className='real-game f4-world';
  run('Abrir mundo cúbico nativo',()=>{
   stop();host.replaceChildren();
   const W=PlayerWorld3D,floor={...W.object('chao',[0,-.5,0]),w:18,d:10,h:1};
   const world={objetos:[floor,W.object('inicio',[-3,.83,0]),W.object('chegada',[3,.83,0])]};
   const p={nome:'Fixture Cubos',mundo3d:world,regras:{vidas:3}};
   const before=JSON.stringify(p),valid=W.audit(world);
   need(valid.ok,valid.errors.join('; '));
   const negative=W.audit({objetos:[...world.objetos,floor]});
   need(!negative.ok&&negative.errors.some(e=>e.includes('interpenetrados')),'Sólido duplicado deveria ser recusado');
   const core=W.create(p);for(let i=0;i<240&&!core.state.fim;i++)core.step({dir:true});
   need(core.state.fim?.venceu&&JSON.stringify(p)===before,'Prova CPU não alcançou a saída ou modificou origem');
   game=Mundo3D.jogar(host,p,{aoFim:r=>{status.textContent=r.venceu?'Vitória 3D no canvas · fixture cúbica':'Fim 3D: '+r.motivo;}});
   return 'Mundo 3D em Canvas 2D/CPU · chegada vence no teste do núcleo · sólido duplicado recusado. Use seta direita.';
  });
  run('Encerrar mundo 3D',()=>{stop();host.replaceChildren();return 'Mundo 3D encerrado.';});
  bar.append(host);
 }
 if(id===27){
  const c=output('Totem procedural CPU');
  run('Renderizar totem procedural',()=>{
   const L=PlayerTotemLOD,p=PlayerTexture.preset('wood',2,13);
   const r=L.render(PlayerTexture,p,'wood',2,{width:96,height:128});
   deny(()=>L.mesh(PlayerTexture,p,'wood',11),/Material ou nível inválido/);
   need(r.triangles>0&&r.vertices>0&&r.pixels.some(Boolean),'Totem não produziu pixels');
   pixels(c,r.pixels,96,128);
   return 'Totem autoral N2 renderizado em CPU · 96×128 · '+r.triangles+' triângulos · nível 11 recusado. Não é render N10 em tempo real.';
  });
 }
 if(id===28){
  const c=output('Material sob luz calculada CPU');
  run('Renderizar luz e oclusão CPU',()=>{
   const L=PlayerSceneLight,M=PlayerTexture,p=M.preset('stone',7,42);
   const N=[0,0,1],U=[1,0,0],V=[0,1,0],o=[0,0,0],s={level:7,exposure:1},C=L.context(s,o,N,U,V),wall=[{min:[-.5,-.5,.1],max:[.5,.5,1]}];
   need(L.blocked(o,N,wall)&&!L.blocked(o,N,[]),'Par obstruído/livre divergente');
   deny(()=>L.render(M,p,C,512),/Resolução de iluminação inválida/);
   const a=L.render(M,p,C,64);pixels(c,a,64);
   return 'Iluminação CPU 64×64, raio obstruído confirmado e controle livre; 512 recusado. Não é o renderer R42 GPU/cascatas ou benchmark FPS.';
  });
 }
}
return {ids,attach,stop};
})();
