import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import path from 'node:path';
import player from '../web/engines/resgate.js';
const root=process.env.MOTRIZ_SRC||path.resolve(import.meta.dirname,'../../../MOTRIZ-R7');
for(const name of ['horizon','harbor']){
 const {executar}=await import(pathToFileURL(path.join(root,'motores','player-resgate-'+name,'1.0.0','motor.mjs')));
 for(let i=0;i<360;i++){
  const dados=name==='horizon'?{x:0,z:0,yaw:i*Math.PI/180,range:45,walls:[[2,-5,2,2],[-4,4,1,1]],targets:[[0,-8,1],[5,0,1],[-5,3,1]]}:
   {bag:[[i%7,100],[3,100]],capacity:8,health:i%5,remaining:10-i%13,inside:i%3!==0,damage:i%7===0,ready:i%11!==0,hold:i%2?1.99:0,dt:1/30};
  assert.deepEqual(executar({dados}),player[name](dados));
 }
 console.log(name,'360 cenários equivalentes');
}
