'use strict';
window.playerF6=(()=>{
const ids=[36,37,39,40,41,42];
let prefs={layout:'classic',size:null},channel=null;
const touch=()=>({...prefs}),stop=()=>{if(channel){channel.close();channel=null;}};
const encoder=new TextEncoder(),decoder=new TextDecoder();
const ownArt='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><path d="M8 51V25l24-16 24 16v26Z" fill="#122745"/><circle cx="32" cy="31" r="8" fill="#61d8ed"/></svg>';
function ok(x,m){if(!x)throw Error(m);}
function deny(f,re){let e='';try{f();}catch(x){e=x.message;}ok(re.test(e),'Controle inválido: '+e);}
function wav(samples,rate){
 ok(samples instanceof Float32Array&&samples.length&&samples.length<=24000&&rate===16000,'PCM inválido / limite 1,5 s');
 const b=new Uint8Array(44+2*samples.length),d=new DataView(b.buffer);const str=(p,s)=>b.set(encoder.encode(s),p);
 str(0,'RIFF');d.setUint32(4,b.length-8,true);str(8,'WAVEfmt ');d.setUint32(16,16,true);d.setUint16(20,1,true);d.setUint16(22,1,true);d.setUint32(24,rate,true);d.setUint32(28,2*rate,true);d.setUint16(32,2,true);d.setUint16(34,16,true);str(36,'data');d.setUint32(40,b.length-44,true);
 for(let i=0;i<samples.length;i++){ok(Number.isFinite(samples[i])&&Math.abs(samples[i])<=.18,'Pico PCM fora do limite');d.setInt16(44+i*2,Math.round(samples[i]*32767),true);}
 return b;
}
function touchConfig(layout,size){ok(['classic','jump-left'].includes(layout)&&Number.isInteger(size)&&size>=36&&size<=76,'Controles fora da faixa 36–76 px');return {layout,size};}
function applyMessage(state,m){
 if(!m||m.v!==1||typeof m.sender!=='string'||!/^[0-9a-f-]{36}$/.test(m.sender)||!Number.isInteger(m.seq)||m.seq<1||m.seq>999||m.kind!=='increment'||Object.keys(m).length!==4)return false;
 const n=state.get(m.sender)||0;if(m.seq!==n+1||state.size>8&&!state.has(m.sender))return false;state.set(m.sender,m.seq);return true;
}
function attach(id,{bar,run,on,status,launch,download,jump}){
 if(!ids.includes(id))return;
 function select(label,pairs){const a=on('select');a.setAttribute('aria-label',label);for(const [v,label] of pairs){const o=on('option',label);o.value=v;a.append(o);}bar.append(on('small',label),a);return a;}
 if(id===36){
  const kind=select('Som autoral',[['melody','Melodia de quatro notas'],['effect','Moeda · efeito PLAYER']]);
  run('Gerar WAV PCM local',async()=>{
   const N=16000,seconds=1.2,ctx=new OfflineAudioContext(1,N*seconds,N);
   if(kind.value==='effect'){
    const s=Motor.Sons,old={ctx:s.ctx,volume:s.volume,ligado:s.ligado};
    try{s.ctx=ctx;s.volume=.28;s.ligado=true;s.tocar('moeda','macio');}finally{Object.assign(s,old);}
   }else{
    [261.63,329.63,392,523.25].forEach((f,i)=>{const a=ctx.createOscillator(),g=ctx.createGain(),t=i*.23;a.type='sine';a.frequency.value=f;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.09,t+.018);g.gain.linearRampToValueAtTime(0,t+.19);a.connect(g);g.connect(ctx.destination);a.start(t);a.stop(t+.2);});
   }
   const data=(await ctx.startRendering()).getChannelData(0),peak=data.reduce((v,x)=>Math.max(v,Math.abs(x)),0);
   deny(()=>wav(new Float32Array([2]),N),/Pico PCM/);ok(peak>.01&&peak<=.18,'Sinal vazio ou alto demais');
   download(kind.value==='effect'?'player-efeito.wav':'player-melodia.wav',wav(data,N),'audio/wav');
   return 'WAV mono 16 kHz, 1,20 s · pico '+peak.toFixed(3)+' · PCM fora de limite recusado · sem reproduzir som automaticamente.';
  });
 }
 if(id===37){
  let receipt=null;
  run('Consultar prova MOTRIZ descartável',async()=>{
   const r=await fetch('motriz-f6-receipt.json',{credentials:'omit'});ok(r.ok,'Recibo local não disponível');const j=await r.json();
   ok(j.schema==='player.f6.motriz/1'&&j.active===null&&j.versions?.length===2&&j.versions.every(x=>x.state==='candidata'&&x.approved===true)&&j.invalidRejected===true,'Recibo inválido ou fora de escopo');
   receipt=j;return 'MOTRIZ oficial em sandbox: versões '+j.versions.map(x=>x.version).join(' e ')+' provadas, ambas candidatas; contrato inválido recusado. Nenhuma ativa; esta tela lê o recibo, não escreve no MOTRIZ.';
  });
  run('Baixar recibo de contrato e prova',()=>{ok(receipt,'Consulte o recibo antes de exportar');download('player-motriz-prova.json',JSON.stringify(receipt,null,2),'application/json');});
 }
 if(id===39){
  const layout=select('Ordem dos botões de toque',[['classic','Setas primeiro'],['jump-left','Pulo à esquerda']]);
  const size=on('input');size.type='number';size.min=36;size.max=76;size.value=prefs.size||48;size.setAttribute('aria-label','Altura de toque em pixels');bar.append(size);
  run('Guardar controles desta sessão',()=>{
   const next=touchConfig(layout.value,Number(size.value));deny(()=>touchConfig('classic',10),/fora da faixa/);prefs=next;
   return 'Configuração aplicada ao jogo: '+prefs.size+' px; controle fora da faixa recusado. Sem medir bateria ou telefone físico.';
  });
  jump('Abrir teste touch configurado',29);
 }
 if(id===40){
  let local=null,state=new Map(),seq=0;
  const total=on('output','Contador sincronizado: 0');total.setAttribute('aria-label','Contador sincronizado');bar.append(total);
  const draw=()=>{total.textContent='Contador sincronizado: '+[...state.values()].reduce((a,b)=>a+b,0);};
  run('Entrar na sala local de teste',()=>{
   if(local)stop();state=new Map();seq=0;const id=crypto.randomUUID();
   const c=new BroadcastChannel('player-f6-contador');channel=c;local=id;
   c.onmessage=e=>{if(applyMessage(state,e.data))draw();};draw();
   return 'Sala da mesma origem, sem conta/rede. Abra outra aba antes de enviar. O contador não é jogo multiplayer nem reconecta histórico.';
  });
  run('Incrementar e sincronizar',()=>{
   ok(channel&&local,'Entre na sala antes de enviar');
   const m={v:1,kind:'increment',sender:local,seq:++seq};
   ok(applyMessage(state,m),'Sequência local inválida');channel.postMessage(m);draw();
   ok(!applyMessage(state,m)&&!applyMessage(state,{...m,seq:m.seq+2}),'Duplicata ou salto aceito');
   return 'Incremento enviado; replay e salto recusados; cada emissor tem ordem própria.';
  });
 }
 if(id===41){
  const yaw=select('Posição de câmera',[['30','Órbita 30°'],['125','Órbita 125°']]);
  const post=select('Pós-processamento',[['none','Sem efeito'],['amber','Tom quente'],['mono','Monocromático']]);
  const c=on('canvas');c.hidden=true;c.className='f3-output';c.setAttribute('aria-label','Cena de câmera CPU renderizada');bar.append(c);
  const apply=(image,mode)=>{
   ok(['none','amber','mono'].includes(mode),'Filtro não suportado');
   for(let i=0;i<image.data.length;i+=4){const x=image.data[i],y=image.data[i+1],z=image.data[i+2];
    if(mode==='amber'){image.data[i]=x*1.07;image.data[i+2]=z*.86;}
    if(mode==='mono'){const l=.2126*x+.7152*y+.0722*z;image.data[i]=image.data[i+1]=image.data[i+2]=l;}
   }return image;
  };
  run('Renderizar câmera e filtro de cor CPU',()=>{
   const W=PlayerWorld3D,world={ceu:'#293855',objetos:[W.object('chao',[0,-.5,0]),W.object('cubo',[-1,.5,-1]),W.object('moeda',[1,.5,1])]};
   c.width=256;c.height=144;c.hidden=false;const ctx=c.getContext('2d');
   const cam=angle=>({mode:'orbit',azimuth:angle,elevation:32,zoom:1.1});
   Mundo3D.draw(c,world,{orientation:cam(30)});
   const base=ctx.getImageData(0,0,256,144).data;
   Mundo3D.draw(c,world,{orientation:cam(Number(yaw.value))});
   const raw=ctx.getImageData(0,0,256,144),before=raw.data.slice(),processed=apply(raw,post.value),change=processed.data.reduce((n,v,i)=>n+(i%4<3&&v!==before[i]),0);
   const viewDelta=before.reduce((n,v,i)=>n+(i%4<3&&base[i]!==v),0);
   deny(()=>apply(processed,'pathtrace'),/não suportado/);
   ok((post.value==='none')===(!change)&&(yaw.value==='30')===(!viewDelta),'Controle visual divergente');
   ctx.putImageData(processed,0,0);
   return 'Câmera CPU 256×144: '+viewDelta+' canais mudaram com órbita; '+change+' pelo filtro; path tracing indisponível. Zoom ortográfico, não lente física.';
  });
 }
 if(id===42){
  run('Empacotar catálogo autoral local',async()=>{
   const svg=encoder.encode(ownArt),recipe=encoder.encode(JSON.stringify(PlayerTexture.preset('stone',2,19)));
   const assets=[{name:'assets/portal.svg',data:svg},{name:'assets/pedra.json',data:recipe}];
   const meta={schema:'player.local.assets/1',scope:'own-procedural-demo',publication:false,commerce:false,assets:[]};
   for(const a of assets){const bytes=await crypto.subtle.digest('SHA-256',a.data);meta.assets.push({file:a.name,sha256:Array.from(new Uint8Array(bytes),v=>v.toString(16).padStart(2,'0')).join(''),bytes:a.data.length,source:'fixture autoral'});}
   const T=PlayerTexture,zip=T.zipStore([...assets,{name:'manifest.json',data:encoder.encode(JSON.stringify(meta,null,2))}]),unzip=T.unzipStored(zip);
   ok(unzip.size===3&&JSON.parse(decoder.decode(unzip.get('manifest.json'))).assets.length===2,'Catálogo sem manifesto');
   deny(()=>T.zipStore([{name:'../nao-permitido.txt',data:new Uint8Array([1])}]),/Entrada ZIP inválida/);
   download('player-catalogo-autoral.zip',zip,'application/zip');
   return 'Catálogo exportado: 2 assets autorais + manifesto SHA-256, ZIP reabriu e caminho inválido recusado. Sem loja ou publicação.';
  });
 }
}
return {ids,attach,stop,touch};
})();
