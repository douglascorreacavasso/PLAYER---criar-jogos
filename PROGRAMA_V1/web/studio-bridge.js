(()=>{'use strict';
const $=id=>document.getElementById(id);let request=0,active=null,saved=null;
const type='player.studio.workspace/1',max3D=10*1024*1024,max2D=600000;
function status(text){$('studio-status').textContent=text;}
function reset(){active=null;saved=null;$('studio-return').disabled=true;const frame=$('studio-game');frame.removeAttribute('srcdoc');frame.src='about:blank';}
function loaded(seq,file,label){if(seq!==request)return;saved=file;$('studio-return').disabled=false;status(label);}
window.addEventListener('message',e=>{const d=e.data,a=active;if(!a||e.source!==$('studio-game').contentWindow||e.origin!=='null'||d?.type!==type)return;
 if(d.kind==='boot'&&d.token===a.token&&!a.sent){a.sent=true;e.source.postMessage({type,token:a.token,project:a.project},'*');return;}if(d.token!==a.token)return;
 if(d.kind==='ready')loaded(a.seq,a.file,'Projeto 3D aberto: '+d.name+' · '+d.levels+' nível(is) · '+d.mode);
 else if(d.kind==='level')status('Projeto 3D · nível '+d.level+' — '+d.name);
 else if(d.kind==='error'){saved=null;$('studio-return').disabled=true;status('Erro: '+d.message);}
});
$('studio-open').onclick=async()=>{const seq=++request;reset();try{const file=$('studio-file').files[0];if(!file||file.size>max3D)throw Error('Selecione um JSON Studio de até 10 MiB');const data=JSON.parse(await file.text());if(seq!==request)return;
 if(['studio.games.workspace/1','studio.games/1'].includes(data?.schema)){
  const token=String(seq)+':'+Math.random().toString(36).slice(2);active={seq,file,token,project:data,sent:false};const frame=$('studio-game');frame.onload=null;status('Validando mundo 3D…');frame.src='studio-runtime/workspace-player.html?request='+encodeURIComponent(token);
  setTimeout(()=>{if(seq===request&&active?.token===token&&!saved&&$('studio-status').textContent==='Validando mundo 3D…')status('Erro: runtime 3D não iniciou. Verifique a instalação.');},15000);
 }else{if(file.size>max2D)throw Error('Projeto 2D maior que 600 kB');const p=SGTemplates.validate(data);$('studio-game').onload=null;$('studio-game').srcdoc=SGStandalone.exportHTML(p);loaded(seq,file,'Projeto aberto: '+p.name+' · '+p.dimension);}
 }catch(e){if(seq!==request)return;status('Erro: '+e.message);}};
$('studio-return').onclick=()=>{if(!saved)return;const a=document.createElement('a'),url=URL.createObjectURL(saved);a.href=url;a.download=saved.name;a.click();setTimeout(()=>URL.revokeObjectURL(url),3000);};
})();
