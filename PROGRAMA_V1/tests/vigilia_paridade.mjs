import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import path from 'node:path';
import player from '../web/engines/vigilia.js';
const root=process.env.MOTRIZ_SRC||path.resolve(import.meta.dirname,'../../../MOTRIZ-R7');
for(const name of ['mimic','partyPlan']){
 const {executar}=await import(pathToFileURL(path.join(root,'motores','player-vigilia-'+name.toLowerCase(),'1.0.0','motor.mjs')));
 for(let i=0;i<900;i++){
  const dados={blink:i%11/10,alarm:i%5/4,pain:i%7/6,joy:i%3/2,energy:i%5/4,progress:i/899,ally:i%21/20,danger:i%2};
  assert.deepEqual(executar({dados}),player[name](dados));
  assert.ok(executar({dados:{...dados,ally:2,blink:2}}).erro);
 }
 console.log(name,'900 válidos e 900 inválidos');
}
