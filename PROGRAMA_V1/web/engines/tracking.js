'use strict';
(function(G){

const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
function create(){return {nextId:1,active:[],finished:[],lastTime:null,cuts:0};}
function update(previous,observation,time,{maxDistance=.12,maxGap=.65}={}){
 if(!Number.isFinite(time)||(previous.lastTime!==null&&time<=previous.lastTime)||!Number.isFinite(maxDistance)||maxDistance<=0||!Number.isFinite(maxGap)||maxGap<=0)throw Error('Tempo ou limite inválido');
 const s=JSON.parse(JSON.stringify(previous));s.lastTime=time;
 if(observation.global){s.finished.push(...s.active);s.active=[];s.cuts++;return s;}
 const regions=observation.regions||[],pairs=[];s.active=s.active.filter(t=>{if(time-t.last<=maxGap)return true;s.finished.push(t);return false;});
 for(let i=0;i<s.active.length;i++)for(let j=0;j<regions.length;j++){const t=s.active[i],r=regions[j],last=t.points[t.points.length-1],ratio=r.area/last.area,d=dist(last.center,r.center);if(d<=maxDistance&&ratio>=.25&&ratio<=4)pairs.push({i,j,cost:d+.02*Math.abs(Math.log(ratio))});}
 pairs.sort((a,b)=>a.cost-b.cost||a.i-b.i||a.j-b.j);const usedT=new Set(),usedR=new Set();
 function point(r){return {time,center:r.center.slice(),box:r.box.slice(),area:r.area};}
 for(const {i,j} of pairs){if(usedT.has(i)||usedR.has(j))continue;usedT.add(i);usedR.add(j);const t=s.active[i];t.points.push(point(regions[j]));t.last=time;}
 for(let j=0;j<regions.length;j++)if(!usedR.has(j)&&s.active.length<64)s.active.push({id:s.nextId++,last:time,points:[point(regions[j])]});
 return s;
}
function all(s){return [...s.finished,...s.active].sort((a,b)=>a.id-b.id);}

const api={create,update,all};if(typeof module==='object'&&module.exports)module.exports=api;else G.PlayerTrackingEngine=api;
})(typeof globalThis!=='undefined'?globalThis:this);
