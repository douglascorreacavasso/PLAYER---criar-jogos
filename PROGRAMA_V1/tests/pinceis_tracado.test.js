'use strict';const T=require('../web/texturas_core.js'),assert=require('node:assert/strict');let n=0;const ok=x=>{assert.ok(x);n++;};const p=T.normalize({level:8}),brush={kind:'paint',radius:.1,strength:1,hardness:.2,color:'#ff0000'};
const click=T.strokePath(p,[[.2,.2]],brush);ok(click.added===1);ok(!click.limited);ok(p.strokes.length===0);
const a=T.strokePath(p,[[.1,.5],[.9,.5]],brush),b=T.strokePath(p,[[.1,.5],[.3,.5],[.5,.5],[.7,.5],[.9,.5]],brush);ok(a.added===b.added);ok(a.recipe.strokes.every((v,i)=>Math.abs(v.u-b.recipe.strokes[i].u)<1e-9));ok(a.recipe.strokes.every(v=>v.v===.5));
for(let x=.1;x<=.9;x+=.02)ok(T.sample(a.recipe,x,.5).color[0]>T.sample(p,x,.5).color[0]);
const long=T.strokePath(p,Array.from({length:400},(_,i)=>[i%2,.5]),{...brush,radius:.01});ok(long.limited);ok(long.recipe.strokes.length===128);ok(long.added===128);
for(const fn of [()=>T.strokePath(p,[],brush),()=>T.strokePath(p,[[NaN,0]],brush),()=>T.strokePath(long.recipe,[[0,0]],brush),()=>T.strokePath(T.normalize({level:1}),[[0,0]],{...brush,kind:'moss'})]){let fail=false;try{fn()}catch(e){fail=true}ok(fail);}
console.log(n+' verificações de traçado aprovadas');