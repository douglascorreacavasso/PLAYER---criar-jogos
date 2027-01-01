// Dimensions in local millimetres. Curved cross sections follow the projected muzzle.
function makeLips(T,head,id,lip){
 const cols=64,rows=20,geo=new T.BufferGeometry(),idx=[],colors=[];
 const pos=new T.Float32BufferAttribute(new Float32Array(3*(cols+1)*(rows+1)),3);
 for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
  const n=j*(cols+1)+i;
  if(i&&j)idx.push(n-cols-2,n-1,n,n-cols-2,n,n-cols-1);
  const c=new T.Color(j===9?0xe6cbb4:j===12?0x812f39:j>=8&&j<=11?0x260f19:lip??(id?0x954d48:0xbf2947));
  colors.push(...c.multiplyScalar((j===7||j===13?.51:j===8?.33:j===16?1.24:.93)+.04*Math.cos(i*2)).toArray());
 }
 geo.setIndex(idx);geo.setAttribute('position',pos);
 geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 const lips=new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true,roughness:.47,side:T.DoubleSide}));
 head.add(lips);
 return (text,elapsed,smile)=>{
  const unit=elapsed/.165,k=Math.floor(unit),letter=text[k]?.toLowerCase()||'';
  const opening=!letter||/[mpb\s.,!]/.test(letter)?0:/[aáãâeéê]/.test(letter)?1:/[oóõu]/.test(letter)?.76:.42;
  const phase=unit-k,space=mouthAction({side:0,opening,phase}).space;
  for(let i=0;i<=cols;i++){
   const u=i/32-1,a=Math.abs(u),f=1-u*u;
   const {upper,lower,space:gap}=mouthAction({side:a,opening,phase});
   const x=u*((id?26:24.5)+smile*1.6-(/[oóõu]/.test(letter)?space*.3:0));
   const y=(id?-69:-66)-.75*Math.cos(u*7)+a*a*(smile*3.8-1);
   const z=(id?33.7:36.1)-.0188*x*x;
   for(let j=0;j<=rows;j++){
    const top=j<8,bottom=j>12,t=top?1-j/7:bottom?(j-13)/7:0;
    const h=top?gap*.19+upper*t:bottom?-gap*.81-lower*t:gap*(.19-[0,.02,.29,.77,1][j-8]);
    const bulge=(top||bottom)?Math.sin(Math.PI*t)*2.15-t*(top?1.05:2.5):-.25;
    pos.setXYZ(j*65+i,x,y+h,z+bulge*f);
   }
  }
  pos.needsUpdate=true;geo.computeVertexNormals();return space;
 };
}
