'use strict';
(function(G){

const copy=x=>JSON.parse(JSON.stringify(x)),dist=(a,b)=>Math.abs(a.x-b.x)+Math.abs(a.y-b.y);
function open(g,p){return p.x>=0&&p.y>=0&&p.y<g.length&&p.x<g[0].length&&! '#BDW'.includes(g[p.y][p.x]);}
function create(grid,a,b){if(!Array.isArray(grid)||!grid.length||grid.length>128||typeof grid[0]!=='string'||grid[0].length>128||grid.some(r=>typeof r!=='string'||r.length!==grid[0].length)||![a,b].every(p=>p&&Number.isInteger(p.x)&&Number.isInteger(p.y)&&open(grid,p))||dist(a,b)===0)throw Error('Arena inválida');return {tick:0,actors:[{id:'A',x:a.x,y:a.y,hp:5,pose:'idle',cooldown:0,equipped:true},{id:'B',x:b.x,y:b.y,hp:5,pose:'idle',cooldown:0,equipped:true}],projectiles:[],events:[],finished:false};}
function step(nav,grid,state){
 const s=copy(state);if(s.finished)return s;s.tick++;s.events=[];for(const a of s.actors){a.cooldown=Math.max(0,a.cooldown-1);if(a.hp<=0)a.pose='defeat';}
 const hits=[];for(const p of s.projectiles){const q={...p,x:p.x+p.dx,y:p.y+p.dy};if(!open(grid,q))continue;const hit=s.actors.find(a=>a.id!==q.owner&&a.hp>0&&dist(a,q)===0);if(hit){hits.push(hit.id);continue;}if(q.life>1)s.events.push({type:'projectile',x:q.x,y:q.y});}
 const next=[];for(const p of s.projectiles){const q={...p,x:p.x+p.dx,y:p.y+p.dy,life:p.life-1};if(open(grid,q)&&q.life>0&&!s.actors.some(a=>a.id!==q.owner&&a.hp>0&&dist(a,q)===0))next.push(q);}s.projectiles=next;
 for(const id of hits){const a=s.actors.find(a=>a.id===id);a.hp=Math.max(0,a.hp-1);a.pose=a.hp?'hurt':'defeat';s.events.push({type:'hit',id});}
 if(s.actors.some(a=>!a.hp)){s.finished=true;return s;}
 for(const a of s.actors){const other=s.actors.find(b=>b.id!==a.id);if(!a.equipped){a.pose='idle';continue;}const dx=Math.sign(other.x-a.x),dy=Math.sign(other.y-a.y),aligned=(a.x===other.x||a.y===other.y);let clear=aligned;if(clear){let x=a.x+dx,y=a.y+dy;while(x!==other.x||y!==other.y){if(!open(grid,{x,y})){clear=false;break;}x+=dx;y+=dy;}}
 const incoming=s.projectiles.some(p=>p.owner!==a.id&&p.x+p.dx===a.x&&p.y+p.dy===a.y);
 if(incoming){const candidates=[[1,0],[-1,0],[0,1],[0,-1]].map(([x,y])=>({x:a.x+x,y:a.y+y})).filter(q=>open(grid,q)&&dist(q,other)>0&&!s.projectiles.some(p=>p.x+p.dx===q.x&&p.y+p.dy===q.y));if(candidates.length){Object.assign(a,candidates[0]);a.pose='run';s.events.push({type:'dodge',id:a.id});continue;}}
 if(clear&&dist(a,other)>0){a.pose='aim';if(!a.cooldown){a.cooldown=4;a.pose='fire';s.projectiles.push({owner:a.id,x:a.x,y:a.y,dx,dy,life:32});s.events.push({type:'fire',id:a.id});}continue;}
 const p=nav.path(grid,a,other);if(p&&p.length>2){Object.assign(a,p[1]);a.pose='run';}else a.pose='idle';
 }
 return s;
}

const api={create,step};if(typeof module==='object'&&module.exports)module.exports=api;else G.PlayerNPCArena=api;
})(typeof globalThis!=='undefined'?globalThis:this);
