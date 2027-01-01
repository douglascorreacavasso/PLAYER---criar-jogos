import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import path from 'node:path';
import player from '../web/engines/margens.js';
const root=process.env.MOTRIZ_SRC||path.resolve(import.meta.dirname,'../../../MOTRIZ-R7');
for(const name of ['acting','blocking']){
 const {executar}=await import(pathToFileURL(path.join(root,'motores','player-margens-'+name,'1.0.0','motor.mjs')));
 for(let i=0;i<360;i++){
  const dados={time:i/29,actor:i%2,elapsed:i/96,active:Math.floor(i/2)%2,mood:i%7/3-1,stress:i%5/4,sound:i%6,phase:i%11/10};
  assert.deepEqual(executar({dados}),player[name](dados));
 }
 assert.ok(executar({dados:{}}).erro);
 console.log(name,'360 cenários equivalentes');
}
