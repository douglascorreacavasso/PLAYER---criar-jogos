import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import path from 'node:path';
import player from '../web/engines/cronicas.js';
const root=process.env.MOTRIZ_SRC||path.resolve(import.meta.dirname,'../../../MOTRIZ-R7');
for(const name of ['prism','verdict']){
 const {executar}=await import(pathToFileURL(path.join(root,'motores','player-cronicas-'+name,'1.0.0','motor.mjs')));
 for(let i=0;i<180;i++){
  const dados=name==='prism'?{width:8,rgb:Array.from({length:64},(_,j)=>[i,(i*j)%256,(i+j)%256])}:
   {times:[7,i+10,2,6],claim:[0,2],mode:i%3,order:[[2,0],[2,3,0,1],[0,1,3,2],[1,3]][i%4],required:[0,2],answer:Math.floor(i/3)%3,correct:0};
  assert.deepEqual(executar({dados}),player[name](dados));
 }
 console.log(name,'180 cenários equivalentes');
}
