'use strict';
(function(G){
const T=typeof module==='object'&&module.exports?require('../texturas_core.js'):G.PlayerTexture;
const channels=['albedo','normal','roughness','metallic','ao','height'],schema='player.studio.material/1',enc=new TextEncoder(),dec=new TextDecoder('utf-8',{fatal:true});
function b64(bytes){let s='';for(let i=0;i<bytes.length;i+=16384)s+=String.fromCharCode(...bytes.subarray(i,i+16384));return btoa(s);}
function bytes(s){if(typeof s!=='string'||s.length>24e6||s.length%4||!/^[A-Za-z0-9+/]+={0,2}$/.test(s))throw Error('Mapa base64 inválido');return Uint8Array.from(atob(s),c=>c.charCodeAt(0));}
function toStudio(zip){
 const result=T.readMaterialPackage(zip,b=>dec.decode(b)),files=T.unzipStored(zip),m=result.manifest;
 if(m.width<128||m.level<5||!channels.every(k=>m.maps.some(x=>x.id===k)))throw Error('Studio exige seis mapas: N5–N10, 128–1024 px.');
 const maps={},extra={};for(const item of m.maps){const target=channels.includes(item.id)?maps:extra;target[item.id]=b64(files.get(item.file));}
 const id='CustomR43'+T.crc32(zip).toString(16).padStart(8,'0');
 return {schema:'studio.games.texture-pack/1',materials:[{id,label:'PLAYER '+result.recipe.kind+' N'+m.level,tileable:true,provenance:'Receita PLAYER procedural; não digitalização. Origem e licença no manifesto anexado.',maps,playerBridge:{schema,recipeJSON:dec.decode(files.get('recipe.json')),manifestJSON:dec.decode(files.get('manifest.json')),extra}}]};
}
function toPlayer(pack){
 if(!pack||pack.schema!=='studio.games.texture-pack/1'||!Array.isArray(pack.materials)||pack.materials.length!==1)throw Error('Selecione pacote Studio de um único material PLAYER.');
 const m=pack.materials[0],b=m?.playerBridge;if(b?.schema!==schema||typeof b.recipeJSON!=='string'||typeof b.manifestJSON!=='string'||b.recipeJSON.length>2e6||b.manifestJSON.length>2e6)throw Error('Material Studio sem receita PLAYER de origem; não é possível inferir uma receita.');
 const manifest=JSON.parse(b.manifestJSON),recipe=T.importRecipe(JSON.parse(b.recipeJSON)),expected=T.packageManifest(recipe,manifest.width),entries=[];
 if(!Array.isArray(manifest.maps)||manifest.maps.length!==expected.maps.length||Object.keys(m.maps||{}).sort().join()!==channels.slice().sort().join())throw Error('Mapas Studio incompatíveis');
 for(const item of expected.maps){const data=bytes((channels.includes(item.id)?m.maps:b.extra)?.[item.id]);entries.push({name:item.file,data});}
 entries.push({name:'manifest.json',data:enc.encode(b.manifestJSON)},{name:'recipe.json',data:enc.encode(b.recipeJSON)});
 const zip=T.zipStore(entries),result=T.readMaterialPackage(zip,b=>dec.decode(b));return {zip,recipe:result.recipe,mapCount:result.mapCount};
}
const api={toStudio,toPlayer};if(typeof module==='object'&&module.exports)module.exports=api;else G.PlayerStudioMaterialBridge=api;
})(typeof globalThis!=='undefined'?globalThis:this);
