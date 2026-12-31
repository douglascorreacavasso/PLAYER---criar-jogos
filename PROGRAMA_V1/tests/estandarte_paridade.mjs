import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import path from 'node:path';
import player from '../web/engines/estandarte.js';
const root=process.env.MOTRIZ_SRC||path.resolve(import.meta.dirname,'../../../MOTRIZ-R7');
for(const name of ['patina','banner']){
 const {executar}=await import(pathToFileURL(path.join(root,'motores','player-estandarte-'+name,'1.0.0','motor.mjs')));
 for(let i=0;i<360;i++){
  const unit=j=>({x:j%6,y:(j+i)%6,role:(i+j)%4,hp:1+(i+j)%100,max:100,atk:j+12});
  const dados=name==='patina'?{pixels:Array.from({length:64},(_,j)=>(i*j+35)%256),width:8,strength:i%8,base:(i%10)/10}:
   {self:unit(0),allies:[unit(0),unit(2),unit(3)],foes:[unit(4),unit(5)],defense:i%7};
  const portable=a=>JSON.parse(JSON.stringify(a));
  assert.deepEqual(portable(executar({dados})),portable(player[name](dados)));
 }
 console.log(name,'360 cenários equivalentes');
}
