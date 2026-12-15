'use strict';
(function(G){

function path(grid,start,goal){if(!Array.isArray(grid)||!grid.length||grid.length>128||typeof grid[0]!=='string'||grid[0].length>128||grid.some(r=>typeof r!=='string'||r.length!==grid[0].length))throw Error('Mapa inválido');const h=grid.length,w=grid[0].length,valid=p=>p&&Number.isInteger(p.x)&&Number.isInteger(p.y)&&p.x>=0&&p.x<w&&p.y>=0&&p.y<h&&! '#BDW'.includes(grid[p.y][p.x]);if(!valid(start)||!valid(goal))return null;const s=start.y*w+start.x,g=goal.y*w+goal.x,prev=new Int32Array(w*h).fill(-1),q=[s];prev[s]=s;for(let i=0;i<q.length;i++){const k=q[i];if(k===g)break;const x=k%w,y=Math.floor(k/w);for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){const p={x:x+dx,y:y+dy};if(!valid(p))continue;const j=p.y*w+p.x;if(prev[j]<0){prev[j]=k;q.push(j);}}}if(prev[g]<0)return null;const out=[];for(let i=g;i!==s;i=prev[i])out.push({x:i%w,y:Math.floor(i/w)});return [start,...out.reverse()];}

const api={path};if(typeof module==='object'&&module.exports)module.exports=api;else G.PlayerNPCNavigation=api;
})(typeof globalThis!=='undefined'?globalThis:this);
