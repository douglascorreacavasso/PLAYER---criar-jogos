'use strict';
const assert=require('node:assert/strict');
const M=require('../web/malhas_core.js');
let count=0;
function check(c,msg){assert.ok(c,msg);count++;}
for(const kind of ['plane','cube','sphere']){
 let m=M.primitive(kind);check(M.inspect(m).ok,kind);check(M.inspect(m).closed===(kind!=='plane'),'closed');
 for(let k=0;k<5;k++){const a=M.inspect(m),s=M.subdivide(m,kind==='sphere');
 check(s.f.length===m.f.length*4,'faces');check(s.v.length===m.v.length+a.edges,'weld');check(M.inspect(s).ok,'topology');
 check(M.normals(s).every(n=>Math.abs(Math.hypot(...n)-1)<1e-8),'normal');
 if(kind==='cube'&&k===4){let blocked=false;try{M.displace(s,.08);}catch(e){blocked=e.message.includes('Bloqueio de solidez');}check(blocked,'relevo agressivo cruza a quina do cubo e deve ser bloqueado');check(M.inspect(M.displace(s,.005)).ok,'relevo reduzido seguro');}else check(M.inspect(M.displace(s,.08)).ok,'displace');check(M.inspect(M.smooth(s)).ok,'smooth');check(M.inspect(M.extrude(s,0,.05)).ok,'extrude');check(M.uv(s).length===s.f.length,'uv');m=s;}
 check(M.obj(m).includes('vn '),'OBJ');check(M.inspect(M.move(M.primitive(kind),0,[.01,0,0])).ok,'move');
}
check(!M.inspect({v:[[0,0,0]],f:[[0,1,2]]}).ok,'bad index');
check(!M.inspect({v:[[0,0,0],[1,0,0],[0,1,0]],f:[[0,1,2],[0,1,2]]}).ok,'duplicate');
console.log(count+' verificações aprovadas');
