/* Import verified CC0 source packs previously proven in the FOTRIZ lab.
No network fetch of images, no persisted files. Manifest is same-repository source. */
(function(G){"use strict";
const roles=["piso","parede"],sha=async b=>Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",b)),x=>x.toString(16).padStart(2,"0")).join("");
const alias=(f,ch)=>new File([f],ch+(f.type==="image/png"?".png":".jpg"),{type:f.type});
function canvas(){let c=document.createElement("canvas");c.width=c.height=1024;return c}
async function metallic(f){let c=canvas(),x=c.getContext("2d",{willReadFrequently:true});
 if(f){let img=await createImageBitmap(f,{colorSpaceConversion:"none"});try{x.drawImage(img,0,0)}finally{img.close()}let d=x.getImageData(0,0,1024,1024);for(let i=0;i<d.data.length;i+=4){let v=d.data[i+2];d.data[i]=d.data[i+1]=d.data[i+2]=v}x.putImageData(d,0,0)}
 else{x.fillStyle="#000";x.fillRect(0,0,1024,1024)}
 let b=await new Promise(resolve=>c.toBlob(resolve,"image/png"));if(!b)throw Error("Canal metallic indisponível");return new File([b],"metallic.png",{type:"image/png"})
}
async function validate(manifest,files){
 if(manifest?.maps?.length!==8||files.length!==8)throw Error("Esperados oito mapas CC0 arquivados.");
 const by=new Map();for(const f of files){if(by.has(f.name))throw Error("Mapa duplicado");by.set(f.name,f)}
 const groups=Object.fromEntries(roles.map(r=>[r,{}]));
 for(const m of manifest.maps){let f=by.get(m.file);if(!f||f.size!==m.size||await sha(await f.arrayBuffer())!==m.sha256)throw Error("Mapa ausente ou SHA divergente: "+m.file);let img=await createImageBitmap(f);try{if(img.width!==1024||img.height!==1024)throw Error("Mapa não é 1024²")}finally{img.close()}groups[m.role][m.channel]=f}
 return groups
}
async function install(renderer){
 if(renderer.mode!=="WebGL")throw Error("Importação PBR requer WebGL");
 const root="assets/pbr-cc0-reference/",res=await fetch(root+"MANIFEST.json");if(!res.ok)throw Error("Manifesto CC0 indisponível");const manifest=await res.json();if(manifest.schema!=="player.pbr.cc0.archive/1"||manifest.license!=="CC0-1.0"||manifest.maps?.length!==8)throw Error("Manifesto inválido");const files=await Promise.all(manifest.maps.map(async m=>{if(!/^(wood_floor|stone_wall)_(diff|nor_gl|rough|ao)_1k\.jpg$/.test(m.file))throw Error("Mapa não autorizado");const r=await fetch(root+m.file);if(!r.ok)throw Error("Mapa ausente");return new File([await r.blob()],m.file,{type:"image/jpeg"})})),groups=await validate(manifest,files),receipts=[];
 for(const role of roles){const f=groups[role],list=["albedo","normal","roughness","ao"].map(ch=>alias(f[ch],ch));list.push(await metallic(f.arm));
  let id="CustomR18CC0"+role,channels=await renderer.installMaterial(id,list);
  if(!["albedo","normal","roughness","ao","metallic"].every(ch=>channels.includes(ch)))throw Error("Canais PBR incompletos.");
  receipts.push({id,role,channels,sha256:Object.fromEntries(await Promise.all(list.map(async f=>[f.name.split(".")[0],await sha(await f.arrayBuffer())])))})
 }
 return receipts
}
function apply(scene){for(const e of scene.entities){const kind=e.surface?.kind,role=kind==="wood"?"piso":kind==="stone"?"parede":null;if(role)e.surface.asset="CustomR18CC0"+role}return scene}
G.VoosVerifiedPBR=Object.freeze({install,apply});
})(globalThis);