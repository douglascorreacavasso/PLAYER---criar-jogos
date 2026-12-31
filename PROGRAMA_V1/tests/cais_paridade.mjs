import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import path from 'node:path';
import player from '../web/engines/cais.js';
const root=process.env.MOTRIZ_SRC||path.resolve(import.meta.dirname,'../../../MOTRIZ-R7');
for(const name of ['textile','boxing']){
 const {executar}=await import(pathToFileURL(path.join(root,'motores','player-cais-'+name,'1.0.0','motor.mjs')));
 for(let i=0;i<360;i++){
  const dados=name==='textile'?{x:i%32,y:i>>3,base:.81}:
   {prev:.2,target:i%2,seconds:i/360,rate:19,tick:i%38,wind:16,recover:22};
  const portable=a=>JSON.parse(JSON.stringify(a));
  assert.deepEqual(portable(executar({dados})),portable(player[name](dados)));
 }
 console.log(name,'360 cenários equivalentes');
}
