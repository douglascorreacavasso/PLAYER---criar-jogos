// Fibre pigment in rest-space UVs. Deforms with each triangle including the jaw.
// White texels preserve the face. The texture never generates an independent floating surface.
function beardMap(T,seed=6821){
 const n=1024,data=new Uint8Array(n*n*4).fill(255);
 const rnd=()=>((seed=seed*16807%2147483647)/2147483647);
 function stroke(x,y,dx,dy,bend,width,dark){
  const steps=Math.ceil(Math.hypot(dx,dy)*7);
  for(let j=0;j<=steps;j++){
   const t=j/steps;
   const u=Math.round((x+t*dx+t*(1-t)*bend+96)*n/192);
   const v=Math.round((y+t*dy+128)*n/256);
   const r=width*(1-.78*t);
   const k=4*(u+n*v);
   if(k<0||k>=data.length-4)continue;
   for(let i=-1;i<=1;i++){
    const a=(i===0?.86:.45)*Math.min(1,r);
    for(let c=0;c<3;c++){
     const ix=k+i*4+c;
     data[ix]+=a*(dark*(1-c*.16)-data[ix]);
    }
   }
  }
 }
 // Short boxed beard, ascending towards the sideburns. Feather both boundaries.
 for(let j=0;j<24400;j++){
  const sign=rnd()>.5?1:-1,u=rnd()*71,y=-112+rnd()*89;
  const upper=-84+Math.min(61,Math.max(0,u-14)*.96)+8*rnd()-5*rnd();
  if(y>upper||y< -111+.0059*u*u+4*rnd()||u<26&&y>-84+rnd()*4)continue;
  stroke(sign*u,y,sign*(-u*.03+rnd()*1.6-.8),-1.6-rnd()*4,3*rnd()-1.5,.64+rnd()*.72,33+rnd()**2*105);
 }
 // Chevron under the nostrils. Taper at philtrum and blend into the cheek.
 for(let j=0;j<1950;j++){
  const sign=rnd()<.5?-1:1,u=rnd()*31;
  const y=-49-.12*u-.009*u*u-rnd()*5+1.6*rnd();
  const end=-61-.066*u-.012*u*u;
  if(u<.8&&rnd()<.7)continue;
  stroke(sign*u,y,sign*(.4+u*.05+rnd()*2.8),Math.min(-1,end-y+rnd()*3),sign*3,.9+rnd()*.63,19+rnd()**2*114);
 }
 const tex=new T.DataTexture(data,n,n,T.RGBAFormat);
 tex.generateMipmaps=true;tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter;tex.needsUpdate=true;
 return tex;
}
