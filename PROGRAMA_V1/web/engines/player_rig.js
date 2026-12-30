'use strict';
(function(G){
const rules={
 human:{heads:7.5,height:1.86,pelvis:.5,walkStance:.60,phases:[0,.5]},
 horse:{walk:[['LH'],['LF'],['RH'],['RF']],trot:[['LH','RF'],['RH','LF']]}
};
function gait(kind,mode){
 if(kind==='human'&&mode==='walk')return rules.human;
 if(kind==='horse'&&['walk','trot'].includes(mode))return rules.horse[mode];
 return null;
}
function solve(phase,running=false){
 const stance=running?.38:rules.human.walkStance;
 const u=phase<stance?phase/stance:(phase-stance)/(1-stance);
 const swing=phase>=stance;
 const stride=running?.365:.306;
 const z=stride*(swing?Math.cos(Math.PI*u):2*u-1);
 const lift=swing?(running?.29:.112)*Math.sin(u*Math.PI):0;
 const y=.825-lift;
 const bend=Math.acos(Math.min(1,Math.hypot(z,y)/.89));
 return {hip:Math.atan2(-z,y)+bend,knee:-2*bend,ankle:bend-Math.atan2(-z,y),swing,z,lift};
}
// Unidades em metros. Cada anel define altura, semieixos e deslocamento em profundidade.
function create(scene,own,role,tex){
 const T=G.THREE,enemy=role==='guardian',runner=role==='runner',pi=Math.PI;
 const group=(p,x=0,y=0,z=0)=>{const g=new T.Group();p.add(g);g.position.set(x,y,z);return g};
 const root=group(scene),hips=group(root,0,.94),chest=group(hips),arms=[],legs=[];
 const mat=(color,options={})=>own(new T.MeshStandardMaterial({color,side:T.DoubleSide,...options}));
 const metal=mat(enemy?0x50545a:0x97a5a7,{metalness:.64,roughness:.39,bumpMap:tex,bumpScale:.009});
 const edge=mat(enemy?0xac6532:0xc29651,{metalness:.57,roughness:.33});
 const hide=mat(0x42312a,{roughness:.81,bumpMap:tex,bumpScale:.021});
 const shadow=mat(0x121922),weave=mat(runner?0x168885:enemy?0x70251f:0x344853,{roughness:.95,bumpMap:tex,bumpScale:.027});
 const eyes=mat(0x130e0a,{emissive:enemy?0xff6a18:0x08131c});
 function surface(p,m,rows,n=20,fold=0){
  const xyz=[],uv=[],idx=[];
  rows.forEach(([y,x,z,d=0],i)=>{
   for(let j=0;j<=n;j++){
    const a=j/n*2*pi,b=1+fold*Math.cos(a*10);
    xyz.push(Math.sin(a)*x*b,y,d+Math.cos(a)*z*b);uv.push(j/n,i/(rows.length-1));
    const k=i*(n+1)+j;
    if(i&&j)idx.push(k-n-2,k-n-1,k,k-n-2,k,k-1);
   }
  });
  const g=own(new T.BufferGeometry());g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.setIndex(idx);g.computeVertexNormals();
  const part=new T.Mesh(g,m);part.castShadow=part.receiveShadow=true;p.add(part);return part;
 }
 const band=(p,m,y,rx,rz,h=.017,d=0)=>surface(p,m,[[y,rx,rz,d],[y+h,rx,rz,d]]);
 surface(chest,weave,[[-.14,.222,.155],[-.07,.197,.135],[.07,.157,.115],[.33,.214,.142],[.54,.22,.12],[.61,.07,.073]],36,.045);
 surface(chest,metal,[[.11,.153,.114],[.2,.169,.125],[.32,.221,.144,-.015],[.43,.245,.155,-.015],[.5,.216,.132],[.55,.102,.104]],36,.025);
 for(let i=0;i<4;i++){
  const y=.04+i*.042,w=.188-i*.008;
  surface(chest,metal,[[y,w,.14],[y+.048,w-.018,.12]]);
  band(chest,i===0?edge:hide,y,w+.002,.141,.007);
 }
 band(chest,hide,.029,.192,.149,.054);
 surface(chest,edge,[[.49,.206,.166],[.526,.183,.149],[.544,.131,.117]]);
 surface(chest,shadow,[[.517,.101,.09],[.714,.08,.079]]);
 const head=group(chest,0,.672);
 surface(head,metal,[[0,.062,.081,-.027],[.04,.091,.114,-.014],[.122,.104,.123],[.172,.104,.115],[.215,.078,.087],[.24,.044,.054],[.248,.001,.001]],32,.023);
 band(head,eyes,.104,.108,.126,.023,-.008);
 band(head,edge,.127,.11,.13,.01,-.006);
 surface(head,metal,[[.018,.062,.091,-.03],[.07,.101,.131,-.019],[.099,.106,.137,-.014]],24,.036);
 surface(head,edge,[[.13,.012,.125],[.204,.011,.1],[.249,.006,.038],[.254,.001,.001]],12);
 for(const side of [-1,1]){
  const thigh=group(hips,side*.101),shin=group(thigh,0,-.445),boot=group(shin,0,-.445);
  legs.push({thigh,shin,boot});
  surface(thigh,hide,[[-.458,.063,.072],[-.37,.078,.089],[-.19,.099,.118],[-.02,.094,.103],[.04,.072,.075]]);
  surface(thigh,metal,[[-.38,.077,.092],[-.325,.086,.102],[-.17,.106,.121]]);
  band(thigh,edge,-.365,.082,.1,.011);
  surface(shin,metal,[[-.4,.048,.055],[-.28,.067,.078,.007],[-.155,.083,.091,.015],[-.07,.069,.079],[.038,.063,.066]],18,.037);
  surface(shin,metal,[[-.081,.055,.052,-.026],[-.012,.085,.079,-.033],[.049,.071,.066,-.027],[.077,.039,.048,-.008]]);
  band(shin,hide,-.265,.075,.087,.024);band(shin,edge,-.103,.081,.091,.013);
  surface(boot,hide,[[-.115,.065,.145,-.071],[-.091,.074,.15,-.074],[-.05,.069,.139,-.068],[-.012,.059,.075,-.012],[.069,.054,.066]]);
  band(boot,shadow,-.115,.071,.151,.016,-.071);
  const arm=group(chest,side*.222,.454),elbow=group(arm,0,-.325),palm=group(elbow,0,-.267);
  arms.push({arm,elbow,palm});arm.rotation.z=side*.117;
  surface(arm,hide,[[-.337,.058,.062],[-.192,.074,.079],[-.03,.082,.092],[.054,.063,.067]]);
  surface(arm,metal,[[-.092,.119,.133],[-.023,.127,.145],[.043,.103,.118],[.079,.066,.086],[.089,.007,.005]],24,.029);
  for(let j=0;j<3;j++){
   const y=-.094-j*.043,rad=.119-j*.012;
   surface(arm,metal,[[y-.042,rad,.126-j*.009],[y+.012,rad-.008,.116-j*.009]]);
   band(arm,j===0?edge:shadow,y-.043,rad+.003,.128-j*.009,.01);
  }
  surface(elbow,metal,[[-.28,.045,.049],[-.163,.059,.068],[-.066,.073,.073],[.04,.057,.061],[.059,.018,.026]],20,.035);
  band(elbow,edge,-.242,.054,.059,.019);
  surface(palm,hide,[[-.132,.025,.044],[-.105,.048,.064],[-.048,.052,.064],[.01,.04,.048]]);
  if(!runner&&side===1){
   const sword=group(palm,0,-.075,0);sword.rotation.x=-pi/2;
   surface(sword,hide,[[-.15,.018,.019],[.145,.018,.019]]);
   surface(sword,edge,[[.112,.14,.019],[.142,.135,.024]],8);
   surface(sword,metal,[[.136,.04,.013],[.86,.029,.008],[1.04,.001,.001]],4);
  }
  if(!runner&&side===-1){
   const shield=group(palm,-.063,.083,0);shield.rotation.z=pi/2;
   surface(shield,metal,[[-.018,.321,.321],[.021,.331,.331],[.08,.23,.23],[.125,.001,.001]],36,.012);
   band(shield,edge,.008,.333,.333,.022);
  }
 }
 const cloak=group(chest,0,.495,.121);
 const pos=[],uv=[],idx=[],n=24;
 for(let j=0;j<=16;j++)for(let i=0;i<=n;i++){
  const u=i/n,t=j/16,a=u*2-1;
  pos.push(a*(.175+.108*t),-t*(runner?.68:.94)+t*t*(.116*a*a+.036*Math.cos(17*u)+.023*Math.sin(52*u)),.018+t*.24+.019*Math.cos(u*32+j*.11)+.055*(1-a*a));
  uv.push(u,1-t);
  const k=j*(n+1)+i;
  if(i&&j)idx.push(k-n-2,k-1,k,k-n-2,k,k-n-1);
 }
 const g=own(new T.BufferGeometry());g.setIndex(idx);g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals();
 const cape=new T.Mesh(g,weave);cape.castShadow=cape.receiveShadow=true;cloak.add(cape);
 for(const side of [-1,1]){
  const clasp=group(chest,side*.143,.476,.183);
  clasp.rotation.z=side*.72;
  surface(clasp,edge,[[-.12,.003,.004],[-.04,.017,.013],[0,.023,.012],[.042,.003,.006]],8);
 }
 const size=enemy?1.27:1;root.scale.setScalar(size);
 let cycle=0,amount=0;
 function animate(dt,t,speed,attack=0,guard=false,air=false){
  const running=speed>4;
  amount+=(Number(speed>.03)-amount)*Math.min(1,dt*11);
  cycle=(cycle+dt*speed/(running?2.4:1.55)/size)%1;
  hips.position.y=.94+.059*(1-amount);
  chest.rotation.y=Math.sin(cycle*2*pi)*.085*amount-attack*.43;
  chest.rotation.x=-.036-.085*amount+.011*Math.sin(t*2.8);
  cloak.rotation.x=-.19*amount+.039*Math.sin(t*3);
  const attr=g.getAttribute('position');
  for(let i=0;i<attr.count;i++){
   const w=Math.floor(i/(n+1))/16;
   attr.setZ(i,pos[i*3+2]+w*w*(.025+.047*amount)*Math.sin(4*t+i%(n+1)*.31+w*3));
  }
  attr.needsUpdate=true;g.computeVertexNormals();
  legs.forEach(({thigh,shin,boot},i)=>{
   const q=solve((cycle+i*.5)%1,running);
   thigh.rotation.x=air?.63-i*.53:.12+(q.hip-.12)*amount;
   shin.rotation.x=air?-.8:-.24+(q.knee+.24)*amount;
   boot.rotation.x=air?.12:.12+(q.ankle-.12)*amount;
   const {arm,elbow}=arms[i];
   arm.rotation.x=q.z*amount*1.02+(i?attack*1.58:guard?1.04:0);
   elbow.rotation.x=.28+amount*.23+(i?attack*.57:guard?.56:0);
  });
 }
 return {root,legs,arms,hips,head,animate};
}
const api={rules,gait,solve,create};if(typeof module==='object')module.exports=api;else G.PlayerRig=api;
})(globalThis);
