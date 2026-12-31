'use strict';
(function(G){
const SCHEMA='player.pixel-project/1',SIZES=[16,24,32,48,64],MAX_FRAMES=16,MAX_LAYERS=8,copy=x=>JSON.parse(JSON.stringify(x));
const ok=(v,m)=>{if(!v)throw Error(m)},color=x=>x===null||typeof x==='string'&&/^#[a-f0-9]{6}$/i.test(x);
function validate(d){ok(d&&Object.keys(d).sort().join(',')==='fps,frame,frames,layer,layers,n,schema,zoom'&&d.schema===SCHEMA&&SIZES.includes(d.n)&&Number.isInteger(d.fps)&&d.fps>=1&&d.fps<=16&&Number.isInteger(d.zoom)&&d.zoom>=4&&d.zoom<=16,'Documento pixel invalido');
 ok(Array.isArray(d.layers)&&d.layers.length>=1&&d.layers.length<=MAX_LAYERS&&d.layers.every(x=>x&&Object.keys(x).sort().join(',')==='id,name,visible'&&typeof x.id==='string'&&/^l[0-9]+$/.test(x.id)&&typeof x.name==='string'&&x.name.length>0&&x.name.length<=50&&typeof x.visible==='boolean')&&new Set(d.layers.map(x=>x.id)).size===d.layers.length,'Camadas invalidas');
 ok(Array.isArray(d.frames)&&d.frames.length>=1&&d.frames.length<=MAX_FRAMES&&d.frames.length*d.layers.length*d.n*d.n<=262144&&d.frames.every(f=>Array.isArray(f)&&f.length===d.layers.length&&f.every(l=>Array.isArray(l)&&l.length===d.n*d.n&&l.every(color))),'Quadros invalidos');
 ok(Number.isInteger(d.frame)&&d.frame>=0&&d.frame<d.frames.length&&Number.isInteger(d.layer)&&d.layer>=0&&d.layer<d.layers.length,'Selecao invalida');return d}
function create(n=32){ok(SIZES.includes(n),'Tamanho invalido');return {schema:SCHEMA,n,fps:6,zoom:Math.min(16,Math.floor(512/n)),layers:[{id:'l1',name:'Camada 1',visible:true}],frames:[[Array(n*n).fill(null)]],frame:0,layer:0}}
function clone(d){return copy(validate(d))}
function active(d){return d.frames[d.frame][d.layer]}
function compose(d,i=d.frame){validate(d);ok(Number.isInteger(i)&&i>=0&&i<d.frames.length,'Quadro invalido');const out=Array(d.n*d.n).fill(null);for(let k=0;k<d.layers.length;k++)if(d.layers[k].visible)for(let j=0;j<out.length;j++)if(d.frames[i][k][j]!==null)out[j]=d.frames[i][k][j];return out}
function getFrame(d,i=d.frame){return compose(d,i)}
function layerAdd(d){const x=clone(d);ok(x.layers.length<MAX_LAYERS,'Limite de 8 camadas');let id=1;while(x.layers.some(l=>l.id==='l'+id))id++;x.layers.push({id:'l'+id,name:'Camada '+id,visible:true});for(const f of x.frames)f.push(Array(x.n*x.n).fill(null));x.layer=x.layers.length-1;return validate(x)}
function layerRemove(d){const x=clone(d);ok(x.layers.length>1,'Mantenha uma camada');x.layers.splice(x.layer,1);for(const f of x.frames)f.splice(x.layer,1);x.layer=Math.max(0,x.layer-1);return validate(x)}
function frameAdd(d){const x=clone(d);ok(x.frames.length<MAX_FRAMES,'Limite de 16 quadros');x.frames.splice(x.frame+1,0,copy(x.frames[x.frame]));x.frame++;return validate(x)}
function frameRemove(d){const x=clone(d);ok(x.frames.length>1,'Mantenha um quadro');x.frames.splice(x.frame,1);x.frame=Math.max(0,x.frame-1);return validate(x)}
function frameMove(d,delta){const x=clone(d);ok(delta===-1||delta===1,'Direcao invalida');const j=x.frame+delta;ok(j>=0&&j<x.frames.length,'Quadro no limite');[x.frames[x.frame],x.frames[j]]=[x.frames[j],x.frames[x.frame]];x.frame=j;return validate(x)}
function rgba(d,i){const pixels=compose(d,i),a=new Uint8ClampedArray(pixels.length*4);for(let j=0;j<pixels.length;j++){const c=pixels[j];if(c){a[j*4]=parseInt(c.slice(1,3),16);a[j*4+1]=parseInt(c.slice(3,5),16);a[j*4+2]=parseInt(c.slice(5,7),16);a[j*4+3]=255}}return a}
function sheet(d){validate(d);const width=d.n*d.frames.length,height=d.n,out=new Uint8ClampedArray(width*height*4);for(let i=0;i<d.frames.length;i++){const f=rgba(d,i);for(let y=0;y<height;y++)out.set(f.subarray(y*d.n*4,(y+1)*d.n*4),(y*width+i*d.n)*4)}return {width,height,rgba:out,frames:d.frames.length,frameWidth:d.n,frameHeight:d.n,fps:d.fps}}
function fromSheet(width,height,pixels,n,fps){
 ok(SIZES.includes(n)&&height===n&&Number.isInteger(width)&&width%n===0&&width>=n&&width/n<=MAX_FRAMES&&Number.isInteger(fps)&&fps>=1&&fps<=16,'Spritesheet horizontal: dimensões ou FPS incompatíveis');
 ok(pixels instanceof Uint8ClampedArray&&pixels.length===width*height*4,'RGBA inválido');
 const d=create(n);d.fps=fps;d.frames=[];
 for(let frame=0;frame<width/n;frame++){
 const out=Array(n*n).fill(null);
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
 const i=(y*width+frame*n+x)*4,a=pixels[i+3];ok(a===0||a===255,'Alpha fracionário não suportado; origem preservada');
 if(a===255)out[y*n+x]='#'+Array.from(pixels.subarray(i,i+3),v=>v.toString(16).padStart(2,'0')).join('');
 }
 d.frames.push([out]);
 }
 return validate(d);
}
const api={SCHEMA,SIZES,MAX_FRAMES,MAX_LAYERS,validate,create,clone,active,compose,getFrame,layerAdd,layerRemove,frameAdd,frameRemove,frameMove,rgba,sheet,fromSheet};
if(typeof module==='object'&&module.exports)module.exports=api;else G.PlayerPixelDoc=api;
})(typeof globalThis!=='undefined'?globalThis:this);
