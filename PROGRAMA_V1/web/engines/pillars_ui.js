'use strict';
window.Pillars=(()=>{
 let p,map,img,link,key;
 function mount(id){
  key=id;p=window.PILARES[id];
  if(!p)return;
  map=atob(RELIEF[p.material]);
  img=new Image();img.src='materials/m'+p.material+'.webp';
  if(!link){
   link=document.createElement('a');
   link.style.cssText='display:block;color:#87e7cd;font:600 14px system-ui;padding:8px 0';
  }
  const host=document.querySelector('#help,#info');
  host?.after(link);
  link.href='campanhas.html#'+id.replace(/-(\d)$/,'/$1');
  link.textContent='Campanha · '+p.title+' →';
  link.dataset.win='';
  try{if(localStorage.getItem('r7.medal.'+key))finish()}catch{}
  link.title=p.text[0];
  const board=document.querySelector('#board');
  if(board){
   board.style.backgroundImage='linear-gradient(#06233399,#0a242daa),url('+img.src+')';
   board.style.backgroundSize='cover';
   board.style.boxShadow='inset 0 0 24px #0007,0 2px 0 '+p.color.accent;
  }
 }
 function finish(){
  if(!p||link.dataset.win===key)return;
  try{localStorage.setItem('r7.medal.'+key,'1');link.dataset.win=key;link.textContent+='  +1 provisão'}catch{}
 }
 function relief(im){
  if(!p)return;
  const data=im.data;
  for(let i=0;i<data.length;i+=4){
   const x=(i/4)%im.width,y=Math.floor(i/4/im.width);
   const z=map.charCodeAt((y&127)*128+(x&127))-map.charCodeAt(((y+2)&127)*128+((x+2)&127));
   const gray=(data[i]+data[i+1]+data[i+2])/3;
   for(let j=i;j<i+3;j++)data[j]=(gray+(data[j]-gray)*p.saturation+z*p.grain*p.detail)*p.exposure;
  }
 }
 function paint(ctx){
  if(!img?.naturalWidth)return;
  ctx.save();ctx.globalCompositeOperation='soft-light';ctx.globalAlpha=p.grain;
  ctx.translate(360,225);ctx.rotate(p.angle*Math.PI/180);ctx.drawImage(img,-440,-440,880,880);ctx.restore();
 }
 return {mount,finish,relief,paint,get active(){return p}};
})();
