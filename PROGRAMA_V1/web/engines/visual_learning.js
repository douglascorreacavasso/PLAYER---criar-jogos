'use strict';
(function(root){
const schema='player.visual-refinement/1', node='r5';
const bounded=v=>typeof v==='number'&&Number.isFinite(v)&&v>=0&&v<=255;
function validate(g,data){
 if(!g?.nodes?.some(n=>n.id===node)||data?.schema!==schema||data?.graph_node!==node||
    !Array.isArray(data?.rows)||data.rows.length<7||data.rows.length>64) throw Error('Evidência R5 indisponível');
 const ids=new Set();
 for(const r of data.rows){
  if(typeof r.family!=='string'||r.family.length>80||!r.family||ids.has(r.family)||
     !Array.isArray(r.mae)||r.mae.length!==6||!r.mae.every(bounded)||
     r.mae.some((m,i)=>i&&m>=r.mae[i-1]))throw Error('Curva R5 inválida');
  ids.add(r.family);
 }
}
function estimate(g,data,{workflow,family,prefix,tolerance=.5}={}){
 validate(g,data);
 if(!bounded(tolerance)||tolerance<=0||typeof family!=='string'||!family.trim()||family.length>80)
  throw Error('Família e tolerância de MAE necessárias');
 const rest=(reason)=>({decision:'completar',reason,graph_node:node,support:0,remaining_mae_estimate:null});
 if(workflow!=='R5')return rest('Fluxo diferente do R5; não extrapolar a evidência.');
 if(!Array.isArray(prefix)||prefix.length!==5||!prefix.every(bounded)||
    prefix.some((m,i)=>i&&m>=prefix[i-1]))return rest('Sem cinco medições estritamente descendentes no mesmo referencial.');
 const rows=data.rows.filter(r=>r.family!==family);
 if(rows.length<6)return rest('Poucas famílias de referência.');
 const delta=prefix[3]-prefix[4],deltas=rows.map(r=>r.mae[3]-r.mae[4]);
 if(delta<Math.min(...deltas)||delta>Math.max(...deltas))return rest('Melhoria recente fora da faixa medida nas referências.');
 const ratio=Math.max(...rows.map(r=>(r.mae[4]-r.mae[5])/(r.mae[3]-r.mae[4])));
 const residual=delta*ratio;
 return {decision:residual<=tolerance?'sugerir_parada':'completar',support:rows.length,
  graph_node:node,remaining_mae_estimate:residual,max_observed_ratio:ratio,
  reason:'Estimativa conservadora pelo maior fator histórico; não é limite certificado nem garantia.'};
}
const api={validate,estimate};
if(typeof module!=='undefined')module.exports=api;else root.PlayerVisualLearning=api;
})(globalThis);
