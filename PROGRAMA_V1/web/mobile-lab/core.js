'use strict';
(function(g){
const profiles=[
 {name:'Android compacto (estilo Galaxy)',widthMm:70,heightMm:146,depthMm:8,pxWidth:1080,pxHeight:2340,dpi:420,bezel:3,corner:9,safeTop:28,safeRight:4,safeBottom:24,safeLeft:4,notch:'hole'},
 {name:'Android amplo (estilo Pixel)',widthMm:76,heightMm:160,depthMm:9,pxWidth:1080,pxHeight:2400,dpi:440,bezel:3,corner:10,safeTop:32,safeRight:4,safeBottom:24,safeLeft:4,notch:'hole'},
 {name:'Android econômico (estilo Moto)',widthMm:75,heightMm:164,depthMm:9,pxWidth:720,pxHeight:1600,dpi:300,bezel:4,corner:8,safeTop:24,safeRight:4,safeBottom:28,safeLeft:4,notch:'teardrop'},
 {name:'iPhone · referência visual',widthMm:72,heightMm:149,depthMm:8,pxWidth:1170,pxHeight:2532,dpi:460,bezel:3,corner:11,safeTop:44,safeRight:4,safeBottom:34,safeLeft:4,notch:'wide'},
 {name:'Tablet Android · referência visual',widthMm:170,heightMm:255,depthMm:7,pxWidth:1600,pxHeight:2560,dpi:240,bezel:8,corner:6,safeTop:16,safeRight:0,safeBottom:16,safeLeft:0,notch:'none'}
];
const fields={widthMm:['Largura mm',45,300],heightMm:['Altura mm',70,400],depthMm:['Espessura mm',3,24],pxWidth:['Largura px',240,4096],pxHeight:['Altura px',320,5000],dpi:['DPI',100,800],bezel:['Moldura mm',1,15],corner:['Canto mm',1,25],safeTop:['Área segura topo dp',0,120],safeRight:['Direita dp',0,120],safeBottom:['Base dp',0,120],safeLeft:['Esquerda dp',0,120]};
function profile(p){
 if(!p||typeof p.name!=='string'||p.name.length>90)throw Error('Nome do perfil inválido');
 const n={name:p.name};for(const [key,[label,min,max]] of Object.entries(fields)){const v=p[key];if(typeof v!=='number'||!Number.isFinite(v)||v<min||v>max||(['pxWidth','pxHeight','dpi'].includes(key)&&!Number.isInteger(v)))throw Error(label+' fora da faixa '+min+'–'+max);n[key]=v;}
 if(!['none','hole','teardrop','wide'].includes(p.notch))throw Error('Formato da câmera inválido');n.notch=p.notch;
 if(n.pxWidth*n.pxHeight>14_000_000||n.widthMm<=2*n.bezel||n.heightMm<=2*n.bezel||n.corner*2>=Math.min(n.widthMm,n.heightMm))throw Error('Geometria ou resolução incompatível');
 const dpw=n.pxWidth*160/n.dpi,dph=n.pxHeight*160/n.dpi;
 if(dpw-n.safeLeft-n.safeRight<100||dph-n.safeTop-n.safeBottom<100)throw Error('Área segura insuficiente para jogo');
 return n;
}
function viewport(p,landscape=false){
 const n=profile(p),x=n.pxWidth,y=n.pxHeight,dpw=x*160/n.dpi,dph=y*160/n.dpi;
 const safe=landscape?[n.safeLeft,n.safeTop,n.safeRight,n.safeBottom]:[n.safeTop,n.safeRight,n.safeBottom,n.safeLeft];
 const w=landscape?dph:dpw,h=landscape?dpw:dph,rawW=landscape?y:x,rawH=landscape?x:y;
 return {pxWidth:rawW,pxHeight:rawH,dpWidth:w,dpHeight:h,safe,safeWidthDp:w-safe[1]-safe[3],safeHeightDp:h-safe[0]-safe[2],canvasWidth:Math.max(1,Math.round((w-safe[1]-safe[3])*n.dpi/160)),canvasHeight:Math.max(1,Math.round((h-safe[0]-safe[2])*n.dpi/160)),widthMm:landscape?n.heightMm:n.widthMm,heightMm:landscape?n.widthMm:n.heightMm};
}
const fixture=()=>({nome:'Aventura portátil · fixture própria',dimensao:'2d',genero:'plataforma',tile:32,faseAtual:0,fases:[{nome:'Alcance a bandeira',mapa:['........................','........................','........................','........................','.P........o.......F.....','########################']}]});
function project(p){
 if(!p||typeof p.nome!=='string'||p.nome.length>200||!p.nome.trim()||!['2d','pixel'].includes(p.dimensao)||!['plataforma','aventura','labirinto'].includes(p.genero)||!Array.isArray(p.fases)||!Number.isInteger(p.faseAtual??0))throw Error('Projeto 2D incompatível');
 const phase=p.fases[p.faseAtual??0];if(!phase||!Array.isArray(phase.mapa)||phase.mapa.length<3||phase.mapa.length>100||!phase.mapa.every(r=>typeof r==='string'&&r.length===phase.mapa[0].length&&r.length>=3&&r.length<=200&&/^[.#B=^WoHCDEVPF ]+$/.test(r)))throw Error('Mapa não suportado');
 const tile=p.tile??32;if(!Number.isInteger(tile)||tile<12||tile>64)throw Error('Tile deve ter 12–64 px');
 const q={nome:p.nome,dimensao:p.dimensao,genero:p.genero,tile,faseAtual:0,fases:[{nome:typeof phase.nome==='string'?phase.nome.slice(0,140):'Fase',mapa:phase.mapa.slice()}]};
 if(p.sprites?.jogador?.quadros){let count=0;const quadros={};for(const k of ['parado','andar','pular'])if(p.sprites.jogador.quadros[k]!==undefined){const ar=p.sprites.jogador.quadros[k];if(!Array.isArray(ar)||ar.length>8||!ar.every(x=>typeof x==='string'&&x.length<300000&&/^data:image\/png;base64,[A-Za-z0-9+/]+={0,2}$/.test(x)))throw Error('Somente quadros PNG locais, até 8 por animação');count+=ar.length;quadros[k]=ar.slice();}if(count>24)throw Error('Limite de quadros');q.sprites={jogador:{fps:8,quadros}};}
 if(p.hud&&typeof p.hud==='object'){const hud={};for(const k of ['pontos','vida','tempo','tema','posicao'])if(typeof p.hud[k]==='string'&&/^[a-z0-9_-]{1,40}$/i.test(p.hud[k]))hud[k]=p.hud[k];q.hud=hud;}
 // O rascunho Design usa regras declarativas do Motor, não scripts.
 if(p.regras!==undefined){
  const r=p.regras;if(!r||typeof r!=='object'||Array.isArray(r)||Object.keys(r).some(k=>!['vidas','meta','tempo'].includes(k)))throw Error('Regras fora do subconjunto móvel');
  const vidas=r.vidas??3,tempo=r.tempo??0,m=r.meta??{tipo:'chegada',n:0},n=m?.n??0;
  if(!m||typeof m!=='object'||Array.isArray(m)||Object.keys(m).some(k=>!['tipo','n'].includes(k))||!['chegada','moedas','tempo'].includes(m.tipo)||!Number.isInteger(vidas)||vidas<1||vidas>20||!Number.isInteger(tempo)||tempo<0||tempo>600||!Number.isInteger(n)||n<0)throw Error('Regras declarativas inválidas');
  const coins=phase.mapa.join('').split('o').length-1;
  if((m.tipo==='moedas'&&(n<1||n>coins))||(m.tipo==='tempo'&&tempo<1)||(m.tipo!=='moedas'&&n!==0))throw Error('Meta incompatível com o mapa ou tempo');
  q.regras={vidas,meta:{tipo:m.tipo,n},tempo};
 }
 // Dados executáveis e configurações de rede são descartados; a banca usa somente este subconjunto.
 return q;
}
function sensor(x,y,lux){if(![x,y,lux].every(Number.isFinite)||Math.abs(x)>90||Math.abs(y)>90||lux<0||lux>100000)throw Error('Sensor fora da faixa');return {x,y,lux};}
function median(xs){if(!xs.length)return null;const a=xs.slice().sort((a,b)=>a-b),i=Math.floor(a.length/2);return a.length%2?a[i]:(a[i-1]+a[i])/2;}
function apkDirectory(bytes,size=bytes.byteLength){
 const a=bytes instanceof Uint8Array?bytes:new Uint8Array(bytes);const v=new DataView(a.buffer,a.byteOffset,a.byteLength);
 if(a.length<22||a.length!==size||v.getUint32(0,true)!==0x04034b50)throw Error('Arquivo sem cabeçalho ZIP/APK');
 let e=-1;for(let i=a.length-22;i>=Math.max(0,a.length-65557);i--)if(v.getUint32(i,true)===0x06054b50&&i+22+v.getUint16(i+20,true)===a.length){e=i;break;}
 if(e<0)throw Error('Estrutura ZIP incompleta');const count=v.getUint16(e+10,true),length=v.getUint32(e+12,true),offset=v.getUint32(e+16,true);
 if(v.getUint16(e+4,true)!==0||v.getUint16(e+6,true)!==0||v.getUint16(e+8,true)!==count||count<1||count>10000||offset+length!==e)throw Error('ZIP multi-volume, ZIP64 ou diretório incompatível');
 let pos=offset;const names=new Set();
 for(let i=0;i<count;i++){if(pos+46>e||v.getUint32(pos,true)!==0x02014b50)throw Error('Diretório ZIP inválido');if(v.getUint16(pos+8,true)&1)throw Error('Entrada criptografada');const n=v.getUint16(pos+28,true),extra=v.getUint16(pos+30,true),comment=v.getUint16(pos+32,true),local=v.getUint32(pos+42,true);if(!n||pos+46+n+extra+comment>e||local+30>offset||v.getUint32(local,true)!==0x04034b50)throw Error('Entrada fora do ZIP');const name=new TextDecoder().decode(a.subarray(pos+46,pos+46+n));const ln=v.getUint16(local+26,true),le=v.getUint16(local+28,true),compressed=v.getUint32(pos+20,true);if(local+30+ln+le+compressed>offset||ln!==n||name!==new TextDecoder().decode(a.subarray(local+30,local+30+ln)))throw Error('Cabeçalho local incompatível');
 if(name.startsWith('/')||name.includes('\\')||name.split('/').some(s=>s==='..')||names.has(name))throw Error('Caminho ou nome ZIP ambíguo');names.add(name);pos+=46+n+extra+comment;
 }
 if(pos!==e||!names.has('AndroidManifest.xml'))throw Error('Manifesto Android ausente ou diretório inválido');
 return {entries:count,dex:[...names].filter(n=>/^classes\d*\.dex$/.test(n)).length,manifest:true,kind:'zip-apk-indicativo',executed:false};
}
const api={profiles,fields,profile,viewport,fixture,project,sensor,median,apkDirectory};if(typeof module==='object'&&module.exports)module.exports=api;else g.PlayerMobile3D=api;
})(globalThis);