import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import path from 'node:path';
import player from '../web/engines/revisao.js';
const root=process.env.MOTRIZ_SRC||path.resolve(import.meta.dirname,'../../../MOTRIZ-R7');
for(const name of ['mouthAction','fieldAction']){
 const {executar}=await import(pathToFileURL(path.join(root,'motores','player-revisao-'+name.toLowerCase(),'1.0.0','motor.mjs')));
 for(let i=0;i<1200;i++){
  const dados={side:i%11/10,phase:i/1199,strike:i%5/4,opening:i%7/6,contrast:i%3/2};
  assert.deepEqual(executar({dados}),player[name](dados));
  assert.ok(executar({dados:{...dados,phase:2}}).erro);
 }
 console.log(name,'1200 válidos e 1200 inválidos');
}
