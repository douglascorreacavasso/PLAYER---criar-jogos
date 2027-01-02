import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import path from 'node:path';
import player from '../web/engines/neblina.js';
const root=process.env.MOTRIZ_SRC||path.resolve(import.meta.dirname,'../../../MOTRIZ-R7');
for(const name of ['exposure','craft']){
 const {executar}=await import(pathToFileURL(path.join(root,'motores','player-neblina-'+name.toLowerCase(),'1.0.0','motor.mjs')));
 for(let i=0;i<1200;i++){
  const dados={rain:i%11/10,stock:i/1199,cover:i%5/4,need:i%7/6,reach:i%4/3,armor:i%3/2};
  assert.deepEqual(executar({dados}),player[name](dados));
  assert.ok(executar({dados:{...dados,stock:2,rain:2}}).erro);
 }
 console.log(name,'1200 válidos e 1200 inválidos');
}
