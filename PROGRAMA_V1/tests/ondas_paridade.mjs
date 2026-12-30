import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import path from 'node:path';
import player from '../web/engines/ondas.js';
const root=process.env.MOTRIZ_SRC||path.resolve(import.meta.dirname,'../../../MOTRIZ-R7');
for(const name of ['aegis','lighthouse']){
 const {executar}=await import(pathToFileURL(path.join(root,'motores','player-ondas-'+name,'1.0.0','motor.mjs')));
 for(let i=0;i<180;i++){
  const dados={x:295+i,y:400,dx:3,dy:-2,r:4,range:90,phase:i%3,life:1+i%5,charge:i%101,immune:i%2===0,
   shots:Array.from({length:35},(_,j)=>({x:j*17,y:370+35*Math.sin(j+i),dx:8,dy:i%50,r:5,used:j%3===0}))};
  assert.deepEqual(executar({dados}),player[name](dados));
 }
 console.log(name,'180 cenários equivalentes');
}
