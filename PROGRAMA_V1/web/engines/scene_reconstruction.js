'use strict';
(function(G){

const W=32,H=18,labels='#B=^WoHCDEV';
function check(grid){if(!Array.isArray(grid)||grid.length!==H||grid.some(r=>typeof r!=='string'||r.length!==W||[...r].some(c=>!'.#B=^WoHCDEVPF'.includes(c))))throw Error('Grade inválida');}
function propose(grid,predictions){check(grid);if(!Array.isArray(predictions)||predictions.length!==W*H)throw Error('Predições inválidas');const out=[];
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){const p=predictions[y*W+x];if(grid[y][x]==='.'&&p&&typeof p.code==='string'&&p.code.length===1&&labels.includes(p.code)&&Number.isFinite(p.distance)&&p.distance>=0&&Number.isFinite(p.margin)&&p.margin>=0)out.push({x,y,code:p.code,distance:p.distance,margin:p.margin});}
 return out;}
function accept(grid,suggestions){check(grid);if(!Array.isArray(suggestions)||suggestions.length>W*H)throw Error('Sugestões inválidas');const out=grid.map(r=>r.split(''));let applied=0,skipped=0;
 for(const q of suggestions){if(!q||!Number.isInteger(q.x)||!Number.isInteger(q.y)||q.x<0||q.x>=W||q.y<0||q.y>=H||typeof q.code!=='string'||q.code.length!==1||!labels.includes(q.code))throw Error('Sugestão inválida');if(out[q.y][q.x]!=='.'){skipped++;continue;}out[q.y][q.x]=q.code;applied++;}
 return {grid:out.map(r=>r.join('')),applied,skipped};}

const api={propose,accept};if(typeof module==='object'&&module.exports)module.exports=api;else G.PlayerSceneReconstruction=api;
})(typeof globalThis!=='undefined'?globalThis:this);
