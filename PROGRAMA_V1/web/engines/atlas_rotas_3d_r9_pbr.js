/* Import verified CC0 source packs previously proven in the FOTRIZ lab.
No network fetch of images, no persisted files. Manifest is same-repository source. */
(function(G){"use strict";
const roles=["piso","parede","detalhe"],sha=async b=>Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",b)),x=>x.toString(16).padStart(2,"0")).join("");
const alias=(f,ch)=>new File([f],ch+(f.type==="image/png"?".png":".jpg"),{type:f.type});
function canvas(){let c=document.createElement("canvas");c.width=c.height=1024;return c}
async function metallic(f){let c=canvas(),x=c.getContext("2d",{willReadFrequently:true});
 if(f){let img=await createImageBitmap(f,{colorSpaceConversion:"none"});try{x.drawImage(img,0,0)}finally{img.close()}let d=x.getImageData(0,0,1024,1024);for(let i=0;i<d.data.length;i+=4){let v=d.data[i+2];d.data[i]=d.data[i+1]=d.data[i+2]=v}x.putImageData(d,0,0)}
 else{x.fillStyle="#000";x.fillRect(0,0,1024,1024)}
 let b=await new Promise(resolve=>c.toBlob(resolve,"image/png"));if(!b)throw Error("Canal metallic indisponível");return new File([b],"metallic.png",{type:"image/png"})
}
async function validate(manifest,files){
 if(manifest?.maps?.length!==13||files.length!==13)throw Error("Selecione os 13 mapas autorizados do manifesto.");
 const by=new Map();for(const f of files){if(by.has(f.name))throw Error("Mapa duplicado");by.set(f.name,f)}
 const groups=Object.fromEntries(roles.map(r=>[r,{}]));
 for(const m of manifest.maps){let f=by.get(m.file);if(!f||f.size!==m.size||await sha(await f.arrayBuffer())!==m.sha256)throw Error("Mapa ausente ou SHA divergente: "+m.file);let img=await createImageBitmap(f);try{if(img.width!==1024||img.height!==1024)throw Error("Mapa não é 1024²")}finally{img.close()}groups[m.role][m.channel]=f}
 return groups
}
async function installGroups(renderer,groups,selectedRoles){const receipts=[];
 for(const role of selectedRoles){const f=groups[role],list=["albedo","normal","roughness","ao"].map(ch=>alias(f[ch],ch));list.push(await metallic(f.arm));
  let id="CustomR9CC0"+role,channels=await renderer.installMaterial(id,list);
  if(!["albedo","normal","roughness","ao","metallic"].every(ch=>channels.includes(ch)))throw Error("Canais PBR incompletos.");
  receipts.push({id,role,channels,sha256:Object.fromEntries(await Promise.all(list.map(async f=>[f.name.split(".")[0],await sha(await f.arrayBuffer())])))})
 }
 return receipts
}
async function install(renderer,files){
 if(renderer.mode!=="WebGL")throw Error("Importação PBR requer WebGL");
 const manifest=await (await fetch("data/fotriz-pbr-sources.json")).json(),groups=await validate(manifest,files);
 return installGroups(renderer,groups,roles);
}
/* Separate opt-in archive path: never weakens 13-file full validation. Local origin only. */
async function installArchive(renderer){
 if(renderer.mode!=="WebGL")throw Error("Importação PBR requer WebGL");
 const [canonical,archive]=await Promise.all([fetch("data/fotriz-pbr-sources.json").then(r=>{if(!r.ok)throw Error("Manifesto original ausente");return r.json()}),fetch("assets/pbr-cc0-reference/MANIFEST.json").then(r=>{if(!r.ok)throw Error("Arquivo CC0 local ausente");return r.json()})]);
 const selected=["piso","parede"],channels=["albedo","normal","roughness","ao"],groups={piso:{},parede:{}},seen=new Set();
 if(canonical?.maps?.length!==13||archive?.schema!=="player.pbr.cc0.archive/1"||archive.license!=="CC0-1.0"||archive.maps?.length!==8)throw Error("Manifesto do arquivo inválido");
 for(const m of archive.maps){
  const c=canonical.maps.find(q=>q.file===m.file);
  if(!c||seen.has(m.file)||!selected.includes(m.role)||!channels.includes(m.channel)||m.role!==c.role||m.asset!==c.asset||m.channel!==c.channel||m.sha256!==c.sha256||m.size!==c.size||m.license!=="CC0-1.0"||!/^[-_A-Za-z0-9]+\.jpg$/.test(m.file)||m.path!=="PROGRAMA_V1/web/assets/pbr-cc0-reference/"+m.file)throw Error("Mapa fora do arquivo verificado: "+m.file);
  if(groups[m.role][m.channel])throw Error("Canal duplicado: "+m.file);
  seen.add(m.file);const res=await fetch("assets/pbr-cc0-reference/"+encodeURIComponent(m.file));if(!res.ok)throw Error("Mapa local ausente: "+m.file);const b=await res.blob();if(b.size!==c.size||await sha(await b.arrayBuffer())!==c.sha256)throw Error("Mapa local com SHA divergente: "+m.file);
  const f=new File([b],m.file,{type:"image/jpeg"}),img=await createImageBitmap(f);try{if(img.width!==1024||img.height!==1024)throw Error("Mapa local não 1024²")}finally{img.close()}groups[m.role][m.channel]=f;
 }
 for(const role of selected)if(channels.some(ch=>!groups[role][ch]))throw Error("Arquivo local incompleto: "+role);
 const receipts=await installGroups(renderer,groups,selected);
 return receipts.map(e=>({...e,sourceScope:"local-archive-8",metalFallback:"procedural-nativo"}));
}
function apply(scene,receipts){const allowed=new Set(receipts?receipts.map(r=>r.role):roles);for(const e of scene.entities){const kind=e.surface?.kind,role=kind==="wood"?"piso":kind==="stone"?"parede":kind==="metal"?"detalhe":null;if(role&&allowed.has(role))e.surface.asset="CustomR9CC0"+role}return scene}
G.RotasVerifiedPBR=Object.freeze({install,installArchive,apply});
})(globalThis);