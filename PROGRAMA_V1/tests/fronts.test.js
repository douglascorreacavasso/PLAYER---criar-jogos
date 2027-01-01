const B=require('../web/engines/fronts'),assert=require('node:assert/strict'),fs=require('fs');
let seed=143;
const rand=n=>Math.floor((seed=seed*16807%2147483647)/2147483647*n);
const results=[];
// Switching to the closed lane behind the last guard must return via the inner ford.
{
 const s=B.start(0,0);
 s.units=s.units.filter(u=>u===s.hero||u.role==='tower'&&u.z===10);
 s.wave=200;s.hero.x=21;
 B.action(s,'move',[21,10]);
 for(let i=0;i<210;i++){
  B.tick(s);
  assert(s.hero.z<4.05||s.hero.x<=16);
 }
 assert(Math.abs(s.hero.z-10)<.04);
}
for(const [g,[id,title,modes]] of B.games.entries())for(let m=0;m<3;m++){
 let wins=0,plan=null,duration=Infinity;
 for(let i=0;i<60;i++){
  const s=B.start(g,m),moves=[];
  const play=(k,p)=>{if(B.action(s,k,p))moves.push([s.step,k,p])};
  if(g===1){
   for(const p of B.cells){
    assert(B.near[p].every(q=>B.near[q].includes(p)));
    if(!s.rocks.includes(p))assert(B.routes(s,s.active,false)[p]);
   }
   while(s.state==='play'){
    const u=s.active,targets=B.targets(s,u);
    const opts=Object.values(B.routes(s,u)).filter(a=>a.length<=4).map(a=>a.at(-1));
    const value=p=>{
     const walk=B.routes(s,{...u,p},false);
     const d=Math.min(...s.units.filter(v=>v.team&&v.hp).map(v=>walk[v.p].length-1));
     return Math.abs(d-u.range)*2-(s.cover.includes(p)?.8:0);
    };
    const p=i===0?u.p:rand(60)<i?opts[rand(opts.length)]:targets.length?targets[0].p:opts.sort((a,b)=>value(a)-value(b))[0];
    play('go',p);assert(moves.length<=36);
    const live=s.units.filter(v=>v.hp);
    assert.equal(new Set(live.map(v=>v.p)).size,live.length);
   }
  }else while(s.state==='play'){
   if(i&&s.step%60===0){
    if(g===0){
     const z=i%2?4:10;
     if(i>=50&&s.step%180===0)play('move',[3,4]);
     const tower=s.units.find(v=>v.team&&v.role==='tower'&&v.z===z);
     if(s.hero.hp){
      const x=tower?15:21;
      if(i<50&&s.hero.goal[0]!==x)play('move',[x,z]);
      if(rand(60)>=i&&s.units.some(u=>u.team&&Math.hypot(u.x-s.hero.x,u.z-s.hero.z)<4.55))play('pulse');
      if(s.hero.hp<55&&rand(60)>=i)play('heal');
     }
    }else if(rand(60)>=i){
     if(!s.watch)play('watch');
     if(s.wall<62)play('repair');
     play('train');
    }
   }
   B.tick(s);assert(s.time<140);
   if(g===2)assert(s.food>=0&&s.wood>=0&&s.food<=200&&s.wood<=200);
  }
  if(!i)assert.equal(s.state,'lost',id);
  if(s.state==='won'){
   wins++;const t=g===1?moves.length:s.step;
   if(t<duration){plan=moves;duration=t}
  }
 }
 console.log(id,m,wins,duration,JSON.stringify(plan).slice(0,150));
 results.push({id,title,mission:modes[m],wins,losses:60-wins,plan,duration});
}
assert(results.every(r=>r.wins&&r.losses));
if(process.argv.includes('--save'))fs.writeFileSync(__dirname+'/../../experiencias/trinca.json',JSON.stringify(results,null,2)+'\n');
