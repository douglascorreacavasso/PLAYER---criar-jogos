// Node 22+. Default bind is loopback. LAN mode is opt-in.
const http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const {randomUUID}=require('node:crypto'),game=require('./web/engines/boreal');
const files=new Set(['vigilia.html','vigilia.js','vendor/three.min.js','data/memoria_vigilia.js',
 ...'palco.js palco.css palco_ui.js ramal.js cais.js margens.js player_rig.js sal.js orla.js vigilia.js boreal.js boreal_face.js boreal_stage.js'.split(' ').map(f=>'engines/'+f)]);
const seats=new Map();
let state=game.create(0),count=0;
function publish(){
 for(const [token,c] of seats)c.res.write('data: '+JSON.stringify({state,token,id:c.id,players:seats.size})+'\n\n');
}
const server=http.createServer((req,res)=>{
 if(req.url==='/'){res.writeHead(302,{Location:'/vigilia.html?dupla'});return res.end()}
 const url=req.url.split('?')[0].slice(1)||'vigilia.html';
 const end=(code,text='')=>{res.writeHead(code);res.end(text)};
 res.setHeader('Cache-Control','no-store');
 if(req.headers.origin&&req.headers.origin!=='http://'+req.headers.host)return end(403);
 if(req.method==='GET'&&files.has(url)){
  res.setHeader('Content-Type',({'html':'text/html','css':'text/css','js':'text/javascript'})[url.split('.').pop()]+'; charset=utf-8');
  return fs.createReadStream(path.join(__dirname,'web',url)).on('error',()=>end(404)).pipe(res);
 }
 if(req.method==='GET'&&url==='events'){
  res.writeHead(200,{'Content-Type':'text/event-stream'});
  if(seats.size>=2)return res.end('data: {"full":true}\n\n');
  const token=randomUUID(),id=Array.from(seats.values()).some(c=>!c.id)?1:0;
  seats.set(token,{res,id});publish();
  res.on('close',()=>{
   seats.delete(token);
   if(!seats.size)state=game.create(0);
   else if(state.state==='live')state.state='paused';
   publish();
  });return;
 }
 const client=seats.get(req.headers['x-seat']);
 if(req.method!=='POST'||!client||!/^action\/[0-8]$/.test(url))return end(403);
 const n=Number(url.at(-1));
 if(n<5)game.command(state,client.id,n);
 if(n===5&&seats.size===2&&['ready','paused'].includes(state.state))state.state='live';
 if(n>=6&&client.id===0)state=game.create(n-6);
 publish();end(204);
});
const timer=setInterval(()=>{
 if(state.state!=='live')return;
 game.tick(state,1/60,false);if(++count%3===0||state.state!=='live')publish();
},1000/60);
server.on('close',()=>clearInterval(timer));
server.listen(Number(process.env.PORT||8791),process.argv.includes('--lan')?'0.0.0.0':'127.0.0.1',()=>console.log('Vigília · http://127.0.0.1:'+server.address().port));
