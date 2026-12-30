'use strict';
(function(G){
// Unidades fictícias de jogo. Conserva a água entre gelo, líquido e vapor.
function create(){
 const s={heat:1,ice:0,water:0,evaporated:0,steam:0,smoke:0,lit:true,intensity:1};
 s.add=(kind,amount=1)=>{
  if(!['water','ice'].includes(kind)||!Number.isFinite(amount)||amount<=0||amount>1)return false;
  s[kind]+=amount;return true;
 };
 s.step=dt=>{
  const melt=Math.min(s.ice,dt*(.14+s.heat*.36));
  s.ice-=melt;s.water+=melt;
  const evap=Math.min(s.water,dt*s.heat*1.2);
  s.water-=evap;s.evaporated+=evap;
  s.heat=Math.max(0,Math.min(1,s.heat-.57*melt-1.03*evap+dt*(s.lit?(s.water+s.ice<.001?.16:0):-.085)));
  s.steam=Math.max(0,Math.min(1,s.steam+evap*4-dt*.38));
  if(s.lit&&s.heat<.45){s.lit=false;s.smoke=1}
  if(!s.lit)s.smoke=Math.max(0,s.smoke-dt*.115);
  s.intensity=s.lit?Math.min(1,(s.heat-.45)/.55):0;
 };
 return s;
}
const api={create};if(typeof module==='object')module.exports=api;else G.PlayerHearth=api;
})(globalThis);
