import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import path from 'node:path';
import player from '../web/engines/asa.js';
const root=process.env.MOTRIZ_SRC||path.resolve(import.meta.dirname,'../../../MOTRIZ-R7');
for(const name of ['sweep']){
 const {executar}=await import(pathToFileURL(path.join(root,'motores','player-asa-'+name,'1.0.0','motor.mjs')));
 for(let i=0;i<360;i++){
  const dados={x:i%51-25,y:i%31-15,vx:50-i%100,vy:i%17-8,r:i%19};
  const portable=a=>JSON.parse(JSON.stringify(a));
  assert.deepEqual(portable(executar({dados})),portable(player[name](dados)));
 }
 console.log(name,'360 cenários equivalentes');
}
