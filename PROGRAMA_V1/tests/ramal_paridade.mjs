import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import path from 'node:path';
import player from '../web/engines/ramal.js';
const root=process.env.MOTRIZ_SRC||path.resolve(import.meta.dirname,'../../../MOTRIZ-R7');
for(const name of ['performancepose','consequence']){
 const {executar}=await import(pathToFileURL(path.join(root,'motores','player-ramal-'+name,'1.0.0','motor.mjs')));
 for(let i=0;i<360;i++){
  const dados=name==='performancepose'?{time:i/29,actor:i%3,elapsed:i/48,units:50,mood:(i%3)-1}:
   {trust:i%7-3,delta:i%4-2,mask:i%4,add:i%3,threshold:2,need:3};
  const portable=a=>JSON.parse(JSON.stringify(a));
  assert.deepEqual(portable(executar({dados})),portable(player[name==="performancepose"?"performancePose":name](dados)));
 }
 console.log(name,'360 cenários equivalentes');
}
