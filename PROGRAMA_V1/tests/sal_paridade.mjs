import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import path from 'node:path';
import player from '../web/engines/sal.js';
const root=process.env.MOTRIZ_SRC||path.resolve(import.meta.dirname,'../../../MOTRIZ-R7');
for(const name of ['mask3d','duelPose']){
 const {executar}=await import(pathToFileURL(path.join(root,'motores','player-sal-'+name.toLowerCase(),'1.0.0','motor.mjs')));
 for(let i=0;i<600;i++){
  const dados={blink:i%11/10,focus:i%7/6,pain:i%13/12,joy:i%3/2,guard:i%2,phase:i/599};
  assert.deepEqual(executar({dados}),player[name](dados));
  assert.ok(executar({dados:{...dados,pain:2}}).erro);
 }
 console.log(name,'600 válidos e 600 inválidos');
}
