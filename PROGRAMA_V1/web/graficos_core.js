'use strict';
(function(G){
const profiles=[["Cor base",0,8,"Cor uniforme, geometria simples","Lambert"],["Diffuse",256,12,"Imagem base de baixa resolução","Lambert + diffuse"],["Tilável + luz básica",512,16,"Repetição, mipmaps, luz pré-calculada (receita)","Phong / lightmap"],["Diffuse + normal",1024,24,"Relevo aparente sem modificar a malha","Blinn-Phong"],["PBR básico",1024,32,"Albedo, normal, roughness, metallic e AO","PBR aproximado"],["PBR + detalhe",2048,40,"Microdetalhe, máscara de desgaste e decals (receita)","PBR + detalhes"],["Procedural + blend",2048,48,"Mistura de materiais, umidade, musgo e desgaste","PBR em camadas"],["Displacement",4096,96,"Deslocamento geométrico, subdivisão, POM (receita)","PBR + deslocamento"],["Scan + luz avançada",4096,128,"Fotogrametria, streaming, GI e reflexos híbridos (receita)","Pipeline externo necessário"],["Cinemático",8192,192,"High-poly bake, 8K, micro-normal, ray/path tracing (receita)","Pipeline externo necessário"]];
function normalize(input={}) {
 const finite=(v,d,min,max)=>typeof v==="number"&&Number.isFinite(v)?Math.min(max,Math.max(min,v)):d;
 const level=Math.round(finite(input.level,5,1,10));
 return {level,material:["stone","brick","metal","wood"].includes(input.material)?input.material:"stone",resolution:profiles[level-1][1],segments:Math.round(finite(input.segments,profiles[level-1][2],2,192)),relief:finite(input.relief,.12,0,.3),roughness:finite(input.roughness,.65,.04,1),metallic:finite(input.metallic,0,0,1),tiling:finite(input.tiling,3,1,12),blend:finite(input.blend,.3,0,1),light:finite(input.light,.7,0,1),exposure:finite(input.exposure,1,.3,2),fov:finite(input.fov,45,25,85),yaw:finite(input.yaw,0,-65,65),pitch:finite(input.pitch,0,-45,45),wire:input.wire===true};
}
function height(u,v,material,tiling) {
 let x=u*tiling*4,y=v*tiling*3;
 const fract=n=>n-Math.floor(n), clamp=n=>Math.max(0,Math.min(1,n));
 if(material==="metal")return .5+.08*Math.sin(x*29+y*5);
 if(material==="wood")return .5+.13*Math.sin(x*19+Math.sin(y*3)*2);
 x+=Math.floor(y)*.5;
 let e=Math.min(fract(x),1-fract(x),fract(y),1-fract(y));
 return clamp(e*13)*(.77+.12*Math.sin(x*17)*Math.cos(y*19));
}
function mesh(input) {
 const p=normalize(input),n=p.segments, vertices=[],uv=[],triangles=[],edges=[];
 for(let j=0;j<=n;j++)for(let i=0;i<=n;i++){const u=i/n,v=j/n;vertices.push((u-.5)*2,(v-.5)*2,p.level>=8?(height(u,v,p.material,p.tiling)-.5)*p.relief:0);uv.push(u,v);}
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){const a=j*(n+1)+i,b=a+1,c=a+n+1,d=c+1;triangles.push(a,b,c,b,d,c);edges.push(a,b,a,c);if(i===n-1)edges.push(b,d);if(j===n-1)edges.push(c,d);}
 return {vertices,uv,triangles,edges};
}
function obj(input) {
 const m=mesh(input),s=["# PLAYER - criar jogos / malha de teste"];
 for(let i=0;i<m.vertices.length;i+=3)s.push("v "+m.vertices.slice(i,i+3).join(" "));
 for(let i=0;i<m.uv.length;i+=2)s.push("vt "+m.uv.slice(i,i+2).join(" "));
 for(let i=0;i<m.triangles.length;i+=3)s.push("f "+m.triangles.slice(i,i+3).map(x=>`${x+1}/${x+1}`).join(" "));
 return s.join("\n")+"\n";
}
const api={profiles,normalize,height,mesh,obj}; if(typeof module==='object'&&module.exports)module.exports=api; else G.PlayerGraphics=api;
})(typeof globalThis!=='undefined'?globalThis:this);
