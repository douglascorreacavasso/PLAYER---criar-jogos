'use strict';
(function(G){

function align(frames){if(!Array.isArray(frames)||!frames.length||frames.length>16||frames.some(f=>!Number.isInteger(f.width)||!Number.isInteger(f.height)||f.width<1||f.height<1||f.width>256||f.height>256||f.rgba?.length!==f.width*f.height*4))throw Error('Sequência inválida (1 a 16 quadros)');
 const width=Math.max(...frames.map(f=>f.width)),height=Math.max(...frames.map(f=>f.height));return frames.map(f=>{const rgba=new Uint8ClampedArray(width*height*4),x=Math.floor((width-f.width)/2),y=height-f.height;for(let j=0;j<f.height;j++)rgba.set(f.rgba.subarray(j*f.width*4,(j+1)*f.width*4),((y+j)*width+x)*4);return {width,height,rgba};});}
function assign(sprites,who,pose,urls){if(!['jogador','inimigo'].includes(who)||!['parado','andar','pular','cair','atacar'].includes(pose)||!Array.isArray(urls)||!urls.length||urls.length>16||urls.some(u=>typeof u!=='string'||!u.startsWith('data:image/png;base64,')||u.length>400000))throw Error('Sequência ou destino inválido');const out=JSON.parse(JSON.stringify(sprites||{})),s=out[who]??={quadros:{}};s.quadros??={};s.quadros[pose]=[...urls];if(!s.quadros.parado?.length)s.quadros.parado=[urls[0]];return out;}

const api={align,assign};if(typeof module==='object'&&module.exports)module.exports=api;else G.PlayerAnimationAssembly=api;
})(typeof globalThis!=='undefined'?globalThis:this);
