/* PLAYER P10 - editable safe vector core, no external scripts, host-independent. */
(function(root,factory){const core=factory();if(typeof module!=='undefined'&&module.exports)module.exports=core;else root.PlayerVector2D=core;})(globalThis,function(){
'use strict';
const copy=x=>JSON.parse(JSON.stringify(x)),fail=x=>{throw Error(x)}, finite=x=>typeof x==='number'&&Number.isFinite(x),num=(x,min=-8192,max=8192)=>finite(x)&&x>=min&&x<=max,id=x=>typeof x==='string'&&/^[A-Za-z][A-Za-z0-9_-]{0,63}$/.test(x),hex=x=>typeof x==='string'&&/^#[a-fA-F0-9]{6}$/.test(x),keys=(x,arr)=>x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).every(k=>arr.includes(k)),esc=x=>String(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
const blank=(w=512,h=512)=>({schema:'player.vector2d/1',width:w,height:h,layers:[{id:'base',name:'Camada 1',visible:true,locked:false}],objects:[]});
const transform=()=>({x:0,y:0,sx:1,sy:1,angle:0});
const style=(fill='#39b9af')=>({fill,stroke:'#223344',strokeWidth:0,opacity:1});
function validStyle(s){if(!keys(s,['fill','stroke','strokeWidth','opacity'])||!hex(s.stroke)||!num(s.strokeWidth,0,128)||!num(s.opacity,0,1))fail('estilo inválido');const f=s.fill;if(hex(f)||f==='none')return;if(!keys(f,['type','from','to','angle'])||!['linear','radial'].includes(f.type)||!hex(f.from)||!hex(f.to)||!num(f.angle,0,360))fail('gradiente inválido')}
function validRect(a){return Array.isArray(a)&&a.length===4&&num(a[0])&&num(a[1])&&num(a[2],.01,8192)&&num(a[3],.01,8192)&&num(a[0]+a[2])&&num(a[1]+a[3]);}
const lens={M:3,L:3,C:7,Z:1};
function validPath(a){if(!Array.isArray(a)||a.length<2||a.length>512||a[0][0]!=='M')fail('caminho inválido');let open=false,segments=0;for(const n of a){if(!Array.isArray(n)||!Object.hasOwn(lens,n[0])||n.length!==lens[n[0]]||!n.slice(1).every(v=>num(v)))fail('nó inválido');if(n[0]==='M'){open=true;}else if(n[0]==='Z'){if(!open)fail('fechamento inválido');open=false;}else{if(!open)fail('segmento sem movimento');segments++;}}if(!segments)fail('caminho sem segmento');}
function validate(d){if(!keys(d,['schema','width','height','layers','objects'])||d.schema!=='player.vector2d/1'||!Number.isInteger(d.width)||!Number.isInteger(d.height)||!num(d.width,16,2048)||!num(d.height,16,2048)||!Array.isArray(d.layers)||!d.layers.length||d.layers.length>32||!Array.isArray(d.objects)||d.objects.length>512)fail('documento ou orçamento inválido');const ls=new Set,os=new Set;for(const l of d.layers){if(!keys(l,['id','name','visible','locked'])||!id(l.id)||ls.has(l.id)||typeof l.name!=='string'||l.name.length>64||typeof l.visible!=='boolean'||typeof l.locked!=='boolean')fail('camada inválida');ls.add(l.id);}
for(const o of d.objects){if(!keys(o,['id','layer','group','type','rect','points','text','font','cells','style','transform','clip'])||!id(o.id)||os.has(o.id)||!ls.has(o.layer)||o.group!==undefined&&!id(o.group)||!['rect','ellipse','path','text','region'].includes(o.type))fail('objeto inválido');os.add(o.id);validStyle(o.style);const t=o.transform;if(!keys(t,['x','y','sx','sy','angle'])||!num(t.x)||!num(t.y)||!num(t.sx,-8,8)||!num(t.sy,-8,8)||Math.abs(t.sx)<.01||Math.abs(t.sy)<.01||!num(t.angle,-360,360))fail('transformação inválida');if(o.clip!==undefined&&!validRect(o.clip))fail('recorte inválido');
if(['rect','ellipse','text'].includes(o.type)&&!validRect(o.rect))fail('caixa inválida');if(o.type==='path')validPath(o.points);if(o.type==='text'&&(!num(o.font,6,256)||typeof o.text!=='string'||!o.text.length||o.text.length>256))fail('texto inválido');if(o.type==='region'&&(!Array.isArray(o.cells)||!o.cells.length||o.cells.length>256||!o.cells.every(validRect)))fail('região inválida');}
return d}
function object(d,id0){const x=d.objects.find(o=>o.id===id0);if(!x)fail('objeto ausente');if(d.layers.find(l=>l.id===x.layer).locked)fail('camada bloqueada');return x}
function target(d,ids){if(!Array.isArray(ids)||!ids.length||new Set(ids).size!==ids.length)fail('seleção inválida');return ids.map(k=>object(d,k))}
function create(type,id0,layer,geom){return {id:id0,layer,type,...copy(geom),style:style(),transform:transform()}}
const corners=r=>[r[0],r[1],r[0]+r[2],r[1]+r[3]];
function booleanRect(a,b,operation){if(!validRect(a)||!validRect(b)||!['union','subtract','intersect'].includes(operation))fail('booleanas: apenas dois retângulos');const [ax,ay,ar,ab]=corners(a),[bx,by,br,bb]=corners(b);const xs=[...new Set([ax,ar,bx,br])].sort((x,y)=>x-y),ys=[...new Set([ay,ab,by,bb])].sort((x,y)=>x-y);const cells=[];for(let i=0;i<xs.length-1;i++)for(let j=0;j<ys.length-1;j++){const x=(xs[i]+xs[i+1])/2,y=(ys[j]+ys[j+1])/2,A=x>=ax&&x<ar&&y>=ay&&y<ab,B=x>=bx&&x<br&&y>=by&&y<bb;const inside=operation==='union'?A||B:operation==='subtract'?A&&!B:A&&B;if(inside)cells.push([xs[i],ys[j],xs[i+1]-xs[i],ys[j+1]-ys[j]]);}return cells}
const identity=t=>t.x===0&&t.y===0&&t.sx===1&&t.sy===1&&t.angle===0;
// Exact rectangles only; paths/rotations rejected, not silently approximated.
function apply(doc,op){validate(doc);let d=copy(doc);if(!op||typeof op.type!=='string')fail('operação inválida');
if(op.type==='add'){if(d.layers.find(l=>l.id===op.object.layer)?.locked)fail('camada bloqueada');d.objects.push(copy(op.object))}
else if(op.type==='edit'){const o=object(d,op.id);if(!keys(op.patch,['style','transform','clip','rect','points','text','font','layer','group']))fail('campo não editável');if(op.patch.layer!==undefined&&d.layers.find(l=>l.id===op.patch.layer)?.locked)fail('camada destino bloqueada');for(const [k,v] of Object.entries(op.patch)){if(v===null&&['clip','group'].includes(k))delete o[k];else o[k]=copy(v);}}
else if(op.type==='delete'){target(d,op.ids);d.objects=d.objects.filter(x=>!op.ids.includes(x.id));}
else if(op.type==='layer-add'){d.layers.push(copy(op.layer));}
else if(op.type==='layer-edit'){let l=d.layers.find(x=>x.id===op.id);if(!l||!keys(op.patch,['name','visible','locked']))fail('camada inválida');Object.assign(l,op.patch);}
else if(op.type==='layer-order'){if(!Array.isArray(op.ids)||op.ids.length!==d.layers.length||new Set(op.ids).size!==op.ids.length)fail('ordem inválida');const ls=op.ids.map(k=>d.layers.find(l=>l.id===k)||fail('camada ausente'));d.layers=ls;}
else if(op.type==='object-order'){let x=object(d,op.id),i=d.objects.indexOf(x),j=i+op.delta;if(![-1,1].includes(op.delta)||j<0||j>=d.objects.length||d.objects[j].layer!==x.layer)fail('limite de ordem na camada');[d.objects[i],d.objects[j]]=[d.objects[j],x];}
else if(op.type==='translate'){if(!num(op.dx,-4096,4096)||!num(op.dy,-4096,4096))fail('deslocamento inválido');for(const x of target(d,op.ids)){x.transform.x+=op.dx;x.transform.y+=op.dy;}}
else if(op.type==='group'){for(const x of target(d,op.ids)){if(op.group===null)delete x.group;else x.group=op.group;}}
else if(op.type==='align'){const objs=target(d,op.ids);if(objs.length<2||!['left','right','top','bottom','centerX','centerY','distributeX','distributeY'].includes(op.mode)||objs.some(o=>!o.rect||o.transform.sx!==1||o.transform.sy!==1||o.transform.angle!==0))fail('alinhar/distribuir: caixas sem rotação/escala');const bounds=o=>[o.rect[0]+o.transform.x,o.rect[1]+o.transform.y,o.rect[0]+o.rect[2]+o.transform.x,o.rect[1]+o.rect[3]+o.transform.y];let bs=objs.map(bounds),l=Math.min(...bs.map(b=>b[0])),t=Math.min(...bs.map(b=>b[1])),r=Math.max(...bs.map(b=>b[2])),b=Math.max(...bs.map(b=>b[3]));if(op.mode.startsWith('distribute')){if(objs.length<3)fail('distribuição precisa de três caixas');let axis=op.mode==='distributeX'?0:1;let ordered=objs.map((o,i)=>({o,b:bs[i]})).sort((a,b)=>a.b[axis]-b.b[axis]),span=(axis===0?r-l:b-t),sizes=ordered.map(x=>x.b[axis+2]-x.b[axis]),gap=(span-sizes.reduce((a,b)=>a+b,0))/(ordered.length-1);if(gap<0)fail('sem espaço para distribuir');let at=axis===0?l:t;for(let i=0;i<ordered.length;i++){ordered[i].o.transform[axis===0?'x':'y']+=at-ordered[i].b[axis];at+=sizes[i]+gap;}}else for(let i=0;i<objs.length;i++){let o=objs[i],z=bs[i];if(op.mode==='left')o.transform.x+=l-z[0];if(op.mode==='right')o.transform.x+=r-z[2];if(op.mode==='top')o.transform.y+=t-z[1];if(op.mode==='bottom')o.transform.y+=b-z[3];if(op.mode==='centerX')o.transform.x+=(l+r-z[0]-z[2])/2;if(op.mode==='centerY')o.transform.y+=(t+b-z[1]-z[3])/2;}}
else if(op.type==='boolean'){const [a,b]=target(d,op.ids);if(op.ids.length!==2||a.type!=='rect'||b.type!=='rect'||!identity(a.transform)||!identity(b.transform)||a.clip||b.clip||a.layer!==b.layer)fail('booleanas exatas somente dois retângulos sem transformações/recortes na mesma camada');const cells=booleanRect(a.rect,b.rect,op.mode);if(!cells.length)fail('resultado vazio: originais preservados');const region=create('region',op.id,a.layer,{cells});region.style={...copy(a.style),strokeWidth:0};d.objects.push(region);if(op.replace===true)d.objects=d.objects.filter(x=>!op.ids.includes(x.id));}
else fail('operação desconhecida');return validate(d)}
function history(d=blank()){validate(d);let now=copy(d),past=[],future=[];return {get value(){return copy(now)},commit(op){const next=apply(now,op);past.push(now);if(past.length>50)past.shift();now=next;future=[];return copy(now)},undo(){if(past.length){future.push(now);now=past.pop()}return copy(now)},redo(){if(future.length){past.push(now);now=future.pop()}return copy(now)},replace(next){validate(next);past.push(now);if(past.length>50)past.shift();now=copy(next);future=[];return copy(now)}}}
function svg(d,{debug=false}={}){validate(d);let defs=[],body=[];for(const l of d.layers){if(!l.visible)continue;for(const o of d.objects.filter(x=>x.layer===l.id)){let fill=o.style.fill,idx=d.objects.indexOf(o);if(typeof fill==='object'){let f=fill,name='g'+idx;if(f.type==='linear'){const a=f.angle*Math.PI/180;defs.push('<linearGradient id="'+name+'" x1="'+(50-Math.cos(a)*50)+'%" y1="'+(50-Math.sin(a)*50)+'%" x2="'+(50+Math.cos(a)*50)+'%" y2="'+(50+Math.sin(a)*50)+'%"><stop offset="0%" stop-color="'+f.from+'"/><stop offset="100%" stop-color="'+f.to+'"/></linearGradient>')}else defs.push('<radialGradient id="'+name+'"><stop offset="0%" stop-color="'+f.from+'"/><stop offset="100%" stop-color="'+f.to+'"/></radialGradient>');fill='url(#'+name+')';}
const t=o.transform,attrs=' fill="'+fill+'" stroke="'+o.style.stroke+'" stroke-width="'+o.style.strokeWidth+'" opacity="'+o.style.opacity+'"';let shape='',r=o.rect;if(o.type==='rect')shape='<rect x="'+r[0]+'" y="'+r[1]+'" width="'+r[2]+'" height="'+r[3]+'"'+attrs+'/>';if(o.type==='ellipse')shape='<ellipse cx="'+(r[0]+r[2]/2)+'" cy="'+(r[1]+r[3]/2)+'" rx="'+r[2]/2+'" ry="'+r[3]/2+'"'+attrs+'/>';if(o.type==='path')shape='<path d="'+o.points.map(n=>n.join(' ')).join(' ')+'"'+attrs+'/>';if(o.type==='text')shape='<text x="'+r[0]+'" y="'+(r[1]+o.font)+'" font-family="sans-serif" font-size="'+o.font+'"'+attrs+'>'+esc(o.text)+'</text>';if(o.type==='region')shape='<g'+attrs+' shape-rendering="crispEdges">'+o.cells.map(r=>'<rect x="'+r[0]+'" y="'+r[1]+'" width="'+r[2]+'" height="'+r[3]+'"/>').join('')+'</g>';if(o.clip){const [x,y,w,h]=o.clip;defs.push('<clipPath id="c'+idx+'"><rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'"/></clipPath>');shape='<g clip-path="url(#c'+idx+')">'+shape+'</g>'}body.push('<g'+(debug?' data-vector-id="'+o.id+'"':'')+' transform="translate('+t.x+' '+t.y+') rotate('+t.angle+') scale('+t.sx+' '+t.sy+')">'+shape+'</g>');}}
return '<svg xmlns="http://www.w3.org/2000/svg" width="'+d.width+'" height="'+d.height+'" viewBox="0 0 '+d.width+' '+d.height+'" role="img"><defs>'+defs.join('')+'</defs>'+body.join('')+'</svg>'}
function rasterToVector(w,h,rgba){if(!Number.isInteger(w)||!Number.isInteger(h)||w<1||h<1||w>64||h>64||!rgba||rgba.length!==w*h*4||!Array.from(rgba).every(x=>Number.isInteger(x)&&x>=0&&x<=255))fail('raster limitado a 64x64 RGBA');const d=blank(Math.max(16,w),Math.max(16,h));let i=0;for(let y=0;y<h;y++){let x=0;while(x<w){const k=(y*w+x)*4,c=Array.from(rgba.slice(k,k+4));let end=x+1;while(end<w&&c.every((v,j)=>v===rgba[(y*w+end)*4+j]))end++;if(c[3]){const o=create('region','px'+i++,'base',{cells:[[x,y,end-x,1]]});o.style.fill='#'+c.slice(0,3).map(v=>v.toString(16).padStart(2,'0')).join('');o.style.opacity=c[3]/255;d.objects.push(o);}x=end;}}return validate(d)}
// Own export only, no generic SVG parser, never render input markup.
// Exact regenerated bytes bind the editable payload to the complete static drawing.
const SVG_MAX=1024*1024, SVG_TAG='<!--PLAYER-VECTOR2D/1:';
function exportEditableSvg(d){
 validate(d);
 const json=JSON.stringify(d);
 const raw=new TextEncoder().encode(json);
 if(raw.length>SVG_MAX/2)fail('Documento SVG editável acima do limite');
 let binary='';for(let i=0;i<raw.length;i+=8192)binary+=String.fromCharCode(...raw.subarray(i,i+8192));
 const result=SVG_TAG+btoa(binary)+'-->\n'+svg(d);
 if(new TextEncoder().encode(result).length>SVG_MAX)fail('SVG editável acima de 1 MB');
 return result;
}
function importEditableSvg(input){
 if(typeof input!=='string'||input.length>SVG_MAX||new TextEncoder().encode(input).length>SVG_MAX||!input.startsWith(SVG_TAG))fail('Somente SVG editável próprio do PLAYER');
 const end=input.indexOf('-->\n',SVG_TAG.length);
 if(end<0||end-SVG_TAG.length>SVG_MAX/2*4/3+4)fail('Metadados SVG inválidos');
 const payload=input.slice(SVG_TAG.length,end);
 if(!/^[A-Za-z0-9+/]+={0,2}$/.test(payload)||payload.length%4!==0)fail('Metadados SVG inválidos');
 let d;
 try{
  const decoded=Uint8Array.from(atob(payload),c=>c.charCodeAt(0));
  if(decoded.length>SVG_MAX/2)fail('Metadados acima do limite');
  d=validate(JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(decoded)));
 }catch(e){fail('Documento vetorial inválido')}
 if(exportEditableSvg(d)!==input)fail('SVG diverge dos metadados editáveis; nada importado');
 return copy(d);
}
return {blank,create,validate,apply,history,svg,booleanRect,rasterToVector,style,transform,exportEditableSvg,importEditableSvg};
});
