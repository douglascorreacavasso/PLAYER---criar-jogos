'use strict';
(function(G){
// O eixo z cresce para baixo na tela. Os espelhos usam / ou \.
const boards=[
 {start:2,exit:0,mirrors:[[2,2,1],[2,0,1],[0,4,0],[4,3,1]]},
 {start:4,exit:1,mirrors:[[1,4,1],[1,0,1],[3,0,0],[3,1,0],[4,3,1],[0,1,0]]},
 {start:3,exit:2,mirrors:[[0,3,1],[0,0,1],[4,0,0],[4,4,1],[2,4,0],[2,2,1],[1,1,1],[3,3,1]]}
];
function optical(level=0){
 const b=boards[level];
 const s={level,moves:0,mirrors:b.mirrors.map(a=>[...a]),exit:b.exit,start:b.start,won:false};
 s.trace=()=>{
  let x=-1,z=b.start,dx=1,dz=0;
  const seen=new Set();s.path=[[x,z]];s.won=false;
  for(;;){
   x+=dx;z+=dz;
   const key=[x,z,dx,dz].join();
   if(x<0||x>4||z<0||z>4||seen.has(key)){
    s.path.push([x,z]);s.won=x===5&&z===b.exit;break;
   }
   seen.add(key);
   const m=s.mirrors.find(([a,c])=>x===a&&z===c);
   if(!m)continue;
   s.path.push([x,z]);
   [dx,dz]=m[2]?[dz,dx]:[-dz,-dx];
  }
 };
 s.rotate=i=>{
  if(s.won||!s.mirrors[i])return;
  s.mirrors[i][2]^=1;s.moves++;s.trace();
 };
 s.trace();return s;
}
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
function vigil(){
 const player={x:0,z:3,y:0,vy:0},altar={x:0,z:0};
 const s={player,altar,hp:3,time:0,carrying:false,count:0,grace:0,waves:[],end:'',
  points:[{x:-4,z:-3},{x:4,z:-2.8},{x:3.7,z:3.4},{x:-3.7,z:3.4}]};
 let next=1.2;
 s.step=(dx,dz,jump)=>{
  if(s.end)return;
  const dt=1/60,p=player;
  s.time+=dt;s.grace=Math.max(0,s.grace-dt);
  if(jump&&p.y===0)p.vy=6.15;
  p.vy-=15*dt;p.y=Math.max(0,p.y+p.vy*dt);
  if(!p.y)p.vy=0;
  const k=(s.carrying?2.8:3.65)*dt/Math.max(1,Math.hypot(dx,dz));
  p.x+=dx*k;p.z+=dz*k;
  const rad=Math.hypot(p.x,p.z);
  if(rad>5.6){p.x*=5.6/rad;p.z*=5.6/rad}
  if(s.time>=next){s.waves.push({radius:0,hit:false});next+=2.1-s.count*.18}
  for(const wave of s.waves){
   wave.radius+=dt*(2.05+s.count*.35);
   if(!wave.hit&&s.grace<=0&&Math.abs(dist(p,altar)-wave.radius)<.26&&p.y<.36){
    wave.hit=true;s.grace=1.45;s.hp--;
    if(!s.hp){s.end='A chama se apagou';return}
   }
  }
  s.waves=s.waves.filter(w=>w.radius<6.15);
  if(!s.carrying&&dist(p,s.points[s.count])<.77)s.carrying=true;
  if(s.carrying&&dist(p,altar)<.84){
   s.carrying=false;s.count++;
   if(s.count===s.points.length)s.end='A vigília terminou';
  }
 };
 return s;
}
const api={optical,vigil,boards};
if(typeof module==='object')module.exports=api;else G.AshGames=api;
})(globalThis);
