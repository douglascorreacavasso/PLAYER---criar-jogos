'use strict';
(async()=>{
 const $=id=>document.getElementById(id),ns='http://www.w3.org/2000/svg',G=globalThis.DevelopmentGraph;
 try{
 const res=await fetch('data/player_learning_graph.json');if(!res.ok)throw Error('Arquivo de experiência indisponível');
 const g=G.validate(await res.json());$('status').textContent=g.nodes.length+' nós · '+g.edges.length+' relações · '+g.recorded;
 const svg=$('graph'),pos=new Map(),color={rejected:'#e47a83',partial:'#73b8e8',corrected:'#70d5bd',conditional_user_approval:'#f7c96c',active:'#70d5bd',pending:'#a9a7c8'};
 svg.setAttribute('viewBox','0 0 900 '+Math.max(650,Math.ceil(g.nodes.length/3)*125+10));
 g.nodes.forEach((n,i)=>{const col=i%3,row=Math.floor(i/3);pos.set(n.id,[150+col*300,70+row*125]);});
 const make=(tag,attrs,parent=svg)=>{const e=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,v);parent.append(e);return e;};
 for(const e of g.edges){const [x1,y1]=pos.get(e.source),[x2,y2]=pos.get(e.target);make('line',{x1,y1,x2,y2,stroke:'#577087','stroke-width':1.5});}
 function pick(n){$('title').textContent=n.label;$('detail').textContent=n.status+' — '+n.detail;$('metrics').textContent=JSON.stringify(n.metrics||{},null,2);const l=$('links');l.replaceChildren();if(n.source){const a=document.createElement('a');a.href=n.source;a.target='_blank';a.rel='noopener';a.textContent='Abrir evidência no GitHub';l.append(a);}
 for(const e of G.related(g,n.id)){const b=document.createElement('button');b.textContent=e.relation+' · '+e.node.label;b.onclick=()=>pick(e.node);l.append(b);}}
 for(const n of g.nodes){const [x,y]=pos.get(n.id);const a=make('g',{tabindex:0,role:'button','aria-label':n.label,style:'cursor:pointer'});make('rect',{x:x-132,y:y-22,width:264,height:44,rx:8,fill:'#1c3043',stroke:color[n.status],'stroke-width':2},a);const t=make('text',{x,y:y+4,'text-anchor':'middle',fill:'#e5eefb','font-size':12},a);t.textContent=n.label;a.onclick=()=>pick(n);a.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();pick(n);}};}
 function search(){const el=$('results');el.replaceChildren();for(const n of G.search(g,$('query').value)){const b=document.createElement('button');b.textContent=n.label;b.onclick=()=>pick(n);el.append(b);}}
 $('visual-advice').onclick=async()=>{
  try{
   const response=await fetch('data/player_visual_r5_learning.json');if(!response.ok)throw Error('Referência visual indisponível');
   const prefix=$('visual-prefix').value.trim().split(/\s+/).filter(Boolean).map(Number);
   const r=globalThis.PlayerVisualLearning.estimate(g,await response.json(),{
    workflow:'R5',family:$('visual-family').value.trim().toLowerCase(),prefix,tolerance:Number($('visual-tolerance').value)});
   $('visual-result').textContent=JSON.stringify(r,null,2);
   pick(g.nodes.find(n=>n.id===r.graph_node));
  }catch(e){$('visual-result').textContent=e.message;}
 };
 $('query').oninput=search;search();pick(g.nodes.find(n=>n.id==='r51')||g.nodes[0]);
 }catch(e){$('status').textContent='Falha: '+e.message;}
})();
