import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import path from 'node:path';
import player from '../web/engines/estuario.js';
const root=process.env.MOTRIZ_SRC||path.resolve(import.meta.dirname,'../../../MOTRIZ-R7');
for(const name of ['collarFit','portraitLight']){
 const {executar}=await import(pathToFileURL(path.join(root,'motores','player-estuario-'+name.toLowerCase(),'1.0.0','motor.mjs')));
 for(let i=0;i<1200;i++){
  const dados={build:i%11/10,front:i/1199,depth:i%5/4,ratio:i%7/6,contrast:i%3/2};
  assert.deepEqual(executar({dados}),player[name](dados));
  assert.ok(executar({dados:{...dados,build:2,depth:2}}).erro);
 }
 console.log(name,'1200 válidos e 1200 inválidos');
}
