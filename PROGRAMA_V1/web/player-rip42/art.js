'use strict';
const cn=window.console;
const repeat=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('');
const rng=(n)=>{let p=Math.sin(n*91.743+5.173)*43758.5453;return p-Math.floor(p)};
let artId=0;
function svg(inner,label,w=640,h=320){return '<svg class="graphic" viewBox="0 0 '+w+' '+h+'" preserveAspectRatio="xMidYMid meet" role="img" aria-label="'+(label||'Ilustração própria')+'">'+inner+'</svg>'}
function label(x,y,t,size=13,color='#b9d1e4'){return '<text x="'+x+'" y="'+y+'" font-size="'+size+'" fill="'+color+'" font-family="Arial,sans-serif">'+t+'</text>'}
function rect(x,y,w,h,fill,extra=''){return '<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+fill+'" '+extra+'/>'}
function dot(x,y,r,c,extra=''){return '<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'" '+extra+'/>'}
function path(d,fill='none',stroke='none',sw=2){return '<path d="'+d+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="'+sw+'"/>'}
function cloud(x,y,s,color='#d8eff4'){return '<g transform="translate('+x+' '+y+') scale('+s+')" opacity=".78">'+dot(10,9,9,color)+dot(22,2,13,color)+dot(36,8,9,color)+rect(5,8,40,8,color,'rx="4"')+'</g>'}
function portableSprite(x=0,y=0,s=2,tone='orange',pose=0){
 const colors={orange:['#321e25','#e98a35','#ffc96a','#fff1bd','#583a3a'],ice:['#19223c','#43abd2','#8cdef0','#e6fbff','#194268'],violet:['#271843','#7b44cc','#ba8ef3','#f9dbfb','#46265c'],moss:['#1a3125','#6a9e58','#b0d36d','#edf5b8','#3c6548']}[tone]||['#222','#57a1b1','#98d8de','#eef','#2e4857'];
 const rows=['..0.....0..','..00...00..','..0111110..','.011222110.','.013121310.','.011222110.','..0111110..','...04440...','..0444440..','.004444400.','...04440...','..00...00..'];
 let out='';
 for(let j=0;j<rows.length;j++)for(let k=0;k<rows[j].length;k++)if(rows[j][k]!=='.')out+=rect(k,j+(j>7?((k+pose)%3===0?.3:0):0),1.05,1.06,colors[Number(rows[j][k])]);
 return '<g transform="translate('+x+' '+y+') scale('+s+')">'+out+'</g>';
}
function game(kind=0){
 const k=++artId;const night=kind===0||kind===4;const grid=kind===2||kind===4;
 const sky=night?['#14233c','#355778']:kind===1?['#6dc0ed','#addbf4']:['#69b9e8','#d1eaf2'];
 const blocks=[[0,230,130,90],[130,250,140,70],[288,275,155,45],[460,226,180,94]], coins=[177,210,244,351,381,412];
 let a='<defs><linearGradient id="sky'+k+'" x2="0" y2="1"><stop stop-color="'+sky[0]+'"/><stop offset="1" stop-color="'+sky[1]+'"/></linearGradient><pattern id="gr'+k+'" width="20" height="20" patternUnits="userSpaceOnUse"><path d="M20 0H0V20" fill="none" stroke="#5893ad" stroke-opacity=".25" /></pattern></defs>'+rect(0,0,640,320,grid?'#101d2b':'url(#sky'+k+')');
 if(!grid){
  a+=night?dot(554,54,21,'#f2e4aa')+dot(561,46,17,sky[0]):'';
  a+=cloud(47,61,1.5)+cloud(215,44,1.9)+cloud(472,70,1.5);
  a+=path('M0 243 80 113 172 206 250 113 366 221 461 124 640 240V320H0Z',night?'#26395b':'#7fb6b4');
  if(!night)a+=path('M0 257 86 162 172 220 238 177 319 257 407 206 470 246 537 180 640 249V320H0Z','#83b98b');
 }
 if(grid)a+=rect(0,0,640,320,'url(#gr'+k+')');
 a+=blocks.map(([x,y,w,h],i)=>{
  const top=kind===1?'#c1edfa':kind===4?'#5f7795':'#5eaa47',soil=kind===1?'#6197bd':kind===4?'#2d3e50':'#825438';
  return rect(x,y,w,h,soil)+rect(x,y,w,8,top)+repeat(95,q=>{const px=x+rng(q*13+i)*w,py=y+10+rng(q*7+i)*Math.max(1,h-12);return rect(px,py,2+rng(q+i)*3,2,kind===4?'#637a92':kind===1?'#b7e3f0':q%2?'#a27745':'#634436')});
 }).join('');
 a+=repeat(9,i=>path('M'+(280+i*18)+' 270l8-17 8 17Z',kind===1?'#baf0ff':'#e5c3bd','#384253',1));
 a+=coins.map((x,i)=>dot(x,154+(i>2?19:0),8,'#ffd15e','stroke="#ab732b" stroke-width="2"')+path('M'+x+' '+(150+(i>2?19:0))+'v8','none','#d68f30',2)).join('');
 a+=rect(562,169,3,57,'#253a4e')+path('M565 169l29 9-29 11Z','#47d49a')+portableSprite(94,196,2.8,kind===1?'ice':'orange')+portableSprite(398,245,2.4,'violet',1);
 if(!grid&&kind!==1)for(const [x,y] of [[43,211],[606,206]])a+=rect(x-3,y-19,6,27,'#674833')+dot(x,y-26,18,'#568b5e')+dot(x-9,y-23,12,'#77aa61');
 return svg(a,'Cenário autoral com plataformas, marcadores e dois sprites','640','320');
}
function isoCube(x,y,s,palette){
 return '<g transform="translate('+x+' '+y+') scale('+s+')">'+path('M0 22 45 0l45 22-45 24Z',palette[0],palette[3],1)+path('M0 22 45 46v48L0 70Z',palette[1],palette[3],1)+path('M45 46 90 22v48L45 94Z',palette[2],palette[3],1)+'</g>';
}
const prism=(c)=>c==='gold'?['#ae8340','#7b561f','#956527','#e6bb60']:c==='stone'?['#9da29e','#606e70','#778686','#c2c9c0']:c==='grass'?['#8ec460','#725034','#9c7243','#71904a']:c==='violet'?['#8d75d7','#4f398f','#694cb4','#c2abff']:['#3daec2','#176078','#308b9e','#61e3f3'];
function floor(){
 let a='';for(let i=0;i<15;i++){a+=path('M'+(18+i*42)+' 298 L318 114','none','#38536a',.7);a+=path('M'+(18+i*42)+' 298 L520 112','none','#273f53',.5);}
 for(let j=0;j<13;j++)a+=path('M'+(25+j*21)+' '+(294-j*14)+'H'+(615-j*12),'none','#345069',.75);
 return a;
}
function blockScene(kind){
 let a=rect(0,0,640,320,'#111c27')+floor();
 if(kind==='contact'||kind==='shadow'){
  a+=isoCube(112,120,.85,prism('gold'))+isoCube(389,91,.74,prism('gold'))+isoCube(418,169,.96,prism('gold'))+isoCube(244,132,1.32,prism('cyan'));
  if(kind==='shadow')a+=rect(207,83,148,148,'none','stroke="#67b3fc" stroke-dasharray="5 4"')+rect(181,65,204,182,'none','stroke="#e5b96a" stroke-dasharray="5 4"')+rect(148,48,264,205,'none','stroke="#71cdab" stroke-dasharray="5 4"')+dot(431,54,15,'#ffce6a');
 }else if(kind==='world'){
  for(let j=0;j<5;j++)for(let i=0;i<5;i++)if((i+j)%6!==4)a+=isoCube(312+(i-j)*48,45+(i+j)*24,.98,prism((i*j)%6===1?'stone':'grass'));
  a+=dot(415,103,10,'#e9bf4f')+dot(473,132,9,'#e9bf4f')+dot(232,194,9,'#e9bf4f')+portableSprite(215,116,2.5,'moss')+isoCube(348,150,.85,['#235979a9','#223d69a9','#205684aa','#8adff7']);
 }else if(kind==='totem'){
  a+=isoCube(249,212,1.5,prism('stone'));for(let j=3;j>=0;j--){a+=isoCube(272,54+j*39,1.01,prism(j<2?'gold':'cyan'));a+=dot(306,84+j*39,8,'#142d3c')+dot(329,84+j*39,8,'#142d3c')+path('M303 '+(99+j*39)+'q15 10 29 0','none','#95b1be',2);}
  a+=path('M308 61q-21-14-5-27 4 8 13 9-1-13 11-21 11 30-10 42Z','#ffc164','#ed8444',2)+path('M238 160q95-88 193 0-72 53-193 0Z','none','#725fd5',2);
 }else{
  a+=isoCube(228,58,2.1,prism(kind==='mesh'?'cyan':'stone'));
  for(let i=0;i<5;i++)a+=path('M'+(234+i*35)+' 109L323 145L409 106M'+(234+i*35)+' 110l18 105M323 145l-82 71 82 43 85-43Z','none',kind==='mesh'?'#79e0eb':'#ced5d1',1);
 }
 const X=kind==='world'?384:320,Y=kind==='world'?168:171;
 a+=path('M'+X+' '+Y+'l0-72m-4 7 4-7 4 7','none','#5fdaa8',3)+path('M'+X+' '+Y+'l74 28m-9-7 9 7-10 0','none','#f47792',3)+path('M'+X+' '+Y+'l-69 32m11-1-11 1 6-8','none','#638bff',3);
 return svg(a,'Cena 3D ilustrativa de geometria própria; sem simulação de motor');
}
function sphere(kind='stone'){
 const k=++artId;
 const colors=kind==='glass'?['#9ddbea','#1c3845','#58609b']:['#898878','#625b4a','#363a31'];
 let a='<defs><radialGradient id="sp'+k+'" cx=".32" cy=".25" r=".72"><stop stop-color="'+colors[0]+'"/><stop offset=".48" stop-color="'+colors[1]+'"/><stop offset="1" stop-color="'+colors[2]+'"/></radialGradient><clipPath id="cl'+k+'"><circle cx="320" cy="148" r="111"/></clipPath><pattern id="brick'+k+'" width="42" height="25" patternUnits="userSpaceOnUse"><path d="M0 0H42V25H0Z M21 0V25" fill="none" stroke="#364038" stroke-width="3"/></pattern></defs>'+rect(0,0,640,320,'#12202d')+'<ellipse cx="320" cy="275" rx="140" ry="25" fill="#0b171e" stroke="#46758a" stroke-width="1"/>'+dot(320,148,111,'url(#sp'+k+')','stroke="#758d98" stroke-width="2"');
 if(kind==='glass')a+=path('M260 102Q275 55 350 54Q294 65 279 119Z','#b6e8e8','#98dfda',2)+path('M350 244Q408 215 414 157Q428 226 350 244Z','#805fc1','#a882f2',1)+path('M223 146Q227 110 251 96L233 175Z','#8cdcd7');
 else a+='<g clip-path="url(#cl'+k+')">'+rect(208,37,224,222,'url(#brick'+k+')')+repeat(230,i=>dot(208+rng(i*2)*224,38+rng(i*3+1)*225,1+rng(i*5)*4,['#a6a98d','#5b6653','#756a4f','#948c65'][i%4],'opacity=".24"'))+'</g>';
 return svg(a,'Esfera de aparência material, ilustração e não render PBR');
}
function curve(kind='jump'){
 let a=rect(0,0,640,320,'#152330');
 for(let i=0;i<14;i++)a+=path('M'+(42+i*41)+' 22V285','none','#334b5f',1);
 for(let i=0;i<9;i++)a+=path('M42 '+(22+i*32)+'H598','none','#334b5f',1);
 if(kind==='jump'||kind==='path'){
  if(kind==='jump')a+=path('M80 249Q294-121 554 247','none','#32d3e9',4)+repeat(11,i=>{const t=i/10;return dot(80+474*t,246-185*4*t*(1-t),5,i%2?'#f0c46a':'#9be1ed')});
  else a+=path('M56 253C145 102 175 281 249 159S345 62 393 105 475 271 592 86','none','#3de4ef',4)+path('M53 250C199 200 292 210 362 131S544 157 588 86','none','#9876f6',3)+repeat(7,i=>dot(57+i*86,90+rng(i*3)*165,5,'#76e9ff'));
 }else{
  const cols=['#43cfe9','#9a6bf6','#70d8a9'];
  a+=repeat(3,j=>path('M44 276'+repeat(32,i=>'L'+(45+i*17)+' '+(270-(1-Math.exp(-i/(5+j*4)))*(154+j*13)+Math.sin(i*.57+j*2)*16)),'none',cols[j],3));
 }
 return svg(a,'Curva esquemática · valores não medidos');
}
function graph(kind='nodes'){
 const cols=['#223943','#21374e','#382c50','#243d3d'];
 const n=kind==='linear'?[[50,150,'Entrada'],[185,150,'Filtro'],[320,150,'Revisão'],[455,150,'Saída']]:[[42,156,'Entrada'],[177,83,'Ramo A'],[177,219,'Ramo B'],[323,112,'Verificar'],[323,227,'Revisão'],[484,153,'Resultado']];
 let a=rect(0,0,640,320,'#111d29');
 n.slice(1).forEach(([x,y],i)=>{const [u,v]=n[i===4?3:Math.floor(i/2)];a+=path('M'+(u+100)+' '+(v+19)+' C'+(u+132)+' '+(v+19)+' '+(x-24)+' '+(y+19)+' '+x+' '+(y+19),'none',i%2?'#8b74e9':'#51c9e4',3)});
 for(let i=0;i<n.length;i++){let [x,y,name]=n[i];a+=rect(x,y,100,39,cols[i%4],'rx="9" stroke="'+(i%2?'#9077dc':'#64bed1')+'"')+label(x+11,y+24,name,14);}
 return svg(a,'Grafo diagramático, nenhum modelo ou pipeline executado');
}
function cavern(kind='light'){
 const k=++artId;
 let a='<defs><radialGradient id="lg'+k+'" cx=".73" cy=".18" r=".8"><stop stop-color="#d6faf2"/><stop offset=".40" stop-color="#5c9e93"/><stop offset="1" stop-color="#16262a"/></radialGradient></defs>'+rect(0,0,640,320,'url(#lg'+k+')');
 a+=path('M0 0H640L552 46 527 86 476 78 503 36 441 40 388 90 332 110 310 150 256 158 222 212 159 226 99 273 0 293Z','#263836')+path('M0 0H191L169 34 130 58 112 108 73 149 95 185 53 235 0 253Z','#142328')+path('M640 0V320H524L498 247 562 211 546 165 591 104 568 64Z','#162727')+path('M0 276 122 249 193 268 267 218 403 237 640 282V320H0Z','#375353');
 a+=repeat(17,i=>{const x=15+rng(i*2)*615,y=181+rng(i*3)*126;return path('M'+x+' '+y+'l20-12 26 13-29 9Z',['#364742','#4c5b47','#1c2f2e','#5d7253'][i%4]);});
 a+=path('M421 61 360 215 401 228 482 53Z','#d5fff144')+path('M467 64 431 239 470 262 507 58Z','#d6fff22a');
 a+=rect(147,96,22,139,'#596c58')+rect(251,85,24,154,'#526350')+path('M119 99 283 81 289 102 128 122Z','#6e7d61');
 if(kind==='cinema')a+=path('M112 280L405 101M112 280L525 69M112 280L454 179','none','#6be5f4',1.5)+dot(111,280,10,'#2abed2')+dot(525,69,5,'#95ecf9');
 return svg(a,'Caverna cenográfica vetorial autoral; luz e matéria ilustrativas');
}
function waves(mode=0){let a=rect(0,0,640,90,'#101e2d');for(let j=0;j<12;j++)a+=path('M'+j*57+' 0V90','none','#2b4560',1);
 a+=repeat(280,i=>{let x=i*2.3,k=2+31*Math.abs(Math.sin(i*.056+mode)*Math.sin(i*2.84)*Math.cos(i*.119));return path('M'+x+' '+(45-k)+'v'+k*2,'none',mode%2?'#9673ff':'#58cbe3',1.2);});return svg(a,'Onda gráfica sintética sem áudio',640,90)}
function rig(){let a=rect(0,0,640,320,'#121e29'), pts=[[320,51],[320,87],[320,114],[320,180],[277,102],[362,102],[258,145],[380,145],[246,185],[394,185],[296,179],[345,179],[295,227],[347,227],[285,279],[355,279]];
 for(const [u,v] of [[0,1],[1,2],[2,3],[1,4],[1,5],[4,6],[5,7],[6,8],[7,9],[3,10],[3,11],[10,12],[11,13],[12,14],[13,15]])a+=path('M'+pts[u].join(' ')+'L'+pts[v].join(' '),'none','#427791',19)+path('M'+pts[u].join(' ')+'L'+pts[v].join(' '),'none','#80e3fb',3);
 a+=pts.map(([x,y],i)=>dot(x,y,i===0?16:6,'#54bfd8','stroke="#b4f0f7" stroke-width="1"')).join('');
 return svg(a,'Rig humanoide sintético em pose esquemática')}
function mapArt(){const a=rect(0,0,640,320,'#142131')+path('M34 73 105 40 184 58 203 90 165 110 164 160 111 164 103 122 57 117ZM173 181 222 163 246 205 226 279 193 297 175 252ZM275 76 317 55 353 83 359 104 411 79 518 54 593 81 611 121 577 153 520 173 478 143 450 185 371 151 351 128 335 208 294 213 275 154 307 121 284 114ZM538 237 587 224 606 268 551 288Z','#2c4960')+path('M109 105Q214 8 334 96Q455 19 538 105M334 96Q317 134 332 211M334 96Q502 107 562 254','none','#54d4ef',2)+[[109,105],[334,96],[538,105],[332,211],[562,254]].map(([x,y])=>dot(x,y,7,'#a99aff')).join('');return svg(a,'Rede de salas ilustrativa, nenhum dado geográfico ao vivo')}
function tracking(){return game(4).replace('</svg>',rect(118,56,375,190,'none','stroke="#5be6f1" stroke-width="2"')+path('M120 58L397 110 491 246 193 215 122 246 383 50M193 215 398 110','none','#52c7de',2)+[[120,58],[397,110],[491,246],[193,215],[122,246],[383,50]].map(([x,y])=>dot(x,y,5,'#80f3ff')).join('')+'</svg>')}
function shadowBoard(){
 let a=rect(0,0,700,340,'#304052');
 for(let j=0;j<10;j++)for(let i=0;i<16;i++){
  const q=(x,y)=>[350+(x-8)*(t(y)),45+y*27];const t=y=>12+y*4.8;
  const p=[q(i,j),q(i+1,j),q(i+1,j+1),q(i,j+1)];
  a+=path('M'+p.map(z=>z.join(' ')).join('L')+'Z',(i+j)%2?'#85909a':'#bcc4c9');
 }
 for(const [idx,x,y,f] of [[0,223,180,1.05],[1,310,132,.85],[2,383,95,.62],[3,464,89,.42]])
  a+='<g data-object="cascata-'+idx+'">'+isoCube(x,y,f,['#dbe1e8a8','#a4b3c1ce','#7a8999cf','#e9f5ff'])+'</g>';
 return svg(a,'Tabuleiro e volumes próprios para enquadrar cascatas ilustrativas',700,340);
}
function compareScene(k){
 let a=rect(0,0,230,320,k===2?'#101d49':'#4e8bcc');
 for(let n=0;n<7;n++){
 const y=165+n*24;a+=rect(0,y,230,24,k===2?(n%2?'#242e7e':'#18245a'):(n%2?'#317d65':'#224f55'));
 a+=repeat(8,x=>rect(x*30,y+(x%3)*3,24,13,k===2?'#333e93':(x%2?'#298e6e':'#1f604f')));
 }
 a+='<g data-object="sprite-central">'+portableSprite(89+(k===1?7:0),118,3.8,k===2?'violet':'orange')+'</g>';
 if(k===2)a+=repeat(8,n=>rect(18+n*23,180+(n%3)*15,15,9,n%2?'#714bba':'#27a4c1'));
 return svg(a,'Cena original sintética em três representações, sem métrica',230,320);
}
function refArt(id,label){return id==='cat'?game(0):id==='penguin'?game(1):id==='island'?blockScene('world'):compareScene(id==='compare-a'?0:id==='compare-b'?1:2)}
function panorama(k=0){
 let a=rect(0,0,990,238,'#8ac7e3');
 for(let x=0;x<990;x+=24)a+=path('M'+x+' 0v238','none','#6dacce6b',.8);
 for(let y=0;y<238;y+=24)a+=path('M0 '+y+'h990','none','#6dacce6b',.8);
 a+=path('M0 200L135 108l90 69 84-63 122 72 123-91 85 78 124-76 114 82 114-74v136H0Z','#74aac1');
 [240,640,823].forEach((x,i)=>{const y=21+i%2*38;a+=path('M'+x+' '+(y+18)+'q10-16 22-13q14-18 27-3q18-2 27 16Z','#e0f2f8')});
 for(const [x,y,w] of [[0,156,207],[204,193,231],[509,195,203],[709,154,281]]){
   a+=rect(x,y,w,238-y,'#815c42')+rect(x,y,w,8,'#498753');
   for(let j=0;j<5;j++)for(let i=0;i<w/13;i++)if(y+10+j*11<235)a+=rect(x+2+i*13,y+10+j*11,4+rng(i+j)*5,4,'#ad805d');
 }
 for(const x of [400,416,432,448,464,480,496,663,679,695,711])a+=path('M'+x+' 193l8-19 8 19Z','#70858c','#284754',1);
 for(const x of [365,401,437,565,601,638])a+=rect(x,112,35,28,'#ae754d')+rect(x+2,114,30,4,'#d59763')+dot(x+16,96,8,'#e7b853','#a3823b');
 for(const [x,y] of [[60,150],[884,148],[940,148]])a+=rect(x,y-52,8,56,'#795138')+dot(x+4,y-59,23,'#579354','#376b43');
 a+=rect(783,110,3,44,'#4a778c')+path('M786 111l27 8-27 8Z','#ef6968');
 a+='<g data-object="sprite-panorama">'+portableSprite(309,152,2.35,k?'ice':'orange')+'</g>';
 return svg(a,'Cenário de plataforma autoral para enquadramento',990,238);
}
function previewFrame(k=0){return '<div class="fixture-frame"><div class="frame-world">'+game(k)+'</div></div>'}
function litCascades(){
 let a=rect(0,0,700,340,'#303b49');
 const q=(i,j)=>[350+(i-j)*24,136+(i+j)*11];
 for(let j=0;j<10;j++)for(let i=0;i<10;i++){
  const p=[q(i,j),q(i+1,j),q(i+1,j+1),q(i,j+1)];
  a+=path('M'+p.map(z=>z.join(' ')).join('L')+'Z',(i+j)%2?'#777f86':'#a8adb0');
 }
 for(const [n,x,y,s,p] of [[0,215,46,2.9,['#83bda34a','#6bb8a74e','#92a9bb55','#93d4bb']], [1,265,64,2.25,['#ad94e453','#8e77c448','#c68caf44','#a992d2']], [2,303,98,1.55,['#f3d8bfad','#b98b8dd4','#c9927277','#efcaa5']],[3,329,128,1,['#d8d8df','#a6afc7','#e2dbc9','#eee5cf']]])
 a+='<g data-object="camada-'+n+'">'+isoCube(x,y,s,p)+'</g>';
 a+=path('M590 37L423 85 498 226Z','#fcce7444','#ddbb7c',1)+dot(590,37,9,'#fff1bd');
 for(let i=0;i<8;i++){const t=i*Math.PI/4;a+=path('M'+(590+13*Math.cos(t))+' '+(37+13*Math.sin(t))+'L'+(590+20*Math.cos(t))+' '+(37+20*Math.sin(t)),'none','#ffd78f',2)}
 return svg(a,'Volumetria cenográfica autoral, sem simulação de sombras',700,340);
}
function regionalMaterial(){
 let a=rect(0,0,640,340,'#111d27');
 for(let j=0;j<5;j++)for(let i=0;i<6;i++){
  const x=300+(i-j)*42,y=87+(i+j)*19-((i*5+j)%13===0?34:0),p=(i-j===2?prism('cyan'):prism('grass'));
  a+=isoCube(x,y,.89,p);
  if((i*3+j*2)%7===0)a+=rect(x+32,y-6,4,22,'#684c36')+dot(x+34,y-10,11,'#66a643','#95bc5b');
 }
 a+=path('M273 263 375 212 437 245 340 298Z','#2e91ab4f','#55deee',2)+path('M245 243 349 191 455 247 339 307Z','none','#42b7d08c',2)+path('M366 192q12-71 129-125 16 46-92 111','none','#58d5e3',3);
 return svg(a,'Ilha de material e marcação regional autorais, sem medição de VRAM',640,340);
}
function forestCinema(){
 const k=++artId;
 let a='<defs><radialGradient id="sun'+k+'" cx="42%" cy="16%" r="78%"><stop stop-color="#f1edcb"/><stop offset=".42" stop-color="#a7a285"/><stop offset="1" stop-color="#263529"/></radialGradient></defs>'+rect(0,0,640,320,'url(#sun'+k+')');
 for(let l=0;l<3;l++)for(let i=0;i<18;i++){
  const z=l*100+i,x=Math.floor(rng(z)*654)-8,h=100+Math.floor(rng(z+4)*130),y=180+l*32,w=3+l*4+rng(z+3)*10;
  a+=path('M'+(x-w)+' '+y+'L'+(x+w)+' '+y+'L'+(x+w*.35)+' '+(y-h)+'L'+(x-2)+' '+(y-h)+'Z',['#829184','#576950','#3c4f3a'][l]);
  for(let j=0;j<5;j++)a+=dot(x+(rng(z+j+3)-.5)*52,y-h+j*10,9+rng(z+j)*24,['#8a9c83aa','#687e5edb','#4e653fcc'][l]);
 }
 a+=path('M0 230Q95 180 235 222Q411 150 640 197V320H0Z','#4c5b3c')+path('M0 286Q105 259 188 276Q285 261 306 240Q343 218 375 215Q349 235 356 243Q331 270 421 285L640 320H0Z','#637967')+path('M0 296Q139 271 188 282Q285 272 332 255Q319 282 481 312Z','#93a092');
 for(let i=0;i<86;i++){const x=rng(i+222)*632,y=185+rng(i+44)*136,sz=1+10*rng(i+8);a+=path('M'+x+' '+y+'l'+sz+' -5 '+(sz*1.3)+' 4 -'+(sz*1.4)+' 5Z',['#6d7850','#273f34','#8b8a5f','#a4ab79'][i%4]);}
 a+=rect(157,100,23,121,'#817e61')+rect(250,109,23,107,'#706e53')+path('M146 99 246 78 283 105 147 123Z','#77775b')+path('M306 0 207 226 241 235 367 0Z','#eee6ad33');
 a+='<g data-object="gizmo-cinema">'+path('M112 280L415 100M112 280L550 60M112 280L471 178','none','#6be5f4',1.3)+dot(111,280,10,'#2abed2')+dot(550,60,5,'#95ecf9')+'</g>';
 return svg(a,'Floresta e ruínas vetoriais autorais; gizmo ilustrativo, sem path tracing');
}
