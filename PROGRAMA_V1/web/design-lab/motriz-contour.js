'use strict';
(function(){
 const C=globalThis.PlayerDesignCore;
 const W=104,H=32,S=4,P=4;
 function raster(canvas,g,code){
  g=C.grid(g);if(!'#oPF^'.includes(code)||code.length!==1)throw Error('Selecione um componente.');
  const c=canvas.getContext('2d',{willReadFrequently:true});canvas.width=W;canvas.height=H;
  c.fillStyle='#000';c.fillRect(0,0,W,H);c.fillStyle='#fff';let cells=0;
  g.forEach((r,y)=>[...r].forEach((t,x)=>{if(t===code){c.fillRect(P+x*S,P+y*S,S,S);cells++;}}));
  const pixels=Array.from(c.getImageData(0,0,W,H).data).filter((_,i)=>i%4===0);
  let x0=W,y0=H,x1=0,y1=0;
  pixels.forEach((v,i)=>{if(v){let x=i%W,y=Math.floor(i/W);x0=Math.min(x0,x);x1=Math.max(x1,x+1);y0=Math.min(y0,y);y1=Math.max(y1,y+1);}});
  return {request:{schema:'player.author-raster/1',width:W,height:H,pixels},reference:cells*S*S,baseline:cells?{bbox:[x0,y0,x1,y1],area:(x1-x0)*(y1-y0)}:null};
 }
 function attach(host,{readGrid}){
  const n=(tag,t,parent=host)=>{const e=document.createElement(tag);if(t)e.textContent=t;parent.append(e);return e;};
  const section=n('details','');section.className='motriz-contour-panel';n('summary','MOTRIZ · silhueta do componente (candidato opcional)',section);
  n('p','Raster da grade editada no PLAYER. A: caixa de seleção. B: contorno do maior objeto. Não analisa fotos, vídeos nem forma física; não aplica alterações.',section);
  const l=n('label','Componente para medir ',section),sel=n('select','',l);sel.setAttribute('aria-label','Componente MOTRIZ');
  for(const k of ['#','o','^','P','F']){const v=n('option',k,sel);v.value=k;}
  const button=n('button','Medir silhueta A/B',section);button.className='btn';button.type='button';
  const canvas=n('canvas','',section);canvas.hidden=true;canvas.setAttribute('aria-label','Silhueta do componente com caixa e contorno');canvas.style.width='100%';canvas.style.imageRendering='pixelated';
  const out=n('pre','Não executado.',section);out.className='motriz-contour-result';out.setAttribute('aria-live','polite');
  let rev=0; const reset=()=>{rev++;canvas.hidden=true;out.textContent='Grade/componente alterado; meça novamente.';};
  sel.addEventListener('change',reset);host.querySelector('textarea')?.addEventListener('input',reset);
  host.addEventListener('click',e=>{if(e.target!==button&&e.target.closest?.('button'))reset();});
  button.addEventListener('click', async()=>{
   const mine=++rev;button.disabled=true;let before,gridAtStart,codeAtStart;
   try{
    gridAtStart=JSON.stringify(readGrid());codeAtStart=sel.value;before=raster(canvas,JSON.parse(gridAtStart),codeAtStart);canvas.hidden=false;
    const c=canvas.getContext('2d');if(before.baseline){const [x,y,x2,y2]=before.baseline.bbox;c.strokeStyle='#ee9b36';c.strokeRect(x+.5,y+.5,x2-x-1,y2-y-1);}
    if(!before.baseline){out.textContent='Sem células selecionadas; não há objeto para medir.';return;}
    out.textContent='A: '+before.baseline.area+' px² (caixa). Aguardando B.';
    const r=await fetch('/api/player/motriz/contour',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(before.request),signal:AbortSignal.timeout(6000)});
    let data;try{data=await r.json();}catch{throw Error('API local indisponível');}
    if(mine!==rev)return;
    if(JSON.stringify(readGrid())!==gridAtStart||sel.value!==codeAtStart){reset();return;}
    if(!r.ok||!data.ok)throw Error(data.erro||'Motor indisponível');
    if(data.engine!=='MOTRIZ/L2-04/0.1.1'||data.scope!=='raster_autoral_pixel_edges_only'||data.sha256!=='a838290e17a1849036103c92a9987c466520a3ebb1b345a1fd11793ddeec807c')throw Error('Proveniência inválida');
    const m=data.measurement;
    if(m.estado!=='contorno_candidato'||!m.contorno?.length){out.textContent='A: '+before.baseline.area+' px². B: abstém ('+m.estado+'). Nenhuma forma aplicada.';return;}
    const valid=m.contorno.every(p=>Array.isArray(p)&&p.length===2&&p.every(Number.isInteger)&&p[0]>=0&&p[0]<=W&&p[1]>=0&&p[1]<=H);
    if(!valid||!Number.isInteger(m.area)||m.area<=0||m.area>before.reference)throw Error('Contorno não confere com o raster; abstém.');
    c.strokeStyle='#39e5ff';c.beginPath();m.contorno.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.stroke();
    out.textContent='A: '+before.baseline.area+' px² (caixa) | B: '+m.area+' px² (maior objeto)\nÁrea marcada: '+before.reference+' px² | Cobertura '+(100*m.area/before.reference).toFixed(1)+'% | Furos: '+m.holes_count+'\nMOTRIZ 0.1.1 · '+m.polygon_state+' · sem edição automática.';
   }catch(e){if(mine===rev)out.textContent='A: '+(before?.baseline?.area??0)+' px². B indisponível/abstém: '+e.message+'; caixa manual preservada.';}
   finally{button.disabled=false;}
  });
 }
 globalThis.PlayerMotrizContour={attach,raster};
})();
