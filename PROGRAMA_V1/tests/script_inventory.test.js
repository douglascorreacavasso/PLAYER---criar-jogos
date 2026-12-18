'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'../web'),html=fs.readFileSync(path.join(root,'index.html'),'utf8'),scripts=[...html.matchAll(/<script\s+src="([^"]+)"/g)].map(m=>m[1]),seen=new Set();
for(const s of scripts){assert.ok(!seen.has(s),'Script duplicado: '+s);seen.add(s);const p=path.resolve(root,s);assert.ok(p.startsWith(root+path.sep)&&fs.existsSync(p),'Script ausente: '+s);new Function(fs.readFileSync(p,'utf8'));}
for(const [a,b] of [['engines/project_session.js','app.js'],['engines/solid_contact.js','engines/world3d_core.js'],['engines/world3d_core.js','mundo3d.js'],['mundo3d.js','mundo3d_mesa.js'],['engines/swept_surface.js','engines/solid_guard.js'],['engines/solid_guard.js','malhas_core.js'],['engines/volume_guard.js','engines/rig.js']])assert.ok(scripts.indexOf(a)>=0&&scripts.indexOf(b)>scripts.indexOf(a),'Ordem inválida: '+a+' -> '+b);
for(const id of ['teste','teste-area','teste-titulo','teste-reiniciar','teste-pausa','teste-fechar'])assert.equal((html.match(new RegExp('id="'+id+'"','g'))||[]).length,1,'ID obrigatório da janela de teste: '+id);
console.log(scripts.length+' scripts verificados por existência, unicidade, sintaxe e 7 dependências críticas');
