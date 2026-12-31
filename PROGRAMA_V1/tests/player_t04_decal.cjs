const assert=require('node:assert/strict'),D=require('../web/engines/decal_uv.js'),fs=require('node:fs'),path=require('node:path');
const root=path.join(__dirname,'../web'),M=require(path.join(root,'texturas_core.js')),V=require(path.join(root,'engines/validation.js'));
const base=(n,r,g,b)=>Uint8ClampedArray.from(Array(n*n).fill([r,g,b,255]).flat()),spec={u:.5,v:.5,width:1,height:1,angle:0,opacity:1,mode:'clamp',sampling:'nearest'},d=Uint8ClampedArray.from([255,0,0,255]);let N=0;
const eq=(a,b)=>{assert.deepEqual(a,b);N++;},ok=x=>{assert.ok(x);N++;},throws=(f)=>{assert.throws(f);N++;};
(async()=>{
let b=base(4,0,0,255);
eq([...D.compose(b,4,d,1,1,spec).data.slice(0,4)],[255,0,0,255]);
eq([...D.compose(b,4,d,1,1,{...spec,opacity:.5}).data.slice(0,4)],[188,0,188,255]);
eq(D.compose(b,4,d,1,1,{...spec,opacity:0}).data,b);
eq(D.compose(b,4,Uint8ClampedArray.from([255,0,0,0]),1,1,spec).data,b);
eq([...b.slice(0,4)],[0,0,255,255]);
for(const s of [{width:0},{opacity:1.1},{u:NaN},{mode:'invalid'},{angle:200},{other:1}])throws(()=>D.compose(b,4,d,1,1,{...spec,...s}));
throws(()=>D.compose(new Uint8ClampedArray(b.length),4,d,1,1,spec));
let a=D.compose(b,4,d,1,1,{...spec,u:0,width:.5,mode:'clamp'}),t=D.compose(b,4,d,1,1,{...spec,u:0,width:.5,mode:'tile'});
eq(a.changed,4);eq(t.changed,8);
let seed=41,rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32);
for(let i=0;i<200;i++){const n=16,s={...spec,u:rand(),v:rand(),width:.1+.9*rand(),height:.1+.9*rand(),angle:0,mode:i%2?'tile':'clamp'};const out=D.compose(base(n,0,0,0),n,d,1,1,s);let count=0;for(let y=0;y<n;y++)for(let x=0;x<n;x++){let dx=(x+.5)/n-s.u,dy=(y+.5)/n-s.v;if(s.mode==='tile'){dx-=Math.floor(dx+.5);dy-=Math.floor(dy+.5)}const expected=dx>=-s.width/2&&dx<s.width/2&&dy>=-s.height/2&&dy<s.height/2;eq(out.data[(y*n+x)*4],expected?255:0);count+=expected;}eq(out.changed,count);}
const packet=JSON.parse(fs.readFileSync('evidencias/player-ideias/decal/decal-player.json','utf8')),src=packet.source;
const raw=D.bytesFromDataURL(src.png);eq(D.pngHeader(raw),{w:64,h:64});eq(await D.shaBytes(raw),src.sha);
const rgba=new Uint8ClampedArray(64*64*4);for(let i=0;i<rgba.length;i+=4){rgba[i]=255;rgba[i+3]=255;}
await assert.rejects(D.authorize(src.png,rgba,64,64,false));N++;
const authorized=await D.authorize(src.png,rgba,64,64,true),lab=new D.Lab(M,V);
let p=await lab.preview(packet.recipe,64,authorized,spec);let h=p.receipt.albedo_sha;p.data[0]=0;p.recipe.kind='invalid';let q=await lab.preview(packet.recipe,64,authorized,spec);eq(q.receipt.albedo_sha,h);eq(await D.shaBytes(q.data),h);ok(q.recipe.kind!=='invalid');eq(lab.hits,1);
await assert.rejects(lab.preview(packet.recipe,64,{...authorized,source_sha:'0'.repeat(64)},spec));N++;
await assert.rejects(lab.preview(packet.recipe,64,{...authorized,rgba_sha:'0'.repeat(64)},spec));N++;
console.log(JSON.stringify({assertions:N,seed:41,cases:200,scope:'linear-light blend, independent nearest oracle, content identity, cache isolation and denial'}))
})().catch(e=>{console.error(e);process.exit(1)});
