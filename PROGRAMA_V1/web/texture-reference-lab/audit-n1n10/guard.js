"use strict";
const rms=(a,b)=>Math.sqrt(a.reduce((s,v,i)=>s+(v-b[i])**2,0)/a.length);
function metrics(a,b){
 if(!Array.isArray(a)||!Array.isArray(b)||a.length!==14||b.length!==14||[...a,...b].some(v=>!Number.isFinite(v)||v<0||v>1))throw Error("invalid descriptor");
 return {total:rms(a,b),color:rms(a.slice(0,3),b.slice(0,3)),structure:rms(a.slice(3,6),b.slice(3,6)),luminanceHistogram:rms(a.slice(6),b.slice(6))};
}
function gate(base,frozen){
 for(const record of [base,frozen])for(const p of ["train","hold","third"])for(const k of ["total","color","structure","luminanceHistogram"])if(!Number.isFinite(record[p]?.[k])||record[p][k]<0||record[p][k]>1)return false;
 return frozen.train.total<base.train.total-.001&&frozen.hold.total<base.hold.total-.001&&frozen.third.total<base.third.total-.001&&["color","structure","luminanceHistogram"].every(k=>frozen.third[k]<=base.third[k]+.025);
}
module.exports={metrics,gate};
