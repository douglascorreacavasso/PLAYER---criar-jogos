/* Own shared geometric fixtures; input through engine's normal step, never patch outcome. */
function run(A,profile="baseline",split="train"){
 function fixture(x,wall){let s=A.level("vale",1,profile);s.w=1408;s.solids=[{x:0,y:576,w:1408,h:64},{x:0,y:0,w:32,h:576},{x:1376,y:0,w:32,h:576}];if(wall!==null)s.solids.push({x:wall*32,y:0,w:32,h:576});s.items=[];s.power=[];s.foes=[];s.p.x=x;s.p.y=480;s.checkpoint=0;for(let i=0;i<60;i++)A.step(s,{});return s}
 function step(s,n,input){for(let i=0;i<n;i++)A.step(s,input)}
 function jump(s,held,release){let y=s.p.y,min=y;for(let j=0;j<held+release;j++){A.step(s,{jump:j<held});if((j+1)%6===0)min=Math.min(min,s.p.y)}return y-min}
 let s,x,o;
 if(split==="train"){s=fixture(64,null);x=s.p.x;step(s,36,{right:true});o={"cal.run.dx":s.p.x-x,"cal.run.vx":Math.abs(s.p.vx)};step(s,24,{});o["cal.release.vx"]=Math.abs(s.p.vx);o["cal.jump.long"]=jump(s,48,0);s=fixture(64,null);o["cal.jump.short"]=jump(s,6,42);s=fixture(64,10);x=s.p.x;step(s,120,{right:true});o["cal.wall.stop"]=Math.abs(s.p.vx);o["cal.wall.x"]=s.p.x-x;return o}
 if(split!=="heldout")throw Error("invalid split");
 s=fixture(650,null);x=s.p.x;step(s,18,{left:true});o={"hold.left.dx":Math.abs(s.p.x-x),"hold.left.vx":Math.abs(s.p.vx)};
 s=fixture(650,null);step(s,48,{left:true});step(s,30,{});o["hold.release.vx"]=Math.abs(s.p.vx);
 s=fixture(650,null);o["hold.jump.mid"]=jump(s,15,39);
 s=fixture(850,null);o["hold.jump.long"]=jump(s,39,42);
 s=fixture(700,10);x=s.p.x;step(s,120,{left:true});o["hold.wall.stop"]=Math.abs(s.p.vx);o["hold.wall.x"]=Math.abs(s.p.x-x);return o
}
module.exports={run};