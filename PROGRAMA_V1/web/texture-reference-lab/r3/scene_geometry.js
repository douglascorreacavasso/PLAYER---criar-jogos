"use strict";
// Own fixed masonry corridor. Each quad is 4 world positions + geometric normal.
const surfaces=[];
function surf(id,name,kind,quads,color){surfaces.push({id,name,kind,quads,color,level:1});}
const Q=(a,b,c,d,n)=>[a,b,c,d,n];
function box(x0,x1,y0,y1,z0,z1){return [
Q([x0,y0,z0],[x1,y0,z0],[x0,y1,z0],[x1,y1,z0],[0,0,-1]),
Q([x1,y0,z1],[x0,y0,z1],[x1,y1,z1],[x0,y1,z1],[0,0,1]),
Q([x0,y0,z1],[x0,y0,z0],[x0,y1,z1],[x0,y1,z0],[-1,0,0]),
Q([x1,y0,z0],[x1,y0,z1],[x1,y1,z0],[x1,y1,z1],[1,0,0]),
Q([x0,y1,z0],[x1,y1,z0],[x0,y1,z1],[x1,y1,z1],[0,1,0]),
Q([x0,y0,z1],[x1,y0,z1],[x0,y0,z0],[x1,y0,z0],[0,-1,0])]}
const gap=.022,left=[],right=[];
for(let row=0;row<6;row++){
 const h=.48,y=.03+row*.52;
 for(let start=-.5*(row%2);start<12;start+=1){
  const z0=Math.max(0,start+gap),z1=Math.min(12,start+.94-gap);
  if(z1<=z0)continue;
  left.push(...box(-2.52,-2.43,y,y+h,z0,z1));right.push(...box(2.43,2.52,y,y+h,z0,z1))
 }
}
surf("left","Parede esquerda - blocos","brick",left);
surf("right","Parede direita - blocos","brick",right);
surf("mortar","Juntas / fundo","concrete",[Q([-2.55,0,0],[-2.55,0,12],[-2.55,3.2,0],[-2.55,3.2,12],[1,0,0]),Q([2.55,0,12],[2.55,0,0],[2.55,3.2,12],[2.55,3.2,0],[-1,0,0])],"#41454a");
surf("floor","Piso","slate",[Q([-2.5,0,0],[2.5,0,0],[-2.5,0,12],[2.5,0,12],[0,1,0])]);
surf("end","Parede final","stone",[Q([2.5,0,12],[-2.5,0,12],[2.5,3.5,12],[-2.5,3.5,12],[0,0,-1])]);
let roof=[];
for(let k=0;k<16;k++){
 const a=k*Math.PI/16,b=(k+1)*Math.PI/16,m=(a+b)/2;
 const pos=(t,z)=>[2.5*Math.cos(t),2.0+1.15*Math.sin(t),z];
 roof.push(Q(pos(a,0),pos(a,12),pos(b,0),pos(b,12),[-Math.cos(m),-Math.sin(m),0]));
}
surf("ceiling","Ab�bada","stone",roof);
let arches=[],piers=[];
for(const z of [2.3,5.1,7.9,10.7]){
 piers.push(...box(-2.42,-2.10,0,2.0,z,z+.25),...box(2.10,2.42,0,2.0,z,z+.25));
 for(let k=0;k<14;k++){
 const a=k*Math.PI/14+.006,b=(k+1)*Math.PI/14-.006,m=(a+b)/2;
 const p=(r,t,Z)=>[r*Math.cos(t),2+(.48*r)*Math.sin(t),Z];
 arches.push(Q(p(2.1,a,z),p(2.4,a,z),p(2.1,b,z),p(2.4,b,z),[0,0,-1]));
 arches.push(Q(p(2.1,a,z),p(2.1,a,z+.25),p(2.1,b,z),p(2.1,b,z+.25),[-Math.cos(m),-Math.sin(m),0]));
 }
}
surf("piers","Pilares de pedra","stone",piers);
surf("arches","Arcos segmentados","stone",arches);
let sconces=[],glows=[];
for(const z of [2,5.4,8.8]){
 sconces.push(...box(-2.42,-2.23,1.75,2.03,z,z+.15));
 glows.push(...box(-2.23,-2.15,2.04,2.22,z+.02,z+.13));
}
surf("torches","Suporte da tocha","metal",sconces);
surf("flames","Luz da tocha (emissiva)","stone",glows,"#ffab42");
function geometry(s,p){
 const a=[];
 for(const q of s.quads){
  const [A,B,C,D,N]=q,tx=B.map((v,i)=>v-A[i]),ty=C.map((v,i)=>v-A[i]),T=norm(tx),u=Math.hypot(...tx),v=Math.hypot(...ty);
  for(const [P,U,V] of [[A,0,0],[B,u,0],[C,0,v],[B,u,0],[D,u,v],[C,0,v]])a.push(...P,...N,...T,U,V);
 }
 return new Float32Array(a)
}
