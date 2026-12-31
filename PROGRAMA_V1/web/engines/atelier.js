'use strict';
// Dressing and motion layer for the existing articulated, metre-based PLAYER skeleton.
window.Atelier=(()=>{
 const T=THREE,pi=Math.PI;
 const profiles=[
  [1.94,1.14,1.12,0x9aa9b9,0xd1ae62],
  [1.79,.94,.94,0xb8c6d1,0xbd8546],
  [1.86,.97,.95,0x61648e,0xe4bc73],
  [1.71,.93,.92,0x506970,0xadc2c3]
 ];
 function kit(keep){
  const steel=Forja.surface(keep,3),grain=Forja.surface(keep,2,1.7);
  const cloth=document.createElement('canvas');cloth.width=cloth.height=256;
  const g=cloth.getContext('2d');g.fillStyle='#acaca8';g.fillRect(0,0,256,256);
  for(let y=0;y<256;y+=2)for(let x=0;x<256;x+=2){
   g.fillStyle=(x+y)%4?'#858580':'#cbcbc7';g.fillRect(x,y,2,1);
  }
  g.strokeStyle='#ece2ad';g.lineWidth=3;g.strokeRect(6,6,244,244);
  g.lineWidth=1;for(let i=0;i<256;i+=12)g.strokeRect(i,242,6,6);
  const weave=keep(new T.CanvasTexture(cloth));weave.anisotropy=8;
  return {steel,grain,weave};
 }
 function create(scene,keep,textures,role,side,variant=0){
  const [height,width,depth,tone,trim]=profiles[role];
  const rig=PlayerRig.create(scene,keep,'runner',textures.steel.map);
  const {root,hips,head,arms,legs}=rig,torso=hips.children[0];
  const scale=(height+(variant%3-1)*.025)/1.92;
  root.scale.set(scale*width,scale,scale*depth);
  const dye=side?[0x922f21,0xb74323,0x681837,0x8d3833][role]:[0x065464,0x178d95,0x374bb2,0x116c62][role];
  let plate,gold,leather,fabric;
  const colored=new Set();
  root.traverse(o=>{
   if(!o.isMesh||colored.has(o.material))return;
   const m=o.material;colored.add(m);
   if(m.metalness>.6){plate=m;m.color.set(tone);m.metalness=.39;Object.assign(m,textures.steel);m.bumpMap=null}
   else if(m.metalness>.5){gold=m;m.color.set(trim);m.metalness=.42}
   else if(m.color.getHex()===0x168885){fabric=m;m.color.set(dye);m.map=textures.weave;m.bumpMap=textures.weave;m.bumpScale=.004}
   else if(m.color.getHex()===0x42312a){leather=m;Object.assign(m,textures.grain);m.bumpMap=null;m.color.set(0x804827)}
  });
  const gem=keep(new T.MeshStandardMaterial({color:side?0xff6329:0x45eaff,emissive:side?0x8a2107:0x127e98,metalness:.18,roughness:.2}));
  const black=keep(new T.MeshStandardMaterial({color:0x131a24,roughness:.64}));
  const orb=keep(new T.SphereGeometry(1,14,10)),cyl=keep(new T.CylinderGeometry(1,1,1,16)),point=keep(new T.OctahedronGeometry(1)),block=keep(new T.BoxGeometry());
  const group=(p,x,y,z)=>{const o=new T.Group();p.add(o);o.position.set(x,y,z);return o};
  function part(p,g,m,x,y,z,w,h=w,d=w){
   const o=new T.Mesh(g,m);o.position.set(x,y,z);o.scale.set(w,h,d);o.castShadow=o.receiveShadow=true;p.add(o);return o;
  }
  function cord(p,m,r,knots){
   const curve=new T.CatmullRomCurve3(knots.map(v=>new T.Vector3(...v)));
   return part(p,keep(new T.TubeGeometry(curve,16,r,7,false)),m,0,0,0,1);
  }
  // Lamellar gorget, helmet visor, embossed breastplate and a buckled belt.
  part(torso,orb,fabric,0,.568,0,.177,.074,.157);
  part(torso,orb,leather,0,.112,0,.201,.041,.151);
  part(torso,block,gold,0,.112,-.158,.093,.063,.019);
  part(torso,block,leather,0,.112,-.172,.058,.039,.014);
  part(torso,point,gold,0,.397,-.169,.078,.106,.02);
  part(torso,point,gem,0,.401,-.184,.034,.062,.014);
  part(head,orb,black,0,.117,-.084,.098,.018,.054);
  part(head,point,gold,0,.107,-.147,.016,.07,.015);
  for(const f of [-1,1]){
   part(head,orb,gem,f*.042,.117,-.131,.025,.004,.005);
   part(head,orb,gold,f*.097,.121,-.022,.016,.025,.025);
   part(head,orb,plate,f*.063,.07,-.095,.044,.056,.038);
   for(let j=0;j<3;j++)part(head,block,black,f*(.031+j*.015),.07,-.133,.005,.035,.006).rotation.z=-f*.23;
   cord(torso,gold,.007,[[f*.176,.48,-.095],[f*.133,.43,-.153],[f*.028,.4,-.173]]);
   part(torso,orb,gold,f*.151,.458,-.129,.022);
   part(torso,orb,leather,f*.155,.015,-.109,.062,.064,.044);
   part(torso,orb,gold,f*.155,.024,-.152,.008);
   const i=f===1?1:0,{arm,elbow,palm}=arms[i];
   part(arm,orb,role===0?gold:plate,f*.026,.009,0,.138,.103,.147);
   part(arm,orb,role===0?plate:fabric,f*.028,.037,0,.143,.096,.155);
   part(arm,point,gold,f*.144,.02,-.036,.024,.068,.05);
   for(let j=0;j<3;j++){
    part(elbow,cyl,j===1?leather:gold,0,-.165-j*.027,0,.058,.012,.07);
    part(legs[i].shin,orb,gold,f*.071,.023-j*.024,-.078,.009);
   }
   for(let j=0;j<4;j++)part(palm,orb,leather,f*.03,-.034-.022*j,-.025,.032,.015,.033);
   part(palm,orb,leather,-f*.035,-.035,-.028,.024,.037,.025);
  }
  // Overlapping tassets follow the hip independently of the cuirass.
  part(hips,orb,black,0,-.054,0,.209,.154,.152);
  const skirts=[],plateGeo=block;
  for(const f of [-1,1]){
   const i=f===1?1:0;
   const skirt=group(hips,f*.12,.06,-.125);
   skirts.push(skirt);
   skirt.rotation.z=f*.12;
   for(let j=0;j<4;j++){
    const flap=part(skirt,plateGeo,plate,0,-.042-j*.058,-j*.012,.173,.081,.029);
    part(skirt,plateGeo,gold,0,-.076-j*.058,-j*.012-.016,.168,.008,.007).rotation.y=-f*.24;
    flap.rotation.y=-f*.24;
    part(skirt,orb,gold,-f*.053,-.045-j*.058,-.031-j*.012,.006);
   }
   const {thigh,shin}=legs[i],{arm,elbow,palm}=arms[i];
   part(thigh,orb,black,0,-.398,0,.079,.119,.088);
   part(shin,orb,plate,0,.003,-.058,.082,.091,.066);
   part(shin,point,gold,0,.005,-.122,.029,.059,.011);
   part(arm,orb,black,0,-.298,0,.068,.102,.069);
   part(elbow,orb,plate,0,.018,.042,.071,.079,.057);
   part(palm,orb,plate,f*.038,-.042,.01,.026,.068,.046);
   for(let j=0;j<4;j++)part(palm,orb,plate,f*.054,-.031-.02*j,-.024,.016,.012,.02);
   for(let j=0;j<5;j++){
    const a=(j-2)*.39;
    part(arm,orb,gold,f*.123*Math.sin(a),-.085,-.134*Math.cos(a),.0085);
   }
  }
  // Split mantle for the oracle and a short travelling sash for the scout.
  // Hang each panel from the belt so it can follow the leading thigh.
  const drapes=[];
  if(role===2||role===3){
   for(const f of [-1,1]){
    const panel=group(hips,f*.118,.033,-.172);
    const rows=18,cols=10,xyz=[],uv=[],idx=[],length=role===2?.76:.37;
    for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
     const t=j/rows,u=i/cols,w=(u-.5)*(.199+.064*t);
     xyz.push(w+f*.062*t,-length*t+.055*t**4*Math.abs(2*u-1),-.027*t-.014*Math.cos(u*pi*6)+w*w*2.6);
     uv.push(u,1-t);
     const b=j*(cols+1)+i;
     if(i&&j)idx.push(b-cols-2,b-cols-1,b,b-cols-2,b,b-1);
    }
    const g=keep(new T.BufferGeometry());
    g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    g.setIndex(idx);g.computeVertexNormals();part(panel,g,fabric,0,0,0,1);
    for(const edge of [-1,1])cord(panel,gold,.004,Array.from({length:6},(_,i)=>{
     const t=i/5;return [edge*(.094+.03*t)+f*.062*t,-length*t+.055*t**4,-.027*t-.014+.018];
    }));
    if(role===2)for(let j=0;j<3;j++)part(panel,point,gold,f*.04,-length*.66-j*.045,-.039,.016,.021,.006);
    drapes.push(panel);
   }
  }
  if(role===3){
   cord(torso,leather,.028,[[-.18,.507,-.11],[-.07,.37,-.18],[.055,.241,-.166],[.177,.11,-.12]]);
   for(let j=0;j<4;j++)part(torso,block,gold,-.115+j*.041,.425-j*.047,-.195,.028,.012,.009).rotation.z=.73;
  }
  const crest=group(head,0,.224,0);
  if(role<2){
   for(let j=-3;j<=3;j++)cord(crest,fabric,.012,[[j*.007,0,-.04],[j*.008,.105,.014],[j*.011,.116,.14],[j*.013,.03,.235],[j*.01,-.07+Math.abs(j)*.018,.26]]);
   part(crest,orb,gold,0,.012,0,.05,.035,.073);
   if(role===1){
    for(const a of [-1,1])for(let i=0;i<4;i++){
     const fin=part(head,point,i%2?plate:gold,a*(.111+.011*i),.15+i*.017,.07,.017,.03,.137);
     fin.rotation.x=-.23-i*.15;
    }
    for(const a of [-1,1])cord(head,leather,.025,[[a*.062,.158,.07],[a*.078,.08,.122],[a*.094,-.09,.144],[a*.12,-.246,.21]]);
   }
  }else if(role===2){
   for(let j=0;j<7;j++){
    const a=j*pi/6;
    part(crest,point,gold,.106*Math.cos(a),.046*Math.sin(a)-.046,.03,.025,.112,.023).rotation.z=a-pi/2;
   }
  }else{
   part(head,orb,fabric,0,.154,.038,.124,.134,.144);
   part(head,orb,leather,0,.047,-.089,.107,.057,.061);
  }
  const grip=group(arms[1].palm,0,-.074,-.015);
  function blade(p,length){
   part(p,cyl,leather,0,0,0,.021,.31);
   part(p,orb,gold,0,-.155,0,.036);
   part(p,block,gold,0,.124,0,.225,.031,.042);
   part(p,point,plate,0,.125+length*.48,0,.058,length*.53,.022);
   part(p,point,gold,0,.125+length*.38,-.018,.011,length*.38,.006);
  }
  let shield;
  if(role===0){
   blade(grip,.86);
   shield=group(arms[0].palm,-.099,.04,-.053);
   shield.rotation.y=-.93;
   part(shield,cyl,leather,.02,0,0,.356,.02).rotation.z=pi/2;
   cord(shield,leather,.018,[[.03,-.135,0],[.15,-.09,0],[.15,.09,0],[.03,.135,0]]);
   for(const j of [-1,1])part(shield,block,leather,.041,0,j*.1,.024,.5,.041);
   for(let i=0;i<8;i++){
    const a=i*pi/4;
    part(shield,point,gold,-.053,.225*Math.sin(a),.225*Math.cos(a),.015,.029,.098).rotation.x=-a;
   }
   for(const [r,x,m] of [[.397,0,gold],[.372,-.013,plate],[.312,-.024,fabric],[.143,-.039,gold],[.112,-.064,plate]]){
    part(shield,cyl,m,x,0,0,r,.036).rotation.z=pi/2;
   }
   for(let j=0;j<12;j++)part(shield,orb,gold,-.044,.34*Math.cos(j*pi/6),.34*Math.sin(j*pi/6),.015);
  }else if(role===1||role===2){
   part(grip,cyl,leather,0,.226,0,.022,1.52);
   for(const y of [-.49,.12,.17,.78,.94])part(grip,cyl,gold,0,y,0,.031,.04);
   if(role===1)part(grip,point,plate,0,1.146,0,.067,.228,.032);
   else{
    part(grip,keep(new T.TorusGeometry(.129,.012,9,28)),gold,0,1.08,0,1);
    part(grip,point,gem,0,1.08,0,.058,.1,.056);
   }
  }else{
   blade(grip,.38);const other=group(arms[0].palm,0,-.065,0);other.rotation.x=-1.2;blade(other,.38);
  }
  let stride=0;
  function pose(dt,t,speed,phase=-1,recoil=0){
   rig.animate(dt,t,speed);
   const active=phase>=0&&phase<1;
   const swing=active?Math.sin(pi*phase):0;
   const thrust=active?Math.sin(pi*Math.min(1,Math.max(0,(phase-.23)/.6))):0;
   const wind=active?Math.sin(pi*Math.min(1,phase/.43)):0;
   stride+=dt*speed*4;
   const advance=role===1?.205:.115;
   hips.position.z=-advance*thrust+.09*recoil;
   hips.position.y-=.066*swing+.035*recoil+(speed?.024*Math.cos(stride*2):0);
   torso.rotation.x+=.17*recoil-.18*thrust;
   torso.rotation.y+=wind*.41-thrust*(role===3?1.12:.52);
   head.rotation.y=-torso.rotation.y*.64+.06*Math.sin(t*1.73);head.rotation.x=.04*Math.cos(t*1.9);
   for(let i=0;i<2;i++)skirts[i].rotation.x=.18+Math.max(0,legs[i].thigh.rotation.x)*.74;
   drapes.forEach((panel,i)=>{
    panel.rotation.x=.085+Math.max(0,legs[i].thigh.rotation.x)*.83+.045*Math.sin(t*3.8+i);
    panel.rotation.z=(i?1:-1)*(.09+.12*swing);
   });
   crest.rotation.x=.08*Math.sin(t*3)+.11*wind;
   const r=arms[1],l=arms[0];
   r.arm.rotation.x+=.35+(role===2?1.48*swing:1.17*thrust)+.51*wind;
   r.arm.rotation.z=.17+.38*wind+.15*swing;
   r.elbow.rotation.x+=.44+.68*wind-.45*thrust;
   grip.rotation.x=-r.arm.rotation.x-r.elbow.rotation.x-.32-(role===2?.17:1.18)*thrust+.48*wind;
   l.arm.rotation.x+=(role===0?.61:.18)+(role===3?1.26*Math.max(0,swing-thrust*.62):.27*recoil);
   l.elbow.rotation.x+=(role===0?.68:.26)+.57*recoil;
   l.arm.rotation.x+=.46*recoil;r.arm.rotation.x+=.41*recoil;
   if(shield){
    shield.rotation.x=-l.arm.rotation.x-l.elbow.rotation.x+.1-.18*recoil;
    shield.rotation.y=-.95-.35*recoil;
    shield.position.set(-.15,0,0).applyQuaternion(shield.quaternion);
    shield.position.y-=.066;
   }
   if(!speed){
    legs[0].thigh.rotation.x+=.14+.38*thrust;
    legs[1].thigh.rotation.x-=.16;
    for(const leg of legs){leg.shin.rotation.x-=.27*swing;leg.boot.rotation.x=-(leg.thigh.rotation.x+leg.shin.rotation.x)}
   }
  }
  return {...rig,pose};
 }
 return {create,kit,profiles};
})();
