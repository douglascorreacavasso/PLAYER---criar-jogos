'use strict';
(function(G){
 const W=32,H=18, codes='.#B=^WoHCDEV PF'.replace(/ /g,'');
 function signature(rgba,w,h){if(!Number.isInteger(w)||!Number.isInteger(h)||w<1||h<1||rgba.length!==w*h*4)throw Error('Quadro inválido');const out=[];for(let y=0;y<9;y++)for(let x=0;x<16;x++){const i=(Math.min(h-1,Math.floor((y+.5)*h/9))*w+Math.min(w-1,Math.floor((x+.5)*w/16)))*4;out.push(rgba[i],rgba[i+1],rgba[i+2]);}return out;}
 function difference(a,b){if(!a||!b||a.length!==432||b.length!==432)return 1;return a.reduce((s,v,i)=>s+Math.abs(v-b[i]),0)/(432*255);}
 function blank(){return Array.from({length:H},()=>'.'.repeat(W));}
 function paint(grid,x,y,code){if(!Array.isArray(grid)||grid.length!==H||grid.some(r=>typeof r!=='string'||r.length!==W)||!Number.isInteger(x)||!Number.isInteger(y)||x<0||y<0||x>=W||y>=H||typeof code!=='string'||code.length!==1||!codes.includes(code))throw Error('Marcação inválida');const out=grid.map(r=>code==='P'||code==='F'?r.split(code).join('.'):r);out[y]=out[y].slice(0,x)+code+out[y].slice(x+1);return out;}
 function validate(grid){if(!Array.isArray(grid)||grid.length!==H||grid.some(r=>typeof r!=='string'||r.length!==W||[...r].some(c=>!codes.includes(c))))return {ok:false,reason:'Grade inválida'};const s=grid.join('');return {ok:(s.match(/P/g)||[]).length===1&&(s.match(/F/g)||[]).length===1,reason:'Marque exatamente um início P e uma chegada F.'};}
 function phase(scene){const v=validate(scene.grid);if(!v.ok)throw Error(v.reason);return {nome:String(scene.name||'Cena observada').slice(0,100),mapa:[...scene.grid],fundo:'#26283b',fundo2:'#3b3550',mimetismo:{source:scene.source,notes:String(scene.notes||''),status:'reconstrução manual de fase 2D; regras e arte não inferidas'}};}
 const api={W,H,codes,signature,difference,blank,paint,validate,phase};if(typeof module==='object'&&module.exports)module.exports=api;else G.PlayerMimetismo=api;
})(typeof globalThis!=='undefined'?globalThis:this);
