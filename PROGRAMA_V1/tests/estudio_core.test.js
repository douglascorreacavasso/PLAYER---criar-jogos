'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),path=require('path'),vm=require('vm');
vm.runInThisContext(fs.readFileSync(path.join(__dirname,'../web/engines/terceiros/formas.js'),'utf8')+';globalThis.PlayerFormas=PlayerFormas;');
const E=require('../web/estudio_core.js');
const vol=m=>E.tris(m).reduce((s,[a,b,c])=>s+E.V3.esc(m.v[a],E.V3.cruz(m.v[b],m.v[c]))/6,0);
test('peças prontas: fechadas e com as faces para fora',()=>{for(const [k,f] of Object.entries(E.PRIM)){const m=f(),s=E.saude(m);if(k!=='plano'){assert.ok(s.fechada,k+' '+JSON.stringify(s));assert.ok(vol(m)>0,k+' virada '+vol(m));}}});
test('extrudar, inserir, chanfrar, anel e subdividir mantêm a peça fechada',()=>{
 const c=E.PRIM.cubo(),e=E.extrudar(c,[1],.5).m;assert.ok(E.saude(e).fechada);assert.ok(Math.abs(vol(e)-1.5)<1e-6,'volume '+vol(e));
 const i=E.inserir(c,[1],.3).m;assert.ok(E.saude(i).fechada);assert.ok(Math.abs(vol(i)-1)<1e-6);
 const b=E.chanfrar(c,.2);assert.ok(E.saude(b).fechada,JSON.stringify(E.saude(b)));assert.equal(b.f.length,26);assert.ok(vol(b)>.7&&vol(b)<1,'v '+vol(b));
 const a=E.anel(c,0,1,.25);assert.ok(E.saude(a).fechada);assert.equal(a.f.length,10);assert.ok(Math.abs(vol(a)-1)<1e-6);assert.ok(a.v.slice(8).every(p=>Math.abs(p[0]-(-.25))<1e-6),'anel reto');
 const s=E.subdividir(E.subdividir(c));assert.ok(E.saude(s).fechada);assert.equal(s.f.length,96);assert.ok(vol(s)>.3&&vol(s)<.8);
 const x=E.extrudar(c,[1,3],.4).m;assert.ok(E.saude(x).fechada,'extrusão de região');});
test('tapar, ponte, espelho, casca e reduzir',()=>{const c=E.PRIM.cubo(),a=E.apagar(c,[1]);assert.equal(E.saude(a).livres,4);const t=E.tapar(a);assert.equal(t.n,1);assert.ok(E.saude(t.m).fechada);assert.ok(vol(t.m)>.99);
 const dois=E.juntar(c,E.cada(c,p=>[p[0],p[1],p[2]+3])),p=E.ponte(dois,1,6);assert.ok(E.saude(p).fechada);assert.ok(Math.abs(vol(p)-4)<1e-6,'ponte '+vol(p));
 const meia=E.apagar(E.cada(c,p=>[p[0]+.5,p[1],p[2]]),[5]),m=E.MOD.espelho(meia,0);assert.ok(E.saude(m).fechada);assert.ok(Math.abs(vol(m)-2)<1e-6);
 assert.ok(E.saude(E.MOD.casca(a,.1)).fechada);const r=E.MOD.reduzir(E.subdividir(E.PRIM.esfera(32)),6);assert.ok(E.tris(r).length<700);});
test('formas: somar, cortar e cruzar dão a área certa',()=>{const q=(x,y,w)=>[{f:true,n:E.FORMAS.ret({w,h:w})[0].n.map(n=>({...n,x:n.x+x,y:n.y+y}))}],ar=s=>Math.abs(s.reduce((t,z)=>t+E.area(E.achatar(z)),0));
 assert.ok(Math.abs(ar(E.combinar('somar',[q(0,0,10),q(5,5,10)]))-175)<2);assert.ok(Math.abs(ar(E.combinar('cortar',[q(0,0,10),q(5,5,10)]))-75)<2);assert.ok(Math.abs(ar(E.combinar('cruzar',[q(0,0,10),q(5,5,10)]))-25)<1);});
test('círculo solto vira poucos nós e a caminho do SVG volta igual',()=>{const ps=Array.from({length:120},(_,i)=>[50+40*Math.cos(i/120*2*Math.PI),50+40*Math.sin(i/120*2*Math.PI)]),s=E.curva(ps,true,.5);assert.ok(s.n.length<=10,'nós '+s.n.length);assert.ok(Math.abs(Math.abs(E.area(E.achatar(s)))-Math.PI*1600)<40);
 const v=E.lerD(E.dSvg([s]));assert.equal(v[0].n.length,s.n.length);assert.ok(v[0].f);const a=E.lerD('M10 10a5 5 0 1 0 10 0a5 5 0 1 0 -10 0z');assert.ok(Math.abs(Math.abs(E.area(E.achatar(a[0])))-Math.PI*25)<1);});
test('imagem vira traço, faixa e 3D',()=>{const W=40,H=30,d=new Uint8ClampedArray(W*H*4);for(let y=0;y<H;y++)for(let x=0;x<W;x++){const k=(y*W+x)*4,dn=(x-20)**2+(y-15)**2<100;if(dn){d[k]=x<20?230:20;d[k+1]=60;d[k+2]=x<20?20:220;d[k+3]=255;}}
 const v=E.vetorizar(d,W,H,{cores:4});assert.equal(v.length,2);const ar=v.reduce((s,q)=>s+Math.abs(E.area(E.achatar(q.subs[0]))),0);assert.ok(Math.abs(ar-Math.PI*100)<30,'área '+ar);
 const f=E.Faixa.daImagem(d,W,H,8);assert.equal(f[0],null);assert.ok(E.rgb(f[3])[0]>200&&E.rgb(f[4])[2]>200);
 for(const m of [E.voxels(d,W,H,4),E.inflar(d,W,H,.8)]){const s=E.saude(m);assert.equal(s.livres,0,JSON.stringify(s));assert.ok(vol(m)>300,'vol '+vol(m));}
 const g=E.orientar(E.extrudarForma(E.multi(v[0].subs),5,'#ff0000'));assert.ok(E.saude(g).fechada);assert.ok(vol(g)>0);const j=E.paraJogo(E.inflar(d,W,H,.8),500);assert.ok(j.t.length<=500&&j.t.length>40);assert.equal(j.c.length,j.t.length);});
test('esculpir mexe só perto do pincel; deformações não quebram',()=>{const m=E.subdividir(E.PRIM.esfera(16)),o=E.cp(m),n=E.esculpir(m,[0,.5,0],.2,1,'inflar',{});assert.ok(n>0);assert.ok(m.v.some((p,i)=>p[1]>o.v[i][1]+.01));assert.deepEqual(m.v.filter((p,i)=>o.v[i][1]<0),o.v.filter(p=>p[1]<0));for(const [k,f] of Object.entries(E.DEFORMA))assert.ok(f(o,.4).v.flat().every(Number.isFinite),k);});
