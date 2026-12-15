'use strict';
(function(G){
function create(write,{onChange=()=>{}}={}){
 const states=new WeakMap(),dirty=new Set(),copy=p=>JSON.parse(JSON.stringify(p));
 function state(p){if(!p||typeof p!=='object')throw Error('Projeto ausente');if(!states.has(p))states.set(p,{generation:0,saved:0,tail:Promise.resolve(),timer:null,pending:0});return states.get(p);}
 function mark(p){const s=state(p);s.generation++;dirty.add(p);onChange(p);}
 function cancel(p){const s=state(p);clearTimeout(s.timer);s.timer=null;}
 function save(p){
  const s=state(p);cancel(p);const snapshot=copy(p),generation=s.generation,id=p.id;
  dirty.add(p);s.pending++;onChange(p);
  const work=s.tail.catch(()=>{}).then(async()=>{
   if(p.id!==id)throw Error('Identidade mudou durante o salvamento');
   snapshot._rev=p._rev??0;snapshot.alterado=new Date().toISOString();
   const r=await write(snapshot);
   if(r.id!==id||!Number.isInteger(r.rev)||r.rev!==snapshot._rev+1)throw Error('Resposta de salvamento incompatível');
   p._rev=r.rev;p.salvo_em=r.salvo_em;p.alterado=snapshot.alterado;s.saved=Math.max(s.saved,generation);
   return r;
  });
  s.tail=work;
  return work.then(r=>{s.pending--;if(s.saved===s.generation&&!s.pending)dirty.delete(p);onChange(p);return r;},e=>{s.pending--;dirty.add(p);onChange(p);throw e;});
 }
 function schedule(p,ms,fail=()=>{}){cancel(p);const s=state(p);s.timer=setTimeout(()=>{s.timer=null;save(p).catch(fail);},ms);}
 function discard(p){const s=state(p);if(s.pending)throw Error('Há gravação em andamento');cancel(p);s.saved=s.generation;dirty.delete(p);onChange(p);}
 return {mark,cancel,save,schedule,discard,isDirty:p=>!!p&&dirty.has(p),hasDirty:()=>dirty.size>0,pending:p=>state(p).pending};
}
const api={create};if(typeof module==='object'&&module.exports)module.exports=api;else G.PlayerProjectSession=api;
})(typeof globalThis!=='undefined'?globalThis:this);
