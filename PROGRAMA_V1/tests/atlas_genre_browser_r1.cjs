'use strict';
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),cp=require('node:child_process'),assert=require('node:assert/strict');
const crypto=require('node:crypto');
const stage=path.resolve(__dirname,'..'),base=path.resolve(process.argv[2]||path.join(stage,'web')),edge=process.argv[3],profile=path.join(stage,'qa-profile-'+Date.now());
const allowedNew=new Set(['/oficina.html','/atlas_genre_rules_r1.html','/atlas_genre_rules_r1_ui.js','/engines/atlas_genre_rules_r1.js']);
const allowedBase=new Set(['/data/atlas_index.js','/atlas_local/lote/status.js','/engines/palco.css','/engines/palco.js','/engines/palco_ui.js']);
const selected=(p)=>{const staged=path.join(stage,'web',p.slice(1));return fs.existsSync(staged)?staged:path.join(base,p.slice(1))};
const baseIndexRaw=fs.readFileSync(selected('/data/atlas_index.js'),'utf8');
const baseAtlas=JSON.parse(baseIndexRaw.slice(baseIndexRaw.indexOf('{')).trim().replace(/;$/,''));
const overlay=require('../web/engines/atlas_genre_rules_r1.js').overlayAtlas(baseAtlas);
const expectedOwn=Object.values(overlay).filter(x=>x.prototipos?.length).length;
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.jpg':'image/jpeg','.png':'image/png'};
let external=[],errors=[],requests=[],runs=[],screens=[],debug=[],child,ws,server;
const wait=ms=>new Promise(r=>setTimeout(r,ms));
function safeServer(req,res){
 let u;try{u=new URL(req.url,'http://127.0.0.1/')}catch{res.writeHead(400).end();return}
 let p=u.pathname;if(p==='/favicon.ico'){res.writeHead(204).end();return}if(!/^\/[a-zA-Z0-9_.\/-]+$/.test(p)||p.includes('..')||p.includes('\\')){res.writeHead(404).end();return}
 let f;if(allowedNew.has(p))f=path.join(stage,'web',p.slice(1));else if(allowedBase.has(p)||/^\/atlas_local\/lote\/[A-Z0-9.\-]+-0\.jpg$/.test(p))f=selected(p);else {res.writeHead(404).end();return}
 try{const b=fs.readFileSync(f);res.writeHead(200,{'Content-Type':mime[path.extname(f)]||'application/octet-stream','Cache-Control':'no-store','Content-Security-Policy':"default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; object-src 'none'"});res.end(b)}catch{res.writeHead(404).end()}
}
async function main(){
 fs.mkdirSync(path.join(stage,'evidence'),{recursive:true});
 if(fs.existsSync(profile))throw Error('QA folder already exists; do not reuse');
 fs.mkdirSync(profile,{recursive:true});
 server=http.createServer(safeServer);await new Promise((r,j)=>{server.once('error',j);server.listen(0,'127.0.0.1',r)});
 const origin='http://127.0.0.1:'+server.address().port;
 child=cp.spawn(edge,['--headless=new','--disable-gpu','--no-first-run','--disable-background-networking','--disable-extensions','--disable-sync','--disable-component-update','--disable-default-apps','--disable-features=Translate,EdgeShoppingAssistant','--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1, EXCLUDE localhost','--no-proxy-server','--remote-debugging-port=0','--remote-debugging-address=127.0.0.1','--user-data-dir='+profile,'--window-size=1300,920','about:blank'],{windowsHide:true,stdio:'ignore'});
 let port;for(let i=0;i<200;i++){try{port=Number(fs.readFileSync(path.join(profile,'DevToolsActivePort'),'utf8').split(/\r?\n/)[0]);if(port)break}catch{};if(child.exitCode!==null)throw Error('Edge terminou antes do QA '+child.exitCode);await wait(100)}
 if(!port)throw Error('Edge DevTools not ready');
 const tabs=await (await fetch('http://127.0.0.1:'+port+'/json/list')).json(),tab=tabs.find(x=>x.type==='page'&&x.url==='about:blank')||tabs.find(x=>x.type==='page');assert(tab);
 ws=new WebSocket(tab.webSocketDebuggerUrl);await new Promise((r,j)=>{ws.addEventListener('open',r,{once:true});ws.addEventListener('error',j,{once:true})});
 let seq=0,pending=new Map();
 function call(method,params={}){return new Promise((resolve,reject)=>{const id=++seq;const timer=setTimeout(()=>{pending.delete(id);reject(Error('CDP timeout '+method))},12000);pending.set(id,{resolve,reject,timer});ws.send(JSON.stringify({id,method,params}))})}
 ws.addEventListener('message',e=>{const m=JSON.parse(e.data);if(m.id&&pending.has(m.id)){const p=pending.get(m.id);clearTimeout(p.timer);pending.delete(m.id);if(m.error)p.reject(Error(JSON.stringify(m.error)));else p.resolve(m.result);return}
 if(m.method==='Network.loadingFailed')debug.push(m.params); if(m.method==='Log.entryAdded')debug.push(m.params.entry); if(m.method==='Runtime.exceptionThrown')errors.push(m.params.exceptionDetails?.exception?.description||m.params.exceptionDetails?.text||'exception');
 if(m.method==='Network.requestWillBeSent'){const url=m.params.request.url;requests.push(url.startsWith('data:')?'data:[redacted]':url);}
 if(m.method==='Fetch.requestPaused'){
  const url=m.params.request.url;const ok=url.startsWith(origin+'/')||url.startsWith('data:')||url==='about:blank';
  if(!ok)external.push(url);
  call(ok?'Fetch.continueRequest':'Fetch.failRequest',ok?{requestId:m.params.requestId}:{requestId:m.params.requestId,errorReason:'BlockedByClient'}).catch(e=>errors.push(String(e)));
 }
 });
 await call('Log.enable');await call('Page.enable');await call('Runtime.enable');await call('Network.enable');await call('Fetch.enable',{patterns:[{urlPattern:'*',requestStage:'Request'}]});
 await call('Emulation.setDeviceMetricsOverride',{width:1280,height:900,deviceScaleFactor:1,mobile:false});
 async function ev(expression){const r=await call('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true,userGesture:true});if(r.exceptionDetails)throw Error(r.exceptionDetails.exception?.description||r.exceptionDetails.text);return r.result.value}
 async function waitFor(expression,label){for(let n=0;n<100;n++){try{if(await ev(expression))return}catch{}await wait(65)}debug.push(await ev('({url:location.href,text:document.body?.innerText?.slice(0,1500),html:document.documentElement?.outerHTML?.slice(0,1200),script:typeof PlayerGenreRules,idx:typeof ATLAS_INDEX})'));throw Error('wait: '+label)}
 async function go(url){await call('Page.navigate',{url:origin+url});await waitFor('document.readyState==="complete"','page');}
 async function route(id,v){await go('/oficina.html');await waitFor('document.querySelector("main article")!==null','native Atlas loaded');
   const summary=await ev('document.querySelector("#summary").textContent');assert(summary.includes(expectedOwn+' fichas'),'Unexpected staged Atlas count: '+summary);
   const old=await ev('[...document.querySelectorAll("main article a")].some(a=>a.getAttribute("href")==="inspirados.html#rosacea")');assert(old,'legacy route absent');
   if(baseAtlas['WEB-010']?.prototipos?.length){const vigil=await ev('[...document.querySelectorAll("main article a")].some(a=>a.getAttribute("href")==="vigilia.html#WEB-010/0")');assert(vigil,'WEB-010 route from newer Atlas missing');}
   await ev('(()=>{const x=document.querySelector("input");x.value='+JSON.stringify(id)+';x.dispatchEvent(new Event("input",{bubbles:true}));return document.querySelector("strong").textContent})()');
   const sel='main article a[href="atlas_genre_rules_r1.html#'+id+'/'+v+'"]';
   const exists=await ev('!!document.querySelector('+JSON.stringify(sel)+')');assert(exists,'route missing '+id+'/'+v);
   await ev('document.querySelector('+JSON.stringify(sel)+').click()');await waitFor('document.getElementById("board")?.dataset.status==="running"','prototype');
   assert.equal(await ev('location.hash'),'#'+id+'/'+v);
   return summary;
 }
 async function click(k){await ev('(()=>{const x=document.querySelector("[data-test='+k+']");if(!x||x.disabled)throw Error("missing or disabled "+'+JSON.stringify(k)+');x.click();return true})()')}
 async function shot(name){let r=await call('Page.captureScreenshot',{format:'png',captureBeyondViewport:false});const file=path.join(stage,'evidence',name+'.png');fs.writeFileSync(file,Buffer.from(r.data,'base64'));screens.push({name:name+'.png',sha256:crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex')})}
 async function city(v){const summary=await route('WEB-014',v);const big=v!==0;
  const plan={road:big?[13,14,15,16]:[13,14,15],home:big?[7,8,9]:[7,8],work:big?[19,20,21]:[19,20],service:big?[10,22]:[21]};
  for(const [type,t] of Object.entries(plan)){await click('tool-'+type);for(const i of t)await click('cell-'+i)}
  for(let n=0;n<21;n++){if(await ev('document.querySelector("#board").dataset.status')!=='running')break;await click('turn')}
  assert.equal(await ev('document.querySelector("#board").dataset.status'),'won');
  runs.push({genre:'WEB-014',variant:v,status:'won',summary,metrics:await ev('document.querySelector("#metrics").innerText')});
  if(v===1)await shot('PLAYER-Regras-Cidade-real');
 }
 async function factory(v){const summary=await route('WEB-016',v);
  const edges=v===0?['source-p1','p1-target']:['source-p1','source-p2','p1-target','p2-target'];
  for(const e of edges)await click('link-'+e);if(v>0){await click('upgrade-source-p1');await click('upgrade-source-p2')}
  for(let n=0;n<24;n++){if(await ev('document.querySelector("#board").dataset.status')!=='running')break;await click('turn')}
  assert.equal(await ev('document.querySelector("#board").dataset.status'),'won');
  runs.push({genre:'WEB-016',variant:v,status:'won',summary,metrics:await ev('document.querySelector("#metrics").innerText')});
  if(v===2)await shot('PLAYER-Regras-Automacao-real');
 }
 async function rhythm(v){const summary=await route('WEB-028',v);
  const notes=await ev('PlayerGenreRules.create("WEB-028",'+v+').view()');assert(notes.notes.length>=12);
  if(v===0||v===1||v===2){
   await ev('(()=>{const plan=PlayerGenreRules.create("WEB-028",'+v+').view();const events=plan.notes.flatMap(n=>[{down:true,lane:n.lane,t:n.at},{down:false,lane:n.lane,t:(n.end||n.at)+18}]).sort((a,b)=>a.t-b.t);document.querySelector("[data-test=start]").click();for(const e of events)setTimeout(()=>document.dispatchEvent(new KeyboardEvent(e.down?"keydown":"keyup",{key:"askl"[e.lane],bubbles:true})),e.t);return true})()');
   if(v===2){await wait(500);await shot('PLAYER-Regras-Ritmo-real')}
   await wait(notes.duration+200);await waitFor('document.querySelector("#board").dataset.status!=="running"','real rhythm end');
   assert.equal(await ev('document.querySelector("#board").dataset.status'),'won');
   runs.push({genre:'WEB-028',variant:v,status:'won',summary,metrics:await ev('document.querySelector("#metrics").innerText'),clock:'real performance.now + elapsed keyboard events; no audio'});
  }
 }
 for(let v=0;v<3;v++)await city(v);
 for(let v=0;v<3;v++)await factory(v);
 for(let v=0;v<3;v++)await rhythm(v);
 await call('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:true});
 await go('/atlas_genre_rules_r1.html#WEB-016/1');await waitFor('document.getElementById("board")?.dataset.status==="running"','mobile route');
 const sizes=await ev('({viewport:innerWidth,document:document.documentElement.scrollWidth})');assert(sizes.document<=sizes.viewport+1,'horizontal overflow');
 await shot('PLAYER-Regras-Mobile-real');
 await wait(200);assert.equal(external.length,0);assert.equal(errors.length,0);
 const output={result:'PASS',engine:'Microsoft Edge Chromium real',browserUserProfile:'discardable',cases:runs,oldAtlasRoutePreserved:true,mobile:sizes,screens,network:{total:requests.length,externalRequestsBlocked:external,exceptions:errors},time:new Date().toISOString()};
 fs.writeFileSync(path.join(stage,'evidence','browser-native.json'),JSON.stringify(output,null,2),'utf8');console.log(JSON.stringify({result:output.result,cases:runs.map(x=>({genre:x.genre,variant:x.variant,status:x.status,metrics:x.metrics})),screens,network:output.network,mobile:sizes},null,2));
 // Close only the Edge launched through this private CDP session.
 try{await call('Browser.close')}catch{};if(ws)ws.close();
}
main().catch(e=>{const bad={result:'FAIL',message:e.stack,external,errors,runs,screens,requests,debug};fs.writeFileSync(path.join(stage,'evidence','browser-native-failed.json'),JSON.stringify(bad,null,2));console.error(e.stack);process.exitCode=1}).finally(()=>{try{ws?.close()}catch{};try{server?.close()}catch{};if(child&&!child.killed&&child.exitCode===null)child.kill();});



