'use strict';
// Ledger local, versionado e separado por perfil/rota. Não confundir
// conclusão de campanha com aprovação gráfica ou motor 3D independente.
(function(root,factory){
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.CampaignProgress=api;
})(globalThis,function(){
 const PREFIX='r7.campaign.completed.v1.';
 function baseStock(profile,trail){
  if(!profile||!Array.isArray(profile.edges)||!Number.isSafeInteger(profile.energy)||
     !Array.isArray(trail)||trail.length!==3)return null;
  if(![1,2].includes(trail[0])||![3,4].includes(trail[1])||![5,6].includes(trail[2]))return null;
  let stock=profile.energy,from=0;
  for(const to of trail){
   const edge=profile.edges.find(e=>e[0]===from&&e[1]===to);
   if(!edge)return null;
   const [,,cost,risk,reward]=edge;
   if(![cost,risk,reward].every(Number.isSafeInteger))return null;
   stock+=reward-cost-(to>=5?Math.floor(risk/3):0);from=to;
  }
  return stock;
 }
 function valid(profile,trail,stock){
  const base=baseStock(profile,trail);
  // Provisão adicional opcional obtida por medalha nativa do Atlas.
  return base!==null&&Number.isSafeInteger(stock)&&(stock===base||stock===base+1);
 }
 function read(store,key,profile){
  try{
   const data=JSON.parse(store.getItem(PREFIX+key));
   if(!data||data.v!==1||!valid(profile,data.trail,data.stock))return null;
   return {v:1,stock:data.stock,trail:[...data.trail]};
  }catch{return null;}
 }
 function complete(store,key,profile,trail,stock){
  if(!valid(profile,trail,stock))return {saved:false,record:null};
  const prev=read(store,key,profile);
  if(prev&&prev.stock>=stock)return {saved:true,record:prev};
  const record={v:1,trail:[...trail],stock};
  try{
   store.setItem(PREFIX+key,JSON.stringify(record));
   return {saved:true,record};
  }catch{return {saved:false,record:null};}
 }
 function overview(store,profiles,id){
  let total=0,completed=0;
  for(const [key,profile] of Object.entries(profiles)){
   if(!profile||!Array.isArray(profile.edges))continue;
   total++;
   if(read(store,key,profile))completed++;
  }
  const routes=[0,1,2].map(mode=>read(store,id+'-'+mode,profiles[id+'-'+mode]));
  return {completed,total,routes};
 }
 return {read,complete,overview,baseStock};
});
