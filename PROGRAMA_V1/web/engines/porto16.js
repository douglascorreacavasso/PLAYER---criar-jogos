function Porto16(canvas){
 const B=Doca16,base=document.createElement('canvas');
 const W=744,H=624,d=matchMedia('(max-width:600px)').matches?1:2;
 for(const a of [canvas,base]){a.width=W*d;a.height=H*d;a.getContext('2d').scale(d,d)}
 let c,seed=123,rand=()=>((seed=seed*16807%2147483647)/2147483647);
 const xy=i=>[72+i%6*120,72+Math.floor(i/6)*120];
 const ink='#122836',light='#ffe5a6',brass=['#fff2bd','#d7994b','#915029'],copper=['#ffe2ac','#ee8950','#943826'],steel=['#d6e3de','#7394a0','#375363'];
 function paint(col,y,h){
  if(typeof col==='string')return col;
  const g=c.createLinearGradient(0,y,0,y+h);
  col.forEach((a,i)=>g.addColorStop(i/(col.length-1),a));return g;
 }
 function box(x,y,w,h,r,col,line=0){
  c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=paint(col,y,h);c.fill();
  if(line){c.strokeStyle=ink;c.lineWidth=line;c.stroke()}
 }
 function dot(x,y,r,col,line=0){
  c.beginPath();c.arc(x,y,r,0,7);c.fillStyle=paint(col,y-r,r*2);c.fill();
  if(line){c.strokeStyle=ink;c.lineWidth=line;c.stroke()}
 }
 function path(points,color,w=0){
  c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));
  if(w){c.strokeStyle=color;c.lineWidth=w;c.stroke()}else{c.fillStyle=color;c.fill()}
 }
 function gear(r,angle){
  c.save();c.rotate(angle);
  for(let i=0;i<10;i++){c.rotate(Math.PI/5);box(-r*.16,-r,r*.32,r*.4,2,'#e4aa5e')}
  dot(0,0,r*.8,brass);dot(0,0,r*.58,ink);
  for(let i=0;i<3;i++){c.rotate(Math.PI/3);box(-r*.09,-r*.66,r*.18,r*1.32,2,'#ecbb70')}
  dot(0,0,r*.31,brass,2);dot(0,0,r*.13,ink);c.restore();
 }
 function staticScene(s){
  c=base.getContext('2d');seed=185;
  box(0,0,W,H,0,['#256477','#1b4854','#102834']);
  for(let j=0;j<3200;j++){
   const x=rand()*W,y=rand()*H;
   path([[x,y],[x+5,y-2],[x+13+rand()*14,y]],rand()<.5?'#a2ffff36':'#03223750',1+rand()*2);
  }
  for(let i=0;i<30;i++){
   c.save();c.translate(...xy(i));
   if(s.rocks.includes(i)){
    dot(4,10,43,'#09283383');dot(0,5,39,ink);dot(0,-2,38,steel,3);
    dot(0,-3,29,'#283e48');dot(0,-6,20,ink);dot(0,-13,22,['#80979b','#2a3a45'],3);
    for(let j=0;j<2;j++){c.rotate(.27);box(-29,-3+j*8,58,6,3,brass,1)}
   }else{
    box(-58,-48,116,110,12,'#071d29');box(-58,-57,116,111,11,['#91acb5','#355465'],2);
    box(-55,-53,110,103,9,['#476878','#2c4958']);box(-46,-44,92,86,8,'#20374577');
    for(let j=0;j<700;j++)box(rand()*106-53,rand()*98-49,rand()*4,1,0,rand()<.5?'#efffee14':'#02162725');
    for(let x of [-48,48])for(let y of [-45,43])dot(x,y,3.2,steel,1);
    for(let j=0;j<4;j++){c.rotate(Math.PI/2);box(-12,40,24,5,2,'#102b39')}
   }
   c.restore();
  }
 }
 function machine(k,n,t,active,wait){
  box(-45,-31,90,79,13,'#091e2eaa');
  box(-44,-39,88,79,11,active?brass:steel,4);box(-37,-32,74,64,8,ink);
  if(k===0){
   for(let j=0;j<3;j++){let x=-30+j*22;box(x,-19,17,46,4,copper,2);box(x+4,-16,3,38,1,'#ffe3b6')}
   box(-34,7,68,9,2,brass,2);
  }else if(k===n-1){
   path([[-22,27],[-12,-17],[12,-17],[22,27]],'#fff0cb');box(-17,-7,34,11,1,'#dc6147');
   box(-20,-30,40,17,3,light,3);path([[-25,-30],[0,-46],[25,-30]],'#ef7853');
   box(-6,11,12,16,3,ink);
   if(t){c.save();c.translate(0,-22);c.rotate(Math.sin(t)*.5);path([[0,0],[-67,-16],[-67,16]],'#ffedac55');c.restore()}
  }else if(k===1){
   for(let x of [-29,17])box(x,-24,12,50,2,steel,2);
   box(-32,19,64,11,2,copper,2);box(-11,-32,22,35,3,steel,2);
   box(-25,wait?6+5*Math.sin(t*14):-7,50,12,2,brass,2);box(-33,-33,66,15,3,copper,2);
  }else gear(33,t*1.9);
  dot(-33,-33,19,'#132632',2);dot(-33,-33,17,active?'#a5efd7':light);
  c.textAlign='center';c.font='bold 25px Georgia';c.fillStyle=ink;c.fillText(k+1,-33,-25);
 }
 function draw(s,r,t,f){
  c=canvas.getContext('2d');c.drawImage(base,0,0,W,H);
  const route=s.path.map(xy);c.lineJoin=c.lineCap='round';
  for(const [w,col] of [[68,ink],[60,'#d39857'],[50,'#25404c'],[40,'#102736']])path(route,col,w);
  for(let i=1;i<route.length;i++){
   const [x,y]=route[i-1],[a,b]=route[i];c.save();c.translate(x,y);c.rotate(Math.atan2(b-y,a-x));
   for(let j=0;j<5;j++)box(j*24+f*24,-19,6,38,2,steel);
   path([[51,-12],[66,0],[51,12]],light,7);c.restore();
  }
  for(let i=0;i<30;i++){
   c.save();c.translate(...xy(i));const k=B.station(s,i);
   if(!r&&!B.check(s,i)){
    box(-54,-52,108,101,10,'#9ff4d1');box(-50,-48,100,93,8,'#295c5c');
    const [x,y]=xy(s.path.at(-1)),[a,b]=xy(i);
    c.save();c.rotate(Math.atan2(b-y,a-x));path([[-26,-6],[3,-6],[3,-20],[27,0],[3,20],[3,6],[-26,6]],'#c3ffe2');c.restore();
   }
   if(k>=0)machine(k,s.stops.length,t,s.path.includes(i),r?.items.find(p=>s.path[p.pos]===i)?.wait);
   if(i===r?.jam&&r.status==='running'){
    c.beginPath();c.roundRect(-54,-54,108,108,12);c.lineWidth=5;c.strokeStyle='#ffb075';c.stroke();
    dot(37,-34,17,ink,2);c.fillStyle=light;c.font='bold 29px Georgia';c.textAlign='center';c.fillText('!',37,-24);
   }
   if(i===s.boost){dot(33,31,17,light,2);path([[39,16],[21,33],[32,33],[28,46],[45,27],[34,27]],'#874328')}
   c.restore();
  }
  const pieces=r?.items||[];
  const incoming=r?.arrival&&f<1?[{from:route.length-2,pos:route.length-1}]:[];
  for(const p of pieces.concat(incoming)){
   const [x,y]=route[p.from],[a,b]=route[p.pos];c.save();c.translate(x+(a-x)*f,y+(b-y)*f);
   if(p.pos>s.path.indexOf(s.stops.at(-2))&&s.stops.length===4){dot(0,0,24,ink);gear(22,t)}
   else if(p.pos>s.path.indexOf(s.stops[1]))box(-23,-15,46,30,4,copper,4);
   else{dot(0,0,17,copper,4);dot(-3,-3,8,brass)}
   c.restore();
  }
 }
 return {draw,staticScene};
}
