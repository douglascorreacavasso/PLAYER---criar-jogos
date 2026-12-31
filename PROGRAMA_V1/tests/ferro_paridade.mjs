import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import path from 'node:path';
import player from '../web/engines/ferro.js';
const root=process.env.MOTRIZ_SRC||path.resolve(import.meta.dirname,'../../../MOTRIZ-R7');
for(const name of ['stride','duel']){
 const {executar}=await import(pathToFileURL(path.join(root,'motores','player-ferro-'+name,'1.0.0','motor.mjs')));
 for(let i=0;i<360;i++){
  const dados=name==='stride'?{cycle:i/37,pace:(i%11)/10,height:.8,offset:.07}:
    {dx:1,dz:Math.sin(i),range:1.4,yaw:i/40,arc:1.5,dash:i%7===0?1:0,energy:i%50,guard:i%20-1};
  const portable=a=>JSON.parse(JSON.stringify(a));
  assert.deepEqual(portable(executar({dados})),portable(player[name](dados)));
 }
 console.log(name,'360 cenários equivalentes');
}
