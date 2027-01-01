/* Independent mechanics; no third-party code, assets, music or levels. Fixed tick. */
(function(G){"use strict";
const W=960,H=480,DT=1/60,T=40,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const overlap=(a,b)=>a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y;
const rect=(x,y,w,h)=>({x,y,w,h});
const configs={
 vale:{name:"Vale do Carvalho",goal:"Colete moedas, atravesse plataformas e chegue ao portal",g:1450,jump:510,max:225,run:330,acc:1200,brake:1700},
 lua:{name:"Jardineiro Lunar",goal:"Colete três sementes e chegue à estufa; gravidade muda na faixa ciano",g:1280,jump:460,max:210,run:285,acc:1100,brake:1500},
 mola:{name:"Oficina das Molas",goal:"Use a mola, atravesse plataforma móvel e retire três engrenagens",g:1500,jump:465,max:220,run:300,acc:1250,brake:1650}
};
function level(id,seed=1,profile="baseline"){if(profile!=="baseline"&&!(id==="vale"&&["observed063","observed063r2","observed063r3"].includes(profile)))throw Error("unknown profile");const c={...configs[id],...(profile!=="baseline"?{"minStart":100,"acc":350,"brake":450,"max":325,"g":1000,"jump":520,"releaseGravity":2800,...(profile!=="observed063"?{stopThreshold:100,...(profile==="observed063r3"?{repeatJump:true,checkpointRule:true}:{})}: {})}:{})};if(!c)throw Error("unknown level");const ofs=(seed%3)*15;let solids=[rect(0,420,440,60),rect(560,420,430,60),rect(1020,420,380,60),rect(1510,420,440,60),rect(2020,420,500,60),rect(270,340,130,18),rect(660,330,110,18),rect(1170,320,140,18),rect(1600,335,140,18),rect(2220,340,145,18)],items=[{x:145,y:378,kind:"coin"},{x:320,y:300,kind:"coin"},{x:615,y:378,kind:"coin"},{x:1240,y:280,kind:"coin"},{x:1770,y:378,kind:"coin"}],foes=[{x:735+ofs,y:390,w:30,h:30,lo:680,hi:870,vx:65},{x:1680+ofs,y:390,w:30,h:30,lo:1650,hi:1850,vx:-70}],power=[{x:190,y:376,kind:"shield"},{x:1530,y:376,kind:"shield"}];
if(id==="lua"){solids=[rect(0,420,550,60),rect(680,420,630,60),rect(1440,420,520,60),rect(2080,420,440,60),rect(830,315,135,18),rect(1120,265,140,18),rect(1610,340,130,18)];items=[{x:150,y:378,kind:"seed"},{x:910,y:275,kind:"seed"},{x:1745,y:378,kind:"seed"}];foes=[];power=[]}
if(id==="mola"){solids=[rect(0,420,450,60),rect(690,420,620,60),rect(1500,420,1020,60),rect(730,310,110,18),rect(1160,320,130,18),rect(1830,320,140,18)];items=[{x:220,y:378,kind:"gear"},{x:775,y:270,kind:"gear"},{x:1995,y:378,kind:"gear"}];foes=[];power=[]}
return {id,seed,profile,c,w:2520,t:0,status:"play",p:{x:35,y:380,w:28,h:40,vx:0,vy:0,grounded:false,health:1,inv:0,facing:1},solids,foes,items:items.map((i,n)=>({...i,id:n,taken:false})),power:power.map((i,n)=>({...i,id:n,taken:false})),moving:id==="mola"?{x:475,y:350,w:90,h:18,origin:475}:null,spring:id==="mola"?rect(400,400,40,20):null,checkpoint:0,coins:0,score:0,attempts:3,events:[],pause:false,last:{jump:false},maxX:0,...(profile==="observed063r3"?{spawn:{x:35,y:370},checkpoints:[{id:1,x:1080,y:388,w:32,h:32,spawnX:1080,spawnY:370}],currency:100}: {})};}
function reset(s){let n=level(s.id,s.seed,s.profile);return n}
function hitRect(s,r){return s.solids.find(o=>overlap(r,o))||(s.moving&&overlap(r,s.moving)?s.moving:null)}
function moveX(s,dx){const p=s.p;const steps=Math.max(1,Math.ceil(Math.abs(dx)/8));for(let i=0;i<steps;i++){const d=dx/steps,q={...p,x:p.x+d},o=hitRect(s,q);if(o){p.x=d>0?o.x-p.w:o.x+o.w;p.vx=0;return}p.x=clamp(q.x,0,s.w-p.w)}}
function moveY(s,dy){const p=s.p,steps=Math.max(1,Math.ceil(Math.abs(dy)/8));p.grounded=false;for(let i=0;i<steps;i++){const d=dy/steps,q={...p,y:p.y+d},o=hitRect(s,q);if(o){p.y=d>0?o.y-p.h:o.y+o.h;p.vy=0;p.grounded=d>0;return}p.y=q.y}}
function respawn(s){s.attempts--;s.events.push("queda");if(s.attempts<=0){s.status="lost";return}let x=s.checkpoint===1?1060:35,y=370;if(s.c.checkpointRule){const q=s.checkpoints.find(a=>a.id===s.checkpoint);x=q?q.spawnX:s.spawn.x;y=q?q.spawnY:s.spawn.y;if(q){let fee=Math.min(s.currency,Math.max(25,Math.floor(s.currency*.1)));s.currency-=fee;s.events.push("checkpoint_fee:"+fee)}}s.p={x,y,w:28,h:40,vx:0,vy:0,grounded:false,health:1,inv:60,facing:1}}
function step(s,input={}){if(s.status!=="play"||s.pause)return s;const p=s.p,c=s.c,prev={x:p.x,y:p.y};s.t++;p.inv=Math.max(0,p.inv-1);let dir=(input.right?1:0)-(input.left?1:0);
if(s.moving){let mx=s.moving.x;s.moving.x=s.moving.origin+100*(1-Math.cos(s.t*0.022));if(Math.abs(p.y+p.h-s.moving.y)<0.5&&p.x+p.w>mx&&p.x<mx+s.moving.w)moveX(s,s.moving.x-mx);}
if(dir){p.facing=dir;if(c.minStart&&Math.abs(p.vx)<0.0001)p.vx=dir*c.minStart}let max=input.run?c.run:c.max,target=dir*max;p.vx=dir?p.vx+clamp(target-p.vx,-c.acc*DT,c.acc*DT):p.vx-Math.sign(p.vx)*Math.min(Math.abs(p.vx),c.brake*DT);
if(!dir&&c.stopThreshold&&Math.abs(p.vx)<=c.stopThreshold+1e-8)p.vx=0;
if(input.jump&&(c.repeatJump||!s.last.jump)&&p.grounded){p.vy=-c.jump;p.grounded=false;s.events.push("jump")}
let grav=s.id==="lua"&&p.x>650&&p.x<1410?c.g*.37:c.g;if(!input.jump&&p.vy<0&&c.releaseGravity)grav=c.releaseGravity;else if(!input.jump&&p.vy<-200)p.vy=-200;p.vy=Math.min(740,p.vy+grav*DT);
moveX(s,p.vx*DT);moveY(s,p.vy*DT);
if(s.spring&&p.y+p.h>=s.spring.y&&overlap(p,{...s.spring,y:s.spring.y-2,h:22})&&p.vy>=0){p.vy=-850;p.grounded=false;s.events.push("spring")}
for(const f of s.foes){f.x+=f.vx*DT;if(f.x<f.lo||f.x>f.hi){f.x=clamp(f.x,f.lo,f.hi);f.vx=-f.vx}if(!f.dead&&overlap(p,f)){if(prev.y+p.h<=f.y+7&&p.vy>=0){f.dead=true;p.vy=-310;s.score+=100;s.events.push("stomp")}else if(!p.inv){if(p.health>1){p.health--;p.inv=90;s.events.push("damage")}else {respawn(s);break}}}}
for(const a of s.items)if(!a.taken&&overlap(p,rect(a.x-10,a.y-10,20,20))){a.taken=true;s.coins++;if(s.c.checkpointRule)s.currency++;s.score+=10;s.events.push("item")}
for(const a of s.power)if(!a.taken&&overlap(p,rect(a.x-13,a.y-13,26,26))){a.taken=true;p.health=2;s.events.push("power")}
if(p.y>(s.c.checkpointRule?(s.worldHeight||H):H)+60)respawn(s);if(s.c.checkpointRule){for(const q of s.checkpoints){if(overlap(p,q)&&s.checkpoint!==q.id){s.checkpoint=q.id;s.events.push("checkpoint")}}}else if(p.x>1050&&p.x<1300&&p.grounded&&s.checkpoint===0){s.checkpoint=1;s.events.push("checkpoint")}
s.maxX=Math.max(s.maxX,p.x);if(p.x>=2440&&p.y<420&&(s.id==="vale"||s.coins>=3)){s.status="won";s.events.push("exit")}
s.last={jump:!!input.jump};if(s.events.length>1000)s.events.shift();return s}
function replay(id,seed,inputs,profile="baseline"){let s=level(id,seed,profile);for(const i of inputs)step(s,i);return s}
function snapshot(s){return JSON.parse(JSON.stringify(s))}
const A={configs,level,step,replay,snapshot,reset,overlap,DT,W,H};if(typeof module==="object"&&module.exports)module.exports=A;else G.PlayerPlatformR19=A})(globalThis);
