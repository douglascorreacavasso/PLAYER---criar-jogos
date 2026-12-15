'use strict';
(function(G){
const copy=x=>JSON.parse(JSON.stringify(x)),integer=(x,a,b)=>Number.isInteger(x)&&x>=a&&x<=b,hex=s=>typeof s==='string'&&/^#[0-9a-f]{6}$/i.test(s);
function change(M,source,selection,level,{colors={},reference=null}={}){
 if(!integer(level,1,10))throw Error('Nível deve ser inteiro de 1 a 10');
 if(!source||!selection)throw Error('Seleção ausente');
 const result=copy(source),warnings=[],recipes=new Map();let count=0,inferred=0;
 function convert(existing,kind,color){const base=reference||existing||{...M.preset(kind,level),color:hex(color)?color:M.preset(kind,level).color};if(!existing&&!reference)inferred++;
 const key=JSON.stringify(base);if(!recipes.has(key))recipes.set(key,M.normalize({...base,level}));return recipes.get(key);}
 if(selection.type==='2d'){
 const m=source.mapa;if(!Array.isArray(m)||!m.length||typeof m[0]!=='string'||m.some(r=>typeof r!=='string'||r.length!==m[0].length))throw Error('Fase inválida');
 const {x0,y0,x1,y1}=selection;if(!integer(x0,0,m[0].length-1)||!integer(x1,x0,m[0].length-1)||!integer(y0,0,m.length-1)||!integer(y1,y0,m.length-1)||(x1-x0+1)*(y1-y0+1)>1024)throw Error('Retângulo inválido ou maior que 1024 células');
 result.texturasCells={...(source.texturasCells||{})};for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){const ch=m[y][x];if(!'#B='.includes(ch))continue;const p=convert(M.resolveTile(source,ch,x,y),ch==='B'?'brick':'stone',colors[ch]);result.texturasCells[x+':'+y]={ch,recipe:copy(p)};count++;}
 }else if(selection.type==='3d'){
 if(!Array.isArray(source.objetos)||!Array.isArray(selection.indices)||!selection.indices.length||selection.indices.length>256||selection.indices.some(i=>!integer(i,0,source.objetos.length-1)))throw Error('Seleção 3D inválida');
 for(const i of new Set(selection.indices)){const o=source.objetos[i];if(!['chao','cubo'].includes(o.t))continue;result.objetos[i].material=copy(convert(o.material,'stone',o.cor));count++;}
 }else throw Error('Tipo de seleção inválido');
 if(!count)throw Error('Nenhuma superfície sólida selecionada');
 if(selection.type==='3d'&&!source.appearance){result.appearance={level:Math.max(5,level)};warnings.push('Ambiente visual básico ativado para exibir os materiais 3D.');}
 if(inferred)warnings.push(inferred+' superfícies sem receita: estimativa a partir da cor, não reconstrução de detalhe real.');
 return {result,count,inferred,warnings,level,sourceUnchanged:true};
}
const api={change};if(typeof module==='object'&&module.exports)module.exports=api;else G.PlayerTextureRegion=api;
})(typeof globalThis!=='undefined'?globalThis:this);
