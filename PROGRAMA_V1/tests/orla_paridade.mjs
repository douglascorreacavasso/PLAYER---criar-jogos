import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import path from 'node:path';
import player from '../web/engines/orla.js';
const root=process.env.MOTRIZ_SRC||path.resolve(import.meta.dirname,'../../../MOTRIZ-R7');
for(const name of ['relief9','acting9']){
 const {executar}=await import(pathToFileURL(path.join(root,'motores','player-orla-'+name.toLowerCase(),'1.0.0','motor.mjs')));
 for(let i=0;i<600;i++){
  const dados={blink:i%11/10,effort:i%7/6,grain:i%13/12,flush:i%3/2,fiber:i%5/4,worry:i%17/16,phase:i/599};
  assert.deepEqual(executar({dados}),player[name](dados));
  assert.ok(executar({dados:{...dados,grain:2,blink:2}}).erro);
 }
 console.log(name,'600 válidos e 600 inválidos');
}
