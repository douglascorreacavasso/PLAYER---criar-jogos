'use strict';
(function(G){

function check(a,b,w,h){if(!Number.isInteger(w)||!Number.isInteger(h)||w<8||h<8||w*h>65536||a?.length!==w*h*4||b?.length!==w*h*4)throw Error('Quadros inválidos');}
function estimate(a,b,w,h,{radius=4}={}){
 check(a,b,w,h);if(!Number.isInteger(radius)||radius<1||radius>8||w<=2*radius+4||h<=2*radius+4)throw Error('Raio inválido');
 // Fixed interior for all candidates; clipped RGB residual reduces influence of moving sprites.
 const samples=[];let textured=0;
 for(let y=radius;y<h-radius;y+=2)for(let x=radius;x<w-radius;x+=2){const k=(y*w+x)*4;const edge=Math.abs(a[k]-a[k+4])+Math.abs(a[k+1]-a[k+5])+Math.abs(a[k+2]-a[k+6])+Math.abs(a[k]-a[k+w*4])+Math.abs(a[k+1]-a[k+w*4+1])+Math.abs(a[k+2]-a[k+w*4+2]);if(edge>35)textured++;samples.push([x,y,k]);}
 if(textured<Math.max(12,samples.length*.12))return {accepted:false,dx:0,dy:0,reason:'textura insuficiente'};
 const costs=[];for(let dy=-radius;dy<=radius;dy++)for(let dx=-radius;dx<=radius;dx++){let cost=0;for(const [x,y,k] of samples){const j=((y+dy)*w+x+dx)*4;cost+=Math.min(60,(Math.abs(a[k]-b[j])+Math.abs(a[k+1]-b[j+1])+Math.abs(a[k+2]-b[j+2]))/3);}costs.push({dx,dy,cost:cost/samples.length});}
 costs.sort((a,b)=>a.cost-b.cost||Math.hypot(a.dx,a.dy)-Math.hypot(b.dx,b.dy)||a.dy-b.dy||a.dx-b.dx);const best=costs[0],zero=costs.find(c=>!c.dx&&!c.dy),margin=costs[1].cost-best.cost,improvement=(zero.cost-best.cost)/Math.max(1,zero.cost);
 if(!best.dx&&!best.dy)return {accepted:false,dx:0,dy:0,reason:'sem translação dominante',cost:best.cost};
 const accepted=best.cost<20&&improvement>=.3&&margin>=1.5&&Math.abs(best.dx)<radius&&Math.abs(best.dy)<radius;
 return {accepted,dx:accepted?best.dx:0,dy:accepted?best.dy:0,candidate:[best.dx,best.dy],cost:best.cost,margin,improvement,reason:accepted?'translação visual dominante':'estimativa ambígua ou fora do limite'};
}
function compensate(a,b,w,h,estimate){check(a,b,w,h);const {dx,dy,accepted}=estimate;if(!accepted)return new Uint8ClampedArray(a);if(!Number.isInteger(dx)||!Number.isInteger(dy)||Math.abs(dx)>=w||Math.abs(dy)>=h)throw Error('Translação inválida');const out=new Uint8ClampedArray(b);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const sx=x-dx,sy=y-dy;if(sx<0||sy<0||sx>=w||sy>=h)continue;const i=(sy*w+sx)*4;out.set(a.subarray(i,i+4),(y*w+x)*4);}return out;}

const api={estimate,compensate};if(typeof module==='object'&&module.exports)module.exports=api;else G.PlayerCameraEngine=api;
})(typeof globalThis!=='undefined'?globalThis:this);
