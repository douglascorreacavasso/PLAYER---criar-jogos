function studio(){
 const seq=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
 const path=(d,c='none',s='none',w=1)=>'<path d="'+d+'" fill="'+c+'" stroke="'+s+'" stroke-width="'+w+'" stroke-linecap="round"/>';
 const oval=(x,y,r,h,c)=>'<ellipse cx="'+x+'" cy="'+y+'" rx="'+r+'" ry="'+h+'" fill="'+c+'"/>';
 const grad=(n,a,b,x=1,y=0)=>'<linearGradient id="'+n+'" x2="'+x+'" y2="'+y+'"><stop stop-color="'+a+'"/><stop offset="1" stop-color="'+b+'"/></linearGradient>';
 const ink='#241925',hair='#211928',gold='#ffcf84',shade='#873c35';
 function person(i){
  const skin='url(#skin'+i+')';
  const curls=seq(33,j=>{
   const t=j*.149-1,x=106-100*Math.cos(t),y=139-105*Math.sin(t),r=17+10*Math.cos(j*4)**2;
   return oval(x,y,r,r,hair)+path('M'+(x-10)+' '+(y-6)+'q14 -21 29 1','none','#543041',2);
  });
  return '<g transform="'+(i?'translate(845 -13) scale(-1 1)':'translate(95 0)')+'"><g id="body'+i+'">'+
  (!i?oval(81,175,102,143,hair)+curls:'')+
  path('M-90 380 Q-64 286 60 256 L122 250 Q230 261 258 380Z',i?'url(#coat)':'url(#dress)')+
  path('M58 173L139 202 150 276 118 336 43 264Z',skin)+
  path('M55 176L148 214 144 261 112 286 54 239Z','#793533')+
  (i?path('M49 228L5 263 75 347 98 308 124 357 169 254 144 240 132 310Z','#234454','#51757b',2):
  path('M30 257 Q75 310 138 316 L119 357Z','#802f32')+path('M51 258 Q95 347 144 285','none',gold,2)+oval(116,315,6,8,gold))+
  '<g id="head'+i+'">'+
  path(i?'M33 153Q-9 21 116 22Q212 26 191 133L187 176 173 231 147 248 111 240 49 200Z':'M35 141Q38 36 127 48Q212 58 191 139L186 186 Q165 245 139 241Q97 234 52 189Z',skin,'#4e2830',2)+
  path('M43 94Q85 60 173 71L106 89 79 135 83 174 69 181 119 233 49 196Z','#88373870')+
  oval(53,159,18,26,skin)+path('M43 158Q41 133 59 153L51 164 58 171','none',shade,4)+
  (i?path('M43 139L21 120 27 78 12 89 25 52 48 31 46 13 88 21Q155 -10 194 38L212 35Q210 84 173 87L169 69 139 83 154 65Q116 93 90 84L71 122 67 156 56 135Z',hair)+
  seq(9,j=>path('M'+(32+j*7)+' '+(70+j*2)+'q35 -56 97 -46','none','#51313b',2)):
  path('M48 143Q15 82 74 51L192 57 195 99Q162 96 138 66Q113 114 73 116L64 155 56 142Z',hair)+
  '<ellipse cx="51" cy="192" rx="13" ry="20" fill="none" stroke="'+gold+'" stroke-width="4"/>'+
  seq(5,j=>path('M'+(61-j*9)+' 101q24 47 9 68t-4 72','none',j?'#482536':hair,3)))+
  '<g id="chin'+i+'">'+(i?path('M67 156L83 179 125 202 153 189 182 197 175 229 151 251 111 244 61 198Z','#38212ac9')+
  seq(97,j=>path('M'+(84+j*37%85)+' '+(213+j*23%21+Math.min(0,(j*37%85-54)*.51))+'l-1 2','none','#25182a87',1)):oval(147,226,14,4,'#ef9873'))+'</g>'+
  oval(109,164,26,12,'#b337373b')+
  seq(2,j=>'<g transform="translate('+(j?173:111)+' 137) scale('+(j?.68:1)+' 1)">'+
  '<g class="lid">'+path('M-21 1Q0 -17 20 0Q3 15 -21 1','#ffdfc2')+'<g class="eye">'+oval(0,0,8,8,ink)+oval(0,0,6,6,i?'#805339':'#784631')+oval(0,0,4,5,'#170f1a')+oval(2,-3,2,2,'white')+'</g>'+
  path('M-24 -2Q-2 -16 20 0L15 -6Q-4 -16 -24 -2',ink,ink,i?2:3)+'</g>'+
  path('M-14 11Q2 17 14 9','none','#a45445',1.4)+'<path class="brow" fill="'+hair+'"/></g>')+
  path('M149 127L166 169 150 177 133 171 145 166Z','#a34b41')+
  path('M149 132L162 167 149 168Z','#ffc189')+path('M136 172q5 -5 9 0','none',shade,3)+
  (i?path('M119 197Q128 178 148 184 175 180 178 202L151 191Z','#502a2a'):'')+
  '<g transform="translate(148 199)"><path class="lip" fill="'+(i?'#914438':'#b1333c')+'"/><path class="mouth" fill="#461922" stroke="#611e26" stroke-width="1.6"/></g>'+
  '</g></g></g>';
 }
 const mic='<path d="M0 112L0 67" stroke="#15212e" stroke-width="13"/><rect x="-23" y="-13" width="46" height="85" rx="22" fill="url(#steel)" stroke="#1c1d29" stroke-width="4"/>'+seq(9,j=>path('M-16 '+(j*6)+'h31','none',ink,4))+oval(0,60,4,4,'#ff8951');
 document.querySelector('#stage').innerHTML='<svg viewBox="0 0 940 340" width="100%" height="100%" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs>'+
 grad('sky','#917482','#ffca83',0,1)+grad('river','#cc8069','#284155',0,1)+grad('skin0','#853938','#ffb477')+grad('skin1','#743538','#f8ad79')+grad('dress','#782739','#f17847')+grad('coat','#0f2636','#34717a')+grad('steel','#d79864','#405567')+'</defs>'+
 '<rect width="940" height="340" fill="url(#sky)"/>'+oval(468,134,45,45,'#ffe1a1')+
 path('M0 104 Q219 24 422 161 Q650 42 940 98V205H0Z','#9a5661')+
 seq(45,j=>'<rect x="'+j*22+'" y="'+(132+j*71%42)+'" width="23" height="64" fill="#49374a"/>'+oval(j*22+5,176,3,2,gold))+
 '<rect y="182" width="940" height="158" fill="url(#river)"/>'+
 seq(80,j=>path('M'+(467+Math.sin(j*9)*j*1.5)+' '+(184+j*1.5)+'h'+(5+j%17),'none','#ffda9088',2))+
 path('M0 0H940V38H0ZM0 283H940V340H0ZM0 0H170V320H0ZM770 0H940V320H770Z','#172130')+
 path('M349 0V297M591 0V297','none','#302636',11)+
 seq(31,j=>path('M'+(332+j*9)+' 311v'+(-5-j*11%16),'none',j%7?gold:'#fc704a',4))+
 person(0)+person(1)+'<g transform="translate(359 246) rotate(15)">'+mic+'</g><g transform="translate(581 246) rotate(-15)">'+mic+'</g></svg>';
}
function pose(i,p){
 const head=document.querySelector('#head'+i);
 const attr=(el,key,v)=>el.setAttribute(key,v);
 const move=(el,v)=>attr(el,'transform',v);
 move(document.querySelector('#body'+i),'translate('+p.lean+' '+p.y+')');
 move(head,'rotate('+p.tilt+' 93 221)');
 move(head.querySelector('#chin'+i),'translate(0 '+p.chin+')');
 head.querySelectorAll('.eye').forEach((el,j)=>{
  move(el,'translate('+(p.gaze+p.look)+' '+p.drop*.55+')');
  move(el.parentNode,'scale(1 '+Math.max(.06,(1-p.lid)*(1-p.squint)+.06*p.brow)+')');
  const y=-17-p.brow,h=-26-p.arch;
  attr(el.parentNode.parentNode.querySelector('.brow'),'d','M-24 -16 Q-10 '+h+' 19 '+y+'l0 -7 Q-11 '+(h-9)+' -24 -16');
  move(el.parentNode.parentNode.querySelector('.brow'),j?'scale(-1 1)':'');
 });
 const w=22-p.round,s=-p.smile;
 const m='M-'+w+' '+s+'Q0 '+(-p.jaw*.55)+' '+w+' '+s;
 attr(head.querySelector('.mouth'),'d',m+'Q0 '+(1+p.jaw*1.6)+' -'+w+' '+s);
 attr(head.querySelector('.lip'),'d','M-'+w+' '+s+'Q-6 -9 0 -5Q7 -9 '+w+' '+s+'Q0 '+(16+p.jaw*1.4)+' -'+w+' '+s);
}
