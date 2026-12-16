'use strict';
const assert=require('node:assert/strict'),C=require('../web/engines/solid_contact.js'),W=require('../web/engines/world3d_core.js');
let n=0;function check(v,m){assert.ok(v,m);n++;}
const a={min:[0,0,0],max:[.2,.2,.2]},b={min:[1,-1,-1],max:[1.01,1,1]},wall={min:[.5,-1,-1],max:[.51,1,1]};
for(let i=1;i<=500;i++){
 const speed=2+i/10,trigger={...b,min:[1,-1,-1],max:[1+i/100000,1,1]};
 check(Math.abs(C.sweepOverlap(a,trigger,[speed,0,0])-.8/speed)<1e-9,'continuous crossing');
 const blocked=C.move(a,[wall],[speed,0,0]);check(blocked.path.every(p=>C.sweepOverlap(p.body,trigger,p.delta)===null),'no sensor behind wall');
}
check(C.sweepOverlap(a,b,[.8,0,0])===null,'end touch only');
check(C.sweepOverlap(a,{min:[.1,0,0],max:[.3,1,1]},[0,0,0])===0,'stationary overlap');
check(C.sweepOverlap(a,{min:[.2,0,0],max:[.3,1,1]},[-1,0,0])===null,'moving away');
const slide=C.move(a,[wall],[2,2,0]);check(slide.path.length===2,'actual slide segments');
check(Math.abs(slide.path[1].delta[0])<1e-9,'slide after collision');
const o=W.object,base={...o('chao',[0,-.5,0]),w:20,d:20},start=o('inicio',[0,.5,0]),goal=o('chegada',[0,.5,5]);
const make=(extra,regras={})=>W.create({mundo3d:{objetos:[base,start,goal,...extra]},regras});
let g=make([o('inimigo',[0,.5,0])],{vidas:3,tempo:.01});
g.step();check(g.state.fim?.motivo==='tempo'&&g.state.vidas===2,'timeout after nonfatal respawn');
g=make([o('inimigo',[0,.5,0])],{vidas:1,tempo:.01});g.step();check(g.state.fim?.motivo==='vidas','fatal damage precedence');
g=make([o('moeda',[0,.5,0]),o('inimigo',[0,.5,0])]);g.step();check(g.state.vidas===2&&g.state.moedas===0,'hazard first on simultaneous overlap');
g=make([o('moeda',[0,.5,0])]);g.step();g.step();check(g.state.moedas===1&&g.state.pontos===10,'coin once');
g=make([{...o('moeda',[0,1.41,0]),w:.02,h:.01,d:.02}]);g.state.body={min:[-.35,.4,-.35],max:[.35,1.4,.35]};g.state.vy=7;g.step();check(g.state.moedas===1,'vertical crossing');
console.log(n+' verificações novas de sensores e tempo');
