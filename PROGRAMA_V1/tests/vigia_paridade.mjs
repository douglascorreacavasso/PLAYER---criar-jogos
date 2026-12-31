import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import path from 'node:path';
import player from '../web/engines/vigia.js';
const root=process.env.MOTRIZ_SRC||path.resolve(import.meta.dirname,'../../../MOTRIZ-R7');
for(const name of ['sentry','tracker']){
 const {executar}=await import(pathToFileURL(path.join(root,'motores','player-vigia-'+name,'1.0.0','motor.mjs')));
 for(let i=0;i<180;i++){
  const dados={map:['......','..#.##','....#.','......'],from:6,to:[0,1,2,3,4,5,7,9,12,13,14,15,17,18,19,20,21,22,23][i%19],face:[[1,0],[0,1],[-1,0],[0,-1]][i%4],range:3+i%4,alert:i%100,noise:i%8,hidden:i%7===0,last:14,memory:i%4,post:18};
  assert.deepEqual(executar({dados}),player[name](dados));
 }
 console.log(name,'180 cenários equivalentes');
}
