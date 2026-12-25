'use strict';
(()=>{
 const $=id=>document.getElementById(id);
 let staged=null,connected=false,busy=false,token='',screen=null;
 const runtime=$('android-real');if(!runtime)return;
 // Separate preflight: existing APK installation remains unchanged.
 const bundle=document.createElement('div');
 bundle.className='actions';
 const input=document.createElement('input');input.type='file';input.accept='.apk,.apkm,.xapk,.apks';input.setAttribute('aria-label','Pacote Android para auditoria');input.id='runtime-bundle-file';
 const pins=document.createElement('input');pins.placeholder='SHA-256 certificados (opcional, separados por vírgula)';pins.setAttribute('aria-label','Certificados confiáveis');pins.maxLength=1024;
 const auditButton=document.createElement('button');auditButton.id='runtime-bundle-audit';auditButton.type='button';auditButton.textContent='Auditar APK / APKM / XAPK / APKS (sem instalar)';
 bundle.append(input,pins,auditButton);$('runtime-local-apk').parentElement.after(bundle);
 const state=s=>$('runtime-state').textContent=s;
 const activeControls=['runtime-list','runtime-stop','runtime-screen','runtime-stage','runtime-install','runtime-discard','runtime-cache'];
 const controls=['runtime-bundle-audit','runtime-connect','runtime-doctor','runtime-receipts',...activeControls];
 const renderControls=()=>{for(const id of controls)$(id).disabled=busy||!token||(activeControls.includes(id)&&!connected)||((['runtime-install','runtime-discard'].includes(id))&&!staged)||(id==='runtime-connect'&&connected);};
 function download(name,content){let b=new Blob([JSON.stringify(content,null,2)],{type:'application/json'}),u=URL.createObjectURL(b),a=document.createElement('a');a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);}
 async function call(action,body={}){
  const r=await fetch('android-api/'+action,{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token},body:JSON.stringify(body),credentials:'omit',cache:'no-store',redirect:'error'});
  let x;try{x=await r.json()}catch{throw Error('Runtime PLAYER local não iniciado; nenhum Android executado.')}
  if(!r.ok||x.schema!=='player.android.runtime/1'||x.state==='blocked')throw Error(x.error||'Runtime recusou operação');return x;
 }
 function forgetScreen(){screen=null;let im=$('runtime-live-screen');im.hidden=true;im.removeAttribute('src');}
 async function guarded(fn){if(busy)return;busy=true;renderControls();try{await fn()}catch(e){state('Bloqueado: '+e.message);if(/managed-avd-not-active|avd-restarted|not-an-emulator|isolated-adb-stopped/.test(e.message)){connected=false;listUI([]);forgetScreen();}}finally{busy=false;renderControls();}}
 function button(id,fn){$(id).addEventListener('click',()=>guarded(fn));}
 const confirmed=()=>{if(!$('runtime-confirm').checked)throw Error('Marque a confirmação do AVD descartável e da ação.');$('runtime-confirm').checked=false;return true};
 function listUI(apps){let root=$('runtime-apps');root.replaceChildren();for(const a of apps){
  const box=document.createElement('div');box.className='runtime-app';let label=document.createElement('span');label.textContent=a.package+(a.temporary_managed?' · temporário':a.preexisting?' · protegido':' · observado');box.append(label);
  for(const [act,name] of [['launch','Abrir'],['uninstall','Remover']]){
   let b=document.createElement('button');b.type='button';b.textContent=name;b.disabled=!a.temporary_managed;
   b.addEventListener('click',()=>guarded(async()=>{if(!a.temporary_managed)throw Error('Pacote não elegível');const x=await call(act,{package:a.package,confirmed:confirmed()});forgetScreen();state(x.state+' · '+a.package);await refresh();}));box.append(b);
  }root.append(box);
 }}
 async function refresh(){let x=await call('list');listUI(x.apps);}
 async function readScreen(){let x=await call('screen');if(x.state!=='live-screen'||x.android_real_transport!==true||typeof x.png_base64!=='string')throw Error('Tela Android real não verificada');let im=$('runtime-live-screen');screen={id:x.id,w:x.width,h:x.height};im.src='data:image/png;base64,'+x.png_base64;im.hidden=false;state('Quadro nativo do AVD '+x.width+'×'+x.height+' · não gravado.');}
 $('runtime-token').addEventListener('input',()=>{token=$('runtime-token').value.trim();connected=false;staged=null;forgetScreen();listUI([]);renderControls();});
 button('runtime-doctor',async()=>{let x=await call('managed-preflight'),d=await call('doctor');connected=d.connected===true;state(x.state+' · '+x.blockers.join(' · ')+' · RAM livre '+x.free_ram_gib+' GiB · disco livre '+x.free_disk_gib+' GiB · orçamento 2 GB/2 cores. '+Object.entries(x.tools).map(([k,v])=>k+' '+(v?'✓':'✗')).join(' · '));$('runtime-target').textContent=connected?'AVD gerenciado ativo.':'Sem AVD real. Preflight não baixa componentes nem aceita licenças.';if(connected)await refresh();});
 button('runtime-connect',async()=>{confirmed();state('Preparando AVD oficial isolado; pode demorar. Nenhum download automático.');let x=await call('managed-start',{confirmed:true});connected=x.state==='verified-avd'&&x.android_real_transport===true;state(connected?'AVD real gerenciado · API '+x.sdk:'AVD não verificado');if(connected)await refresh();});
 button('runtime-stop',async()=>{let x=await call('managed-stop',{confirmed:confirmed()});connected=false;staged=null;listUI([]);forgetScreen();state(x.state+' · '+(x.notice||'SDK preservado.'));});
 button('runtime-list',refresh);button('runtime-screen',readScreen);
 let drag=null;
 const screenPoint=e=>{let r=e.currentTarget.getBoundingClientRect();return {x:Math.floor((e.clientX-r.left)*screen.w/r.width),y:Math.floor((e.clientY-r.top)*screen.h/r.height)}};
 const live=$('runtime-live-screen');live.style.touchAction='none';live.draggable=false;
 live.addEventListener('pointerdown',e=>{if(!screen||!e.isPrimary)return;drag={id:e.pointerId,screenId:screen.id,start:screenPoint(e),time:performance.now()};live.setPointerCapture(e.pointerId);});
 live.addEventListener('pointercancel',()=>{drag=null;});
 live.addEventListener('pointerup',e=>{if(!drag||drag.id!==e.pointerId)return;let d=drag;drag=null;if(!screen||screen.id!==d.screenId)return;let end=screenPoint(e),ms=Math.round(Math.max(100,Math.min(2000,performance.now()-d.time)));guarded(async()=>{let dist=Math.hypot(end.x-d.start.x,end.y-d.start.y),ok=confirmed();let body=dist<5?{screen_id:screen.id,x:end.x,y:end.y,confirmed:ok}:{screen_id:screen.id,x1:d.start.x,y1:d.start.y,x2:end.x,y2:end.y,duration_ms:ms,confirmed:ok};let a=await call(dist<5?'screen-tap':'screen-swipe',body);forgetScreen();state(a.state+' - capture novo quadro para observar resposta.');});});
 button('runtime-bundle-audit',async()=>{
  const f=input.files[0],kind=f?.name.split('.').pop().toLowerCase();
  if(!f||!['apk','apkm','xapk','apks'].includes(kind)||!f.size||f.size>(kind==='apk'?128:256)*1024*1024)throw Error('Selecione pacote autorizado dentro do limite');
  if(!$('runtime-rights').checked)throw Error('Confirme origem própria/autorizada');
  const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',await f.arrayBuffer())),n=>n.toString(16).padStart(2,'0')).join('');
  const r=await fetch('android-api/bundle-audit',{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/octet-stream','X-APK-Kind':kind,'X-APK-Package':$('runtime-package').value.trim(),'X-APK-SHA256':hash,'X-APK-Authorization':'own-or-authorized','X-APK-Signers':pins.value.trim()},body:f,credentials:'omit',cache:'no-store',redirect:'error'}),x=await r.json();
  if(!r.ok||x.state!=='audited-not-installed')throw Error(x.error||'Auditoria indisponível');
  state('Auditoria concluída sem instalação: '+x.parts.length+' parte(s) · '+x.selection.state+' · '+x.selection.common_conventional_abis.join(', '));
  download('player-android-bundle-audit.json',x);
 });
 button('runtime-stage',async()=>{let f=$('runtime-local-apk').files[0];if(!f||!f.name.toLowerCase().endsWith('.apk')||!f.size||f.size>128*1024*1024)throw Error('Selecione APK autorizado até 128 MiB');if(!$('runtime-rights').checked)throw Error('Confirme origem própria/autorizada');
  let hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',await f.arrayBuffer())),n=>n.toString(16).padStart(2,'0')).join('');
  let r=await fetch('android-api/stage',{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/vnd.android.package-archive','X-APK-Package':$('runtime-package').value.trim(),'X-APK-SHA256':hash,'X-APK-Authorization':'own-or-authorized'},body:f,credentials:'omit',cache:'no-store',redirect:'error'}),x=await r.json();
  if(!r.ok||x.state!=='staged-not-installed')throw Error(x.error||'APK não verificado');
  staged=x.apk;state('APK temporário; não instalado. SHA '+staged.sha256+' · certificado(s) '+staged.signers.join(', ')+' · assinatura não comprova identidade do editor.');
 });
 button('runtime-install',async()=>{if(!staged)throw Error('Nenhum APK preparado');const x=await call('install',{id:staged.id,sha256:staged.sha256,signers:staged.signers,confirmed:confirmed()});staged=null;state(x.state+' · '+x.package);await refresh();});
 button('runtime-cache',async()=>{let x=await call('staged');let el=$('runtime-cache-select');el.replaceChildren();for(let a of x.items){let o=document.createElement('option');o.value=a.id;o.textContent=a.package+' · '+a.sha256.slice(0,12);el.append(o);}let pick=()=>{staged=x.items.find(a=>a.id===el.value)||null;state(staged?'Cache selecionado: SHA '+staged.sha256+' · certificado(s) '+staged.signers.join(', '):'Nenhum APK em cache.');renderControls();};el.onchange=pick;pick();});
 button('runtime-discard',async()=>{if(!staged)throw Error('Nenhum APK preparado');await call('discard-stage',{id:staged.id});staged=null;state('Cache do APK descartado.');});
 button('runtime-receipts',async()=>download('player-managed-android-receipts.json',await call('receipts')));
 renderControls();
})();
