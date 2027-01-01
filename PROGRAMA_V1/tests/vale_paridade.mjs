import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import path from 'node:path';
import player from '../web/engines/vale.js';
const root=process.env.MOTRIZ_SRC||path.resolve(import.meta.dirname,'../../../MOTRIZ-R7');
for(const name of ['faceField','tailoring']){
 const {executar}=await import(pathToFileURL(path.join(root,'motores','player-vale-'+name.toLowerCase(),'1.0.0','motor.mjs')));
 for(let i=0;i<1200;i++){
  const dados={blink:i%11/10,smile:i%5/4,strain:i%7/6,warp:i%3/2,weft:i%5/4,edge:i/1199,tension:i%21/20};
  assert.deepEqual(executar({dados}),player[name](dados));
  assert.ok(executar({dados:{...dados,edge:2,blink:2}}).erro);
 }
 console.log(name,'1200 válidos e 1200 inválidos');
}
