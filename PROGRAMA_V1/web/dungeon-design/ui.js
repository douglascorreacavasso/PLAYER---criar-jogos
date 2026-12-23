'use strict';
(() => {
 const D=window.PlayerDungeonDesign,B=window.DungeonPlayerBridge,$=id=>document.getElementById(id),ctx=$('view').getContext('2d');
 let chosen=D.ids[0],m,state,tick=0,key=0,playing=false,last=0;
 const catalog=$('catalog');
 for(const f of D.mkCatalog()){const btn=document.createElement('button');btn.textContent=(f.kind==='monster'?'◈ ':'✦ ')+f.name;btn.dataset.id=f.id;btn.onclick=()=>select(f.id);catalog.append(btn);}
 function select(id){chosen=id;m=D.model(id,B);$('name').textContent=D.forms[id].name;$('desc').textContent=D.forms[id].description;
 for(const b of catalog.children)b.classList.toggle('active',Number(b.dataset.id)===id);reset();}
 function reset(){state=D.newSession([{key:'alvo',id:chosen}],['heroi']);tick=0;key=0;$('time').value=0;$('log').textContent='';draw();summary();}
 function event(type,action='',delta=1){try{tick+=delta;const r=D.applyEvent(state,{key:'evt-'+(++key),at:tick,type,hero:'heroi',instance:'alvo',action});state=r.state;
 $('log').textContent=JSON.stringify({tick,status:r.status,effects:r.effects},null,2)+'\n'+$('log').textContent.slice(0,6000);summary();}catch(err){$('log').textContent=String(err.message)+'\n'+$('log').textContent;}}
 function summary(){const f=D.forms[chosen],a=state.instances.alvo.active,h=state.heroes.heroi;$('summary').textContent='Padrão: '+(f.mechanic==='timed'?'esquivar entre 2 e 3 s':f.mechanic==='alchemy'?'esquerda OU direita, defesa':f.pattern.join(' → '))+' | t='+tick+' | ouro concedido='+(D.limits.heroGold-h.remaining)+' | '+(a?'etapa '+a.progress:'aguardando')+' | buffs: velocidade '+h.speedPct+'%, foco '+h.focusPct+'%';}
 for(const [label,type,act,delta] of [['Iniciar','begin','',0],['Ataque','act','strike',1],['Defesa','act','guard',1],['Esquiva','act','dodge',1],['Esquerda','act','left',1],['Direita','act','right',1],['Aguardar 1s','timeout','',1],['Aguardar 10s','timeout','',10]]){const btn=document.createElement('button');btn.textContent=label;btn.onclick=()=>event(type,act,delta);$('buttons').append(btn)}
 function draw(){const w=$('view').width,h=$('view').height;ctx.clearRect(0,0,w,h);ctx.fillStyle='#101825';ctx.fillRect(0,0,w,h);
 const yaw=Number($('yaw').value)*Math.PI/180,co=Math.cos(yaw),si=Math.sin(yaw),pitch=.38;
 function proj([x,y,z]){const X=co*x+si*z,Z=-si*x+co*z;return [w/2+X*145,h*.66-(y-.55)*145+Z*145*pitch,Z+y*.04];}
 const mat=B.matrices(m,m.anims[0],Number($('time').value)),faces=[];
 for(let i=0;i<m.nos.length;i++){const n=m.nos[i];if(n.malha<0)continue;for(const p of m.malhas[n.malha]){const v=[];for(let j=0;j<p.v.length;j+=3)v.push(proj(B.transform(mat[i],p.v.slice(j,j+3))));for(let j=0;j<p.i.length;j+=3){const points=p.i.slice(j,j+3).map(x=>v[x]),depth=points.reduce((s,x)=>s+x[2],0)/3,color=m.mats[p.mat].cor;faces.push({points,depth,color,shade:j%12<6?.94:.75});}}}
 ctx.strokeStyle='#2c475d';for(let i=-4;i<=4;i++){let a=proj([i*.25,0,-1]),b=proj([i*.25,0,1]);ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.stroke();a=proj([-1,0,i*.25]);b=proj([1,0,i*.25]);ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.stroke();}
 faces.sort((a,b)=>a.depth-b.depth);for(const f of faces){ctx.beginPath();f.points.forEach((v,i)=>i?ctx.lineTo(v[0],v[1]):ctx.moveTo(v[0],v[1]));ctx.closePath();ctx.fillStyle='rgb('+f.color.slice(0,3).map(c=>Math.round(c*255*f.shade)).join(',')+')';ctx.fill();ctx.strokeStyle='#122036';ctx.stroke();}
 }
 $('yaw').oninput=draw;$('time').oninput=draw;$('reset').onclick=reset;$('play').onclick=()=>{playing=!playing;last=0;if(playing)requestAnimationFrame(frame);};
 function frame(ms){if(!playing)return;if(last){$('time').value=((Number($('time').value)+Math.min(.1,(ms-last)/1000))%2).toFixed(3);draw();}last=ms;requestAnimationFrame(frame);}
 $('export').onclick=async()=>{try{const p=await D.createPackage(B),u=URL.createObjectURL(new Blob([JSON.stringify(p)],{type:'application/json'})),a=document.createElement('a');a.href=u;a.download='player-dungeon-design-qa18-candidato.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);}catch(e){$('log').textContent='Exportação: '+e.message;}};
 $('import').onchange=async e=>{try{const file=e.target.files[0];if(!file)return;if(file.size>2*1024*1024)throw Error('Arquivo grande demais');const r=await D.importText(await file.text(),B);$('log').textContent='Reimportado: '+r.assets+' modelos autorais íntegros; sem aplicar no jogo.';}catch(e){$('log').textContent='Rejeitado: '+e.message;}};
 select(chosen);
})();
