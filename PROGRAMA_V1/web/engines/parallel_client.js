/* Worker client: fixed local script. Timing is observed, not a fabricated UI counter. */
'use strict';
(function(G){
function runner(onEvent=()=>{}){return req=>new Promise((resolve,reject)=>{const w=new Worker('engines/parallel_worker.js');let ended=false,timer;function finish(ok,v){if(ended)return;ended=true;clearTimeout(timer);w.terminate();ok?resolve(v):reject(Error(String(v).slice(0,220)))}
 w.onmessage=e=>{const x=e.data;if(!x||x.job!==req.job||x.lease!==req.lease||x.index!==req.index){finish(false,'worker cruzado');return}if(x.kind==='started'){onEvent({kind:'actual_worker_start',job:x.job,index:x.index,at:x.time});return}if(x.kind==='done'){onEvent({kind:'actual_worker_done',job:x.job,index:x.index,at:x.time});finish(true,x);return}if(x.kind==='error'){finish(false,x.error);return}finish(false,'evento inválido')};w.onerror=e=>finish(false,e.message||'worker falhou');timer=setTimeout(()=>finish(false,'timeout da unidade (worker próprio encerrado)'),45000);w.postMessage(req);});}
G.PlayerParallelClient={runner};
})(globalThis);
