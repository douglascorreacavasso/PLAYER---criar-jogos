'use strict';
(function(G){

const copy=o=>JSON.parse(JSON.stringify(o));
function prepare(memory,project,packet,normalize,options={}){
 if(!project||project.dimensao==='3d'||project.genero==='3d'||!Array.isArray(project.fases))throw Error('Abra um projeto 2D');
 const p=memory.validate(packet,normalize),parts=p.parts,patch={},actions=[],conflicts=[];
 if(parts.phase&&options.phase!==false){if(project.fases.length>=100)throw Error('Limite de 100 fases');patch.fases=[...copy(project.fases),copy(parts.phase)];patch.faseAtual=patch.fases.length-1;actions.push('Acrescentar fase: '+parts.phase.nome);}
 if(parts.sprites&&options.sprites!==false){const next=copy(project.sprites||{});let changed=false;for(const [who,s] of Object.entries(parts.sprites)){const target=next[who]??={quadros:{}};target.quadros??={};for(const [pose,frames] of Object.entries(s.quadros)){const exists=target.quadros[pose]?.length;if(exists&&!options.replaceSprites){conflicts.push(who+'/'+pose+' preservado');continue;}target.quadros[pose]=[...frames];changed=true;actions.push((exists?'Substituir ':'Adicionar ')+who+'/'+pose);}if(changed&&!target.quadros.parado?.length&&Object.keys(target.quadros).length)target.quadros.parado=[Object.values(target.quadros)[0][0]];}if(changed)patch.sprites=next;}
 if(parts.material&&options.material!==false){const studio=copy(project.textureStudio||{}),library=Array.isArray(studio.library)?studio.library:[],recipe=copy(parts.material);if(library.length>=200)throw Error('Limite de 200 receitas importadas');if(library.some(r=>JSON.stringify(r.recipe)===JSON.stringify(recipe)))conflicts.push('Receita já existe; preservada');else{const base='import-'+String(p.source.id).replace(/[^a-zA-Z0-9_-]/g,'').slice(0,24);let i=1;while(library.some(r=>r.id===base+'-'+i))i++;studio.library=[...library,{id:base+'-'+i,name:p.name,recipe,parent:null,origin:p.source}];patch.textureStudio=studio;actions.push('Adicionar receita à biblioteca, sem trocar rascunho');}}
 const before={};for(const k of Object.keys(patch))before[k]={present:Object.prototype.hasOwnProperty.call(project,k),value:project[k]===undefined?null:copy(project[k])};
 return {projectId:project.id,actions,conflicts,patch,before};
}
function commit(project,plan){if(!plan||project.id!==plan.projectId)throw Error('Projeto mudou; gere nova prévia');for(const [k,b] of Object.entries(plan.before))if(Object.prototype.hasOwnProperty.call(project,k)!==b.present||JSON.stringify(project[k]===undefined?null:project[k])!==JSON.stringify(b.value))throw Error('Projeto alterado; gere nova prévia');for(const [k,v] of Object.entries(plan.patch))project[k]=copy(v);return plan.actions.length;}
function undo(project,plan){if(!plan||project.id!==plan.projectId)throw Error('Projeto mudou');for(const [k,v] of Object.entries(plan.patch))if(JSON.stringify(project[k])!==JSON.stringify(v))throw Error('Componentes já foram editados; não é seguro desfazer a fusão');for(const [k,b] of Object.entries(plan.before)){if(b.present)project[k]=copy(b.value);else delete project[k];}}

const api={prepare,commit,undo};if(typeof module==='object'&&module.exports)module.exports=api;else G.PlayerComponentFusion=api;
})(typeof globalThis!=='undefined'?globalThis:this);
