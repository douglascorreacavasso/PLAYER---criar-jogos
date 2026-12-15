'use strict';
(function(G){

function parse(M,source){
 if(typeof source!=='string'||source.length>12*1024*1024)throw Error('OBJ acima de 12 MiB ou inválido');
 const v=[],f=[];let ignored=0;
 for(const raw of source.split(/\r?\n/)){const line=raw.split('#')[0].trim();if(!line)continue;const [tag,...args]=line.split(/\s+/);
 if(tag==='v'){if(args.length!==3||args.some(x=>!x.length||!Number.isFinite(Number(x))||Math.abs(Number(x))>1e6)||v.length>=60000)throw Error('Vértice OBJ inválido ou limite excedido');v.push(args.map(Number));}
 else if(tag==='f'){if(args.length!==3)throw Error('Exporte o OBJ triangulado; faces não triangulares não são importadas');const tri=args.map(s=>{if(!/^-?\d+(?:\/(?:-?\d+)?(?:\/-?\d+)?)?$/.test(s))throw Error('Índice OBJ inválido');const n=Number(s.split('/')[0]),i=n<0?v.length+n:n-1;if(!Number.isSafeInteger(n)||n===0||i<0||i>=v.length)throw Error('Índice fora da malha');return i;});if(f.length>=20000)throw Error('Limite de 20 mil faces para o rig');f.push(tri);}
 else if(['vt','vn','o','g','s','usemtl','mtllib'].includes(tag))ignored++;else throw Error('Diretiva OBJ não suportada: '+tag);}
 const mesh={v,f},r=M.inspect(mesh);if(!r.ok)throw Error('OBJ com topologia inválida: '+JSON.stringify(r));M.assertSolid(mesh);return {mesh,ignored,scope:'geometria triangulada; materiais, UV e normais de origem não importados'};
}

const api={parse};if(typeof module==='object'&&module.exports)module.exports=api;else G.PlayerOBJImport=api;
})(typeof globalThis!=='undefined'?globalThis:this);
