import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import path from 'node:path';
import player from '../web/engines/palco.js';
const root=process.env.MOTRIZ_SRC||path.resolve(import.meta.dirname,'../../../MOTRIZ-R7');
for(const name of ['consoleFit','feedbackBurst']){
 const {executar}=await import(pathToFileURL(path.join(root,'motores','player-palco-'+name,'1.0.0','motor.mjs')));
 for(let i=0;i<360;i++){
  const dados=name==='consoleFit'?{width:300+i*3,height:380+i,large:i%2,rgb:(i*89783)%16777216}:
   {phase:i/360,reduced:i%5===0?1:0,radius:40,load:(i%20)/20};
  const portable=a=>JSON.parse(JSON.stringify(a));
  assert.deepEqual(portable(executar({dados})),portable(player[name](dados)));
 }
 console.log(name,'360 cenários equivalentes');
}
