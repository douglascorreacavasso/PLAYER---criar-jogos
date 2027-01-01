import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import path from 'node:path';
import player from '../web/engines/mare.js';
const root=process.env.MOTRIZ_SRC||path.resolve(import.meta.dirname,'../../../MOTRIZ-R7');
for(const name of ['guide','discovery']){
 const {executar}=await import(pathToFileURL(path.join(root,'motores','player-mare-'+name,'1.0.0','motor.mjs')));
 for(let i=0;i<360;i++){
  const dados=name==='guide'?{state:i%64,needs:[0,0,1,2,4,24],goal:63,requests:i%4}:{state:i%64,bit:1<<(i%6),need:(i*3)%32};
  const portable=a=>JSON.parse(JSON.stringify(a));
  assert.deepEqual(portable(executar({dados})),portable(player[name](dados)));
 }
 console.log(name,'360 cenários equivalentes');
}
