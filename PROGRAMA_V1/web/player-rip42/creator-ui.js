'use strict';
(()=>{let spec=null,result=null,original=null,applied=null;
const e=(tag,text='')=>{const z=document.createElement(tag);z.textContent=text;return z};
function mount(i,host){
 if(![44,48,54].includes(i))return;
 if(!spec)spec=PlayerCreator.scene();
 const panel=e('section');panel.className='exp-panel';panel.style.marginTop='12px';panel.append(e('h3','Criador especializado · percurso de moedas (motor 2D nativo)'),e('p','Contrato compartilhado: evento de vitória por moedas (#44), prefab de moeda e posições (#48), objetivo (#54). Editor acima continua rascunho independente. Nenhum script livre, ouro externo ou save.'));
 const form=e('div');form.className='exp-tools';panel.append(form);
 const field=(name,val,type='text')=>{const l=e('label',name+' '),f=e('input');f.type=type;f.value=val;f.setAttribute('aria-label',name);l.append(f);form.append(l);return f};
 const goal=field('Meta nativa de moedas',spec.goal,'number'),slots=field('Posições X autorizadas (linha 4)',spec.slots.map(x=>x.x).join(','));
 const status=e('output',result?result.status+' · '+result.decision:'Nenhuma tentativa; o projeto ativo não será modificado automaticamente.');status.className='exp-status';panel.append(status);
 const pre=e('pre',result?JSON.stringify({baseline:result.baseline.runs,candidate:result.candidate?.runs,changes:result.changes},null,2):'');pre.style.whiteSpace='pre-wrap';panel.append(pre);
 const btn=(label,fn)=>{const b=e('button',label);b.className='btn';b.type='button';b.onclick=()=>{try{fn()}catch(err){status.textContent=err.message}};form.append(b);return b};
 const sync=()=>{const xs=slots.value.trim();if(xs&&!/^\d+(,\s*\d+)*$/.test(xs))throw Error('Posições inteiras separadas por vírgula');spec=PlayerCreator.validate({...spec,goal:Number(goal.value),slots:xs?xs.split(',').map(x=>({x:Number(x),y:4})):[]});};
 const redraw=()=>{panel.remove();mount(i,host)};
 btn('Testar primeira tentativa',()=>{sync();result=PlayerCreator.attempt(spec,false);redraw()});
 btn('Tentar novamente com posições autorizadas',()=>{sync();result=PlayerCreator.attempt(spec,true);redraw()});
 btn('Aplicar candidata ao rascunho PLAYER',()=>{if(!result?.project)throw Error('Sem candidata com vitória observada');if(original)throw Error('Reverta antes de aplicar novamente');original=playerDraft.getProjectSnapshot();try{playerDraft.applyCreator(result.project);applied=playerDraft.getProjectSnapshot()}catch(err){original=null;throw err}status.textContent='Aplicada ao rascunho em memória; nenhuma gravação externa. Abra mesa 29 para jogar.'});
 btn('Reverter aplicação',()=>{if(!original)throw Error('Nenhuma aplicação');if(JSON.stringify(playerDraft.getProjectSnapshot())!==JSON.stringify(applied))throw Error('O rascunho mudou após aplicação; abstenção de rollback destrutivo.');playerDraft.applyCreator(original);original=applied=null;status.textContent='Rascunho anterior restaurado.'});
 btn('Baixar recibo QA',()=>{if(!result)throw Error('Rode o teste');const a=e('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(result,null,2)],{type:'application/json'}));a.download='player-criador-recibo.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)});
 const link=e('a','Jogar no motor (mesa 29)');link.href='#29';link.className='btn';form.append(link);host.append(panel);
}
globalThis.PlayerCreatorUI={mount};
})();

