'use strict';
(function(G){

const TYPE='player-component-v1',MAX=4*1024*1024,copy=o=>JSON.parse(JSON.stringify(o)),codes='.#B=^WoHCDEVPF ';
const plain=o=>o&&typeof o==='object'&&!Array.isArray(o),color=(v,d)=>typeof v==='string'&&/^#[0-9a-f]{6}$/i.test(v)?v:d;
function phase(input,normalize){
 if(!plain(input)||!Array.isArray(input.mapa)||input.mapa.length<1||input.mapa.length>120||typeof input.mapa[0]!=='string'||input.mapa[0].length<1||input.mapa[0].length>600||input.mapa.some(r=>typeof r!=='string'||r.length!==input.mapa[0].length||[...r].some(c=>!codes.includes(c))))throw Error('Grade de fase inválida');
 const joined=input.mapa.join('');if((joined.match(/P/g)||[]).length!==1||(joined.match(/F/g)||[]).length!==1)throw Error('A fase precisa de um início e uma chegada');
 const out={nome:String(input.nome||'Fase reutilizada').slice(0,100),mapa:[...input.mapa],fundo:color(input.fundo,'#26283b'),fundo2:color(input.fundo2,'#3b3550')};
 if(plain(input.mimetismo))out.mimetismo={source:String(input.mimetismo.source||'').slice(0,200),notes:String(input.mimetismo.notes||'').slice(0,3000),status:'fase copiada; regras e arte não inferidas'};
 if(plain(input.texturasTiles)){out.texturasTiles={};for(const ch of ['#','B','='])if(plain(input.texturasTiles[ch]))out.texturasTiles[ch]=normalize(input.texturasTiles[ch]);}
 if(plain(input.texturasCells)){out.texturasCells={};for(const [key,v] of Object.entries(input.texturasCells)){if(!/^\d{1,3}:\d{1,3}$/.test(key)||!plain(v)||!plain(v.recipe))continue;const [x,y]=key.split(':').map(Number),ch=out.mapa[y]?.[x];if(['#','B','='].includes(ch)&&v.ch===ch)out.texturasCells[x+':'+y]={ch,recipe:normalize(v.recipe)};}}
 return out;
}
function sprites(input){
 const out={};if(!plain(input))return out;
 for(const who of ['jogador','inimigo']){const poses=input[who]?.quadros;if(!plain(poses))continue;const quadros={};for(const pose of ['parado','andar','pular','cair','atacar','correndo','morto','voar','dano','atirando']){const q=poses[pose];if(q===undefined)continue;if(!Array.isArray(q)||!q.length||q.length>32||q.some(u=>typeof u!=='string'||u.length>400000||!/^data:image\/png;base64,[A-Za-z0-9+/]+={0,2}$/.test(u)))throw Error('Quadros de sprite inválidos: '+who+'/'+pose);quadros[pose]=[...q];}if(Object.keys(quadros).length)out[who]={quadros};}return out;
}
function validate(input,normalize){
 if(!plain(input)||input.type!==TYPE||input.version!==1||!plain(input.parts)||typeof normalize!=='function')throw Error('Pacote incompatível');
 if(JSON.stringify(input).length>MAX)throw Error('Pacote acima de 4 MiB de texto');
 const p=input.parts,out={};if(p.phase!==undefined)out.phase=phase(p.phase,normalize);
 if(p.sprites!==undefined){const s=sprites(p.sprites);if(Object.keys(s).length)out.sprites=s;}
 if(p.material!==undefined){if(!plain(p.material))throw Error('Receita inválida');out.material=normalize(p.material);}
 if(!Object.keys(out).length)throw Error('Nenhum componente válido');
 return {type:TYPE,version:1,name:String(input.name||'Componente PLAYER').slice(0,100),source:{id:String(input.source?.id||'').slice(0,100),name:String(input.source?.name||'').slice(0,100)},parts:out};
}
function capture(project,selection,normalize){if(!plain(project)||project.dimensao==='3d'||project.genero==='3d')throw Error('Pacotes de componentes desta versão são 2D');const parts={};if(selection.phase){const f=project.fases?.[project.faseAtual||0];if(!f)throw Error('Fase atual ausente');parts.phase=f;}if(selection.sprites)parts.sprites=project.sprites||{};if(selection.material){if(!project.textureStudio?.draft)throw Error('Crie uma receita na Oficina de texturas');parts.material=project.textureStudio.draft;}return validate({type:TYPE,version:1,name:selection.name||project.nome,source:{id:project.id,name:project.nome},parts},normalize);}

const api={TYPE,MAX,validate,capture};if(typeof module==='object'&&module.exports)module.exports=api;else G.PlayerComponentMemory=api;
})(typeof globalThis!=='undefined'?globalThis:this);
