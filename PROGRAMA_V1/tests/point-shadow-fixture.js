(function(root){
'use strict';
const C=typeof module!=='undefined'?require('./candidate/project.js'):root.SGCore;
function build(){
 const p=C.blank('Galeria noturna: lanterna móvel');
 p.area=12;p.genre='aventura';p.camera='orbit';p.environment={biome:'flat',sky:'#121923',ground:'#747e80',light:.12,fog:0,sunDirection:[.4,1,.6],lights:[{id:'lamp',name:'Lanterna óptica',position:[-2.8,1.45,0.25],color:'#ffc581',intensity:7.2,range:10,enabled:true,attachment:{entityId:'visitor',localOffset:[0,1.45,.25]}}]};
 p.render={style:'realistic',quality:'low',level:5,settings:{shadowStrength:0,exposure:1}};
 const e=(id,v)=>C.entity(id,v);
 p.entities=[
 e('visitor',{name:'Visitante',role:'character',body:'kinematic',position:[-2.8,0,0],size:[.45,1.25,.45],color:'#637b8d'}),
 e('partition',{name:'Divisória opaca',position:[0,0,0],size:[.30,1.55,2.3],color:'#57626a'}),
 e('wood-wall',{position:[-2.7,0,-2.5],size:[4,2.3,.25],color:'#b28e62',surface:{kind:'wood',asset:'Planks011',roughness:.55,metallic:0,scale:3}}),
 e('stone-wall',{position:[2.7,0,-2.5],size:[4,2.3,.25],color:'#a3a7ae',surface:{kind:'stone',asset:'Rock030',roughness:.7,metallic:0,scale:3}}),
 e('metal-study',{position:[2.1,0,-1.15],shape:'sphere',size:[1.2,1.2,1.2],color:'#c3b6a0',surface:{kind:'metal',asset:'PaintedMetal015',roughness:.24,metallic:.85,scale:3}}),
 e('wood-study',{position:[-2.2,0,-1.2],shape:'sphere',size:[1.1,1.1,1.1],color:'#a48665',surface:{kind:'wood',asset:'Planks011',roughness:.6,metallic:0,scale:3}})
 ];
 p.actors=[{id:'visitor',kind:'player',speed:3,initial:'idle',home:[-2.8,0,0],route:[[-2.8,0,0]],rules:[]}];
 return C.validate(p);
}
function advance(s,R){for(const [x,z,seconds] of [[0,1,.95],[1,0,1.85],[0,-1,.95]])for(let i=0;i<Math.round(seconds*120);i++)R.step(s,1/120,{x,z});return s;}
const view={yaw:0,pitch:.75,zoom:1,solo:null,target:[0,.4,-.1],distance:9.3,dynamic:true};
const api={build,advance,view};
if(typeof module!=='undefined')module.exports=api;else root.LampFixture=api;
})(globalThis);
