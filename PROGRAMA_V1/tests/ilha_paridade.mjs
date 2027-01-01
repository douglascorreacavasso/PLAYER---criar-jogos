import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import path from 'node:path';
import player from '../web/engines/ilha.js';
const root=process.env.MOTRIZ_SRC||path.resolve(import.meta.dirname,'../../../MOTRIZ-R7');
for(const name of ['storm']){
 const {executar}=await import(pathToFileURL(path.join(root,'motores','player-ilha-'+name,'1.0.0','motor.mjs')));
 for(let i=0;i<360;i++){
  const dados={x:i%26,z:12-i%24,tick:i*6,delay:140,duration:1690,initial:27};
  const portable=a=>JSON.parse(JSON.stringify(a));
  assert.deepEqual(portable(executar({dados})),portable(player[name](dados)));
 }
 console.log(name,'360 cenários equivalentes');
}
