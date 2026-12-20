'use strict';
const assert=require('node:assert/strict'),P=require('../web/engines/mesh_gpu.js'),H=require('../web/engines/hdr_environment.js');
const constant={valid:()=>true,sample:()=>[2,1,.5]};
const {levels,irradiance}=P.splitSumEnvironment(constant,{},8,64);
assert.deepEqual(levels.map(l=>l.size),[8,4,2,1]);
const decode=(data,i,k)=>data[i+k]/255*data[i+3]/255*32;
for(const l of [...levels,irradiance])for(const data of l.faces)for(let i=0;i<data.length;i+=4)for(let k=0;k<3;k++)assert.ok(Math.abs(decode(data,i,k)-[2,1,.5][k])<.02);
// Analytically known Lambertian convolution of linear directional radiance (1+0.5 z):
// at +Z, cosine-weighted hemisphere E/pi=1+0.5*(2/3)=4/3.
const directional={valid:()=>true,sample:(_,d)=>[1+.5*d[2],0,0]};
const probe=P.splitSumEnvironment(directional,{},8,192);
const centre=(face,n)=>((n/2)*n+n/2)*4;
const pos=decode(probe.irradiance.faces[4],centre(4,8),0),neg=decode(probe.irradiance.faces[5],centre(5,8),0);
assert.ok(Math.abs(pos-4/3)<.035,`positive irradiance ${pos}`);assert.ok(Math.abs(neg-2/3)<.035,`negative irradiance ${neg}`);
// A bright angular lobe loses its peak as the GGX roughness broadens.
const sharp={valid:()=>true,sample:(_,d)=>[d[2]>.96?10:0,0,0]};
const lobes=P.splitSumEnvironment(sharp,{},16,128).levels;
const maxRed=l=>Math.max(...l.faces.flatMap(f=>Array.from({length:f.length/4},(_,i)=>decode(f,i*4,0))));
assert.ok(maxRed(lobes[0])>8);assert.ok(maxRed(lobes.at(-1))<maxRed(lobes[0])*.55);
// Perfect-mirror limit reproduces Fresnel split; normal incidence rough surface loses energy.
const mirror=P.integrateBRDF(.5,.0001,128);assert.ok(Math.abs(mirror[0]-(1-.5**5))<.002);assert.ok(Math.abs(mirror[1]-.5**5)<.002);
const rough=P.integrateBRDF(1,1,256);assert.ok(rough[0]>0&&rough[0]<.65&&rough[1]<.05);
const lut=P.brdfLUT(32,64);assert.equal(lut.data.length,32*32*4);assert.ok(lut.data.some(v=>v>0));
assert.deepEqual(lut,P.brdfLUT(32,64));
for(const v of [.05,.2,.5,.95,1])for(const r of [.05,.3,.6,1]){const [a,b]=P.integrateBRDF(v,r,256);assert.ok(Number.isFinite(a)&&Number.isFinite(b)&&a>=0&&b>=0&&a+b<1.06,`BRDF ${v}/${r}: ${a+b}`);}
const hdr={version:1,data:Array(32*16*3).fill(128)},sampler=H.makeSampler(hdr);assert.deepEqual(sampler([1,0,0]),H.sample(hdr,[1,0,0]));
console.log('R42.5: GGX constant radiance, analytical diffuse convolution, reflection lobe, Fresnel/BRDF limits, LUT determinism and sampler PASS');
