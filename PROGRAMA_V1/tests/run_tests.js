'use strict';
const {readdirSync}=require('node:fs'),{spawnSync}=require('node:child_process'),path=require('node:path');
const root=__dirname,files=readdirSync(root).filter(f=>f.endsWith('.test.js')).sort(),report=[];
for(const file of files){const t=Date.now(),r=spawnSync(process.execPath,[path.join(root,file)],{cwd:path.join(root,'..'),encoding:'utf8',timeout:120000,maxBuffer:4*1024*1024});const entry={file,ok:r.status===0&&!r.error,ms:Date.now()-t,stdout:(r.stdout||'').trim(),stderr:(r.stderr||'').trim(),error:r.error?.message||null};report.push(entry);console.log((entry.ok?'PASS ':'FAIL ')+file+' ('+entry.ms+' ms) '+entry.stdout);if(!entry.ok)console.error(entry.stderr||entry.error||'exit '+r.status);}
console.log(JSON.stringify({total:report.length,passed:report.filter(x=>x.ok).length,failed:report.filter(x=>!x.ok).length,report},null,2));process.exitCode=files.length&&report.every(x=>x.ok)?0:1;
