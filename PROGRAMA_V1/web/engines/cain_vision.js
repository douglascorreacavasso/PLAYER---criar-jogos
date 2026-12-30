'use strict';
(function(G){
function analyse(img){
 const c=document.createElement('canvas'),w=c.width=192,h=c.height=144;
 const ctx=c.getContext('2d',{willReadFrequently:true});
 ctx.drawImage(img,0,0,w,h);
 const data=ctx.getImageData(0,0,w,h).data,L=[],colors=[],rows=[];
 let seed=17,edge=0,warm=0,wx=0,wy=0;
 for(let y=0;y<h;y++){
  let row=0;
  for(let x=0;x<w;x++){
   const k=y*w+x,[r,g,b]=data.subarray(4*k,4*k+3),l=(r*3+g*6+b)/10;
   L.push(l);colors.push([r,g,b]);seed=(Math.imul(seed,31)+Math.round(l))>>>0;
   if(x&&y){edge+=Math.abs(l-L[k-1]);row+=Math.abs(l-L[k-w])}
   const v=Math.max(0,r-b-38)*l;
   wx+=x*v;wy+=y*v;warm+=v;
  }
  rows.push(row);
 }
 // Estimate the dominant vertical opening from dark runs in the upper middle band.
 const sorted=L.slice().sort((a,b)=>a-b),quant=p=>sorted[Math.floor(p*L.length)];
 let best=0,center=.5,span=.3;
 for(let x=14;x<w-14;x++){
  let score=0;
  for(let y=18;y<92;y++)for(let dx=-12;dx<=12;dx++)score+=Math.max(0,quant(.5)-L[y*w+x+dx])*(13-Math.abs(dx));
  if(score>best){best=score;center=x/w}
 }
 let a=0;
 for(let x=0;x<w;x++)if(Math.abs(x/w-center)<.25&&L[41*w+x]<quant(.55))a++;
 span=Math.max(.18,Math.min(.45,a/w));
 const rgb=p=>{
  const sample=colors.filter((v,i)=>Math.abs(L[i]-quant(p))<6);
  return [0,1,2].map(j=>Math.round(sample.reduce((s,v)=>s+v[j],0)/sample.length));
 };
 // Silhueta por faixa vertical. Cada coluna conserva o primeiro contraste forte depois do céu.
 const skyline=[],green=colors.filter(([r,g,b])=>g>r*1.12&&g>b*1.06).length/L.length;
 for(let i=0;i<24;i++){
  let top=h*.76,contrast=0;
  for(let y=5;y<h*.76;y++){
   let change=0;
   for(let x=i*8;x<i*8+8;x++)change+=Math.abs(L[y*w+x]-L[(y-4)*w+x]);
   if(change>Math.max(105,edge/L.length*10)){top=y;contrast=change/8;break}
  }
  skyline.push({height:1-top/h,contrast});
 }
 const light=warm?[wx/warm/w,wy/warm/h]:[.46,.72];
 return {seed,green,skyline,hot:warm>0,width:img.naturalWidth,height:img.naturalHeight,edge:edge/L.length,center,span,light,
  horizon:rows.indexOf(Math.max(...rows.slice(65,119)),65)/h,tones:[rgb(.18),rgb(.6),rgb(.88)],L,w,h};
}
function design(v,ref,mode){
 const text=[ref.scene,ref.genre,...ref.rules].join(' ').toLowerCase();
 const cathedral=/catedral|gótic|abadia|arco monumental/.test(text)||
   (ref.id==='Livre'&&v.hot&&v.light[1]>.63&&v.center>.55&&v.tones[1][0]<110);
 const forest=!cathedral&&(/floresta|bosque|selva|pinheiros|árvores/.test(ref.scene.toLowerCase())||v.green>.18);
 const material=forest?'ground':/madeira|cabana/.test(text)?'wood':/metal|nave espacial|robô/.test(text)?'metal':/cidade|urbano/.test(text)?'concrete':/floresta|grama/.test(text)?'ground':'stone';
 const memory=G.CAIN_MATERIALS.find(n=>n.id==='material_'+material);
 const period=Number(memory.detail.match(/\[(\d+),/)?.[1]||32);
 const seed=(v.seed+mode*137)>>>0;
 const w=10+2*Math.min(4,Math.floor(v.width/v.height*1.8)),h=10+mode;
 const brief={domain:'level',title:ref.id,w,h,walls:Math.min(28,Math.round(10+v.edge)),minDistance:w+h-6};
 const result=G.CAIN_CREATIVE.solve(brief,seed,48,null,false);
 const row=result.portfolio[0];
 if(!row)throw Error('CAIN não encontrou rota válida.');
 const {grid,start,goal}=row.candidate;
 const queue=[[start]],seen=new Set([start.join()]);
 let route;
 for(const path of queue){
  const [x,y]=path.at(-1);
  if(x===goal[0]&&y===goal[1]){route=path;break}
  for(const next of [[x-1,y],[x+1,y],[x,y-1],[x,y+1]]){
   if(grid[next[1]][next[0]]||seen.has(next.join()))continue;
   seen.add(next.join());queue.push([...path,next]);
  }
 }
 if(!route)throw Error('Sem percurso verificável.');
 const {L,...measurements}=v;
 return {id:ref.id,mode,seed,cathedral,forest,material,period,memory,measurements,brief,grid,route,
  calls:result.metrics.oracleCalls,score:row.assessment.score,trial:row.trial,
  combat:mode===0&&/inimigo|combate|ataque|confronto/.test(text),
  checkpoint:/fogueira|repouso|checkpoint/.test(text)};
}
G.CainVision={analyse,design};
})(globalThis);
