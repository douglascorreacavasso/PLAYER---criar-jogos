import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import path from 'node:path';
import player from '../web/engines/oficina16.js';
const root=process.env.MOTRIZ_SRC||path.resolve(import.meta.dirname,'../../../MOTRIZ-R7');
for(const name of ['transfer','tempo']){
 const {executar}=await import(pathToFileURL(path.join(root,'motores','player-oficina16-'+name.toLowerCase(),'1.0.0','motor.mjs')));
 for(let i=0;i<1200;i++){
  const dados={busy:i%11/10,deadline:i/1199,occupied:i%5/4,quota:i%7/6,reach:i%4/3,armor:i%3/2};
  assert.deepEqual(executar({dados}),player[name](dados));
  assert.ok(executar({dados:{...dados,deadline:2,busy:2}}).erro);
 }
 console.log(name,'1200 válidos e 1200 inválidos');
}
