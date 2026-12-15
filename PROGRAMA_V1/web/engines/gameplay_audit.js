'use strict';
(function(G){

const codes='.#B=^WoHCDEVPF ',topGenres=['aventura','labirinto'];
function path(grid,start,end,{doors=false,hazards=true}={}){
 const h=grid.length,w=grid[0].length,from=start.y*w+start.x,to=end.y*w+end.x,parents=new Int32Array(w*h).fill(-1),q=[from];parents[from]=from;
 for(let k=0;k<q.length;k++){const i=q[k];if(i===to)break;const x=i%w,y=Math.floor(i/w);for(const j of [x>0?i-1:-1,x+1<w?i+1:-1,y>0?i-w:-1,y+1<h?i+w:-1]){if(j<0||parents[j]!==-1)continue;const c=grid[Math.floor(j/w)][j%w];if('#BW'.includes(c)||(!doors&&c==='D')||(!hazards&&'^EV'.includes(c)))continue;parents[j]=i;q.push(j);}}
 if(parents[to]===-1)return null;const out=[];let j=to;while(j!==from){out.push({x:j%w,y:Math.floor(j/w)});j=parents[j];}out.push(start);return out.reverse();}
function inspect(p,index=p?.faseAtual||0){
 const errors=[],warnings=[],counts={},f=p?.fases?.[index],genre=p?.genero||'plataforma',top=topGenres.includes(genre),grid=f?.mapa;
 if(!p||p.dimensao==='3d'||genre==='3d')errors.push('Somente projetos 2D');
 if(!Array.isArray(grid)||!grid.length||grid.length>120||typeof grid[0]!=='string'||grid[0].length<1||grid[0].length>600||grid.some(r=>typeof r!=='string'||r.length!==grid[0].length||[...r].some(c=>!codes.includes(c))))return {ok:false,errors:[...errors,'Grade inválida ou acima do limite 600×120'],warnings,counts,route:null};
 let start=null,end=null;for(let y=0;y<grid.length;y++)for(let x=0;x<grid[y].length;x++){const c=grid[y][x];counts[c]=(counts[c]||0)+1;if(c==='P')start={x,y};if(c==='F')end={x,y};}
 if(counts.P!==1)errors.push('Exatamente um início P necessário');if(counts.F!==1)errors.push('Exatamente uma chegada F necessária');
 if((counts.D||0)>(counts.C||0))warnings.push('Mais portas que chaves; verifique se todas são necessárias');
 const tile=p.tile??24;if(!Number.isFinite(tile)||tile<12||tile>128)errors.push('Tile fora da faixa de teste 12–128');
 const safe={gravidade:[0,10000],pulo:[0,3000],vel:[1,1500],acel:[0,20000],atrito:[0,20000],coiote:[0,2],guardaPulo:[0,2],pulosExtras:[0,10],degrau:[0,1],folgaQuina:[0,16],subpassos:[1,16],folgaCaixa:[0,Math.max(0,Math.floor(tile*.6))],velQueda:[1,5000],rolagem:[0,1500]};
 for(const [k,[lo,hi]] of Object.entries(safe))if(p.fisica?.[k]!==undefined&&(!Number.isFinite(p.fisica[k])||p.fisica[k]<lo||p.fisica[k]>hi))errors.push('Física fora da faixa segura: '+k);
 const meta=p.regras?.meta;if(meta?.tipo==='moedas'&&(!Number.isInteger(meta.n)||meta.n<0||meta.n>(counts.o||0)))warnings.push('Meta de moedas incompatível com a quantidade na fase');
 let route=null,reachability='não avaliada para este gênero';
 if(top&&start&&end&&counts.P===1&&counts.F===1){route=path(grid,start,end,{doors:false,hazards:false});if(route)reachability='rota geométrica sem portas e perigos estáticos';else if(path(grid,start,end,{doors:false,hazards:true}))reachability='rota geométrica com perigos';else if(path(grid,start,end,{doors:true,hazards:true})){reachability='rota geométrica condicionada a portas';warnings.push('Caminho depende de portas; disponibilidade de chaves não foi resolvida');}else{reachability='sem rota geométrica de quatro direções';warnings.push('Chegada isolada mesmo considerando portas abertas');}}
 if(!top&&genre!=='nave'&&start&&!('#B=D'.includes(grid[start.y+1]?.[start.x]||'.')))warnings.push('Início sem apoio diretamente abaixo; pode ser intencional');
 if(p.blocos?.length)warnings.push('Roteiros de blocos não são executados no teste isolado');
 return {ok:errors.length===0,errors,warnings,counts,route,reachability,genre,phase:index,scope:'análise estrutural; não prova jogabilidade'};
}

const api={inspect,path};if(typeof module==='object'&&module.exports)module.exports=api;else G.PlayerGameplayAudit=api;
})(typeof globalThis!=='undefined'?globalThis:this);
