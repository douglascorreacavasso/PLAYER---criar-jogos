'use strict';
(function(G){
const validStatus=new Set(['partial','rejected','corrected','conditional_user_approval','active','pending']);
function validate(g){
 if(!g||g.schema!=='development.learning.graph/1'||typeof g.id!=='string'||typeof g.owner!=='string'||g.neural_weights_updated!==false||!Array.isArray(g.nodes)||!Array.isArray(g.edges)||!Array.isArray(g.focus)||g.nodes.length>5000||g.edges.length>20000)throw Error('Grafo inválido');
 const ids=new Set();for(const n of g.nodes){if(!n||typeof n.id!=='string'||!n.id||ids.has(n.id)||typeof n.label!=='string'||typeof n.detail!=='string'||!validStatus.has(n.status))throw Error('Nó inválido');ids.add(n.id);if(n.metrics&&Object.values(n.metrics).some(v=>typeof v!=='number'||!Number.isFinite(v)))throw Error('Métrica inválida');}
 const pairs=new Set();for(const e of g.edges){if(!e||!ids.has(e.source)||!ids.has(e.target)||e.source===e.target||typeof e.relation!=='string'||!e.relation)throw Error('Aresta inválida');const k=JSON.stringify([e.source,e.target,e.relation]);if(pairs.has(k))throw Error('Aresta duplicada');pairs.add(k);}
 if(g.focus.some(i=>!ids.has(i)))throw Error('Foco inválido');return g;
}
function related(g,id){validate(g);if(!g.nodes.some(n=>n.id===id))throw Error('Nó inexistente');return g.edges.filter(e=>e.source===id||e.target===id).map(e=>({...e,node:g.nodes.find(n=>n.id===(e.source===id?e.target:e.source))}));}
function search(g,q=''){validate(g);const term=String(q).toLocaleLowerCase('pt-BR').trim();return g.nodes.filter(n=>[n.id,n.label,n.detail,n.status].join(' ').toLocaleLowerCase('pt-BR').includes(term));}
const api={validate,related,search};if(typeof module==='object'&&module.exports)module.exports=api;else G.DevelopmentGraph=api;
})(globalThis);
