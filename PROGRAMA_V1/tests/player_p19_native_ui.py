from pathlib import Path
import json,hashlib,threading,mimetypes,urllib.parse,time,psutil,os
from http.server import BaseHTTPRequestHandler,ThreadingHTTPServer
from playwright.sync_api import sync_playwright
D=Path(__file__).resolve().parents[1];W=D/'web';P=Path('evidencias/player-ideias/parallel');P.mkdir(parents=True,exist_ok=True)
index=(W/'index.html').read_text(encoding='utf8')
assert index.count('<script src="engines/parallel_queue.js"></script>')==1
assets={'engines/parallel_queue.js','engines/parallel_worker.js','engines/parallel_client.js','parallel_jobs_mesa.js'};events=[];states={};exports={}
class H(BaseHTTPRequestHandler):
 def log_message(self,*a):pass
 def send(self,n,b,t):
  self.send_response(n);self.send_header('Content-Type',t);self.send_header('Content-Length',str(len(b)));self.send_header('Cache-Control','no-store');self.end_headers();self.wfile.write(b)
 def j(self,n,o):self.send(n,json.dumps(o).encode(),'application/json')
 def do_GET(self):
  p=urllib.parse.urlsplit(self.path).path
  if p in ('/','/index.html'):return self.send(200,index.encode(),'text/html; charset=utf-8')
  if p=='/fixture.html':return self.send(200,b'<script src="/engines/parallel_queue.js"></script><script src="/engines/parallel_client.js"></script><p>Fixture</p>','text/html')
  if p[1:] in assets:return self.send(200,(W/p[1:]).read_bytes(),'text/javascript; charset=utf-8')
  f=(W/p.lstrip('/')).resolve()
  if not f.is_relative_to(W.resolve()) or not f.is_file():return self.send(404,b'','text/plain')
  return self.send(200,f.read_bytes(),mimetypes.guess_type(f)[0] or 'application/octet-stream')
 def do_POST(self):
  n=int(self.headers.get('Content-Length','0'))
  if not 0<n<=2_000_000:return self.j(413,{})
  q=json.loads(self.rfile.read(n));events.append(self.path)
  if self.path=='/api/estado/ler':return self.j(200,{'estado':{'gep':False,'autosalvar':False,'pesquisaOnline':False,'som':False} if q.get('slot')=='config' else states.get(q.get('slot'))})
  if self.path=='/api/estado/gravar':states[q['slot']]=q['estado'];return self.j(200,{'ok':True})
  if self.path=='/api/player/projetos':return self.j(200,{'projetos':[]})
  if self.path=='/api/exportar':exports[q['caminho']]=q;return self.j(200,{'salvo':q['caminho']})
  return self.j(200,{})
class FixtureHTTP(ThreadingHTTPServer):request_queue_size=64;daemon_threads=True
server=FixtureHTTP(('127.0.0.1',0),H);th=threading.Thread(target=server.serve_forever,daemon=True);th.start();url=f'http://127.0.0.1:{server.server_port}'
stop=threading.Event();resource={'peak_rss_bytes':0,'peak_children':0,'samples':0,'per_pid_cpu':{}}
def monitor():
 parent=psutil.Process()
 while not stop.wait(.05):
  total=0;count=0
  for p in parent.children(recursive=True):
   try:r=p.memory_info().rss;c=p.cpu_times();total+=r;count+=1;resource['per_pid_cpu'][p.pid]=max(resource['per_pid_cpu'].get(p.pid,0),c.user+c.system)
   except (psutil.NoSuchProcess,psutil.AccessDenied):pass
  resource['peak_rss_bytes']=max(resource['peak_rss_bytes'],total);resource['peak_children']=max(resource['peak_children'],count);resource['samples']+=1
mt=threading.Thread(target=monitor,daemon=True);mt.start()
try:
 with sync_playwright() as pw:
  b=pw.chromium.launch(headless=True,args=['--disable-background-networking']);cx=b.new_context(viewport={'width':1680,'height':1050});cx.route('**/*',lambda r:r.continue_() if r.request.url.startswith(url+'/') else r.abort());page=cx.new_page();page.goto(url+'/fixture.html');errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  # Real workers, native source. No test-only sleeps or manufactured outputs for comparative runs.
  result=page.evaluate("""async()=>{const Q=PlayerParallelQueue;const A=(x,m)=>{if(!x)throw Error(m)},checks=[];const spec=[
    {type:'texture',units:[{kind:'stone',seed:771,size:128},{kind:'wood',seed:772,size:128},{kind:'metal',seed:773,size:128}],dependencies:[],lock:null,priority:5},
    {type:'item',units:[{primitive:'cube',subdivision:2,seed:781},{primitive:'sphere',subdivision:2,seed:782},{primitive:'cube',subdivision:1,seed:783}],dependencies:[],lock:null,priority:5},
    {type:'qa',units:[{length:28,tile:24,steps:900,variant:'open'},{length:37,tile:24,steps:900,variant:'open'},{length:45,tile:24,steps:900,variant:'open'}],dependencies:[],lock:null,priority:5}];
    function memory(){let s=null;return {read:()=>s,write:x=>{s=x}}}
    async function trial(n){const e=[],store=memory();let high=0,maxRam=0,q=new Q.Queue(store,PlayerParallelClient.runner(x=>e.push(x)),{caps:{cpu:n,ram:n*32,vram:0,workers:n,gpuSlots:0},onChange:(_,t)=>{high=Math.max(high,t.used.workers);maxRam=Math.max(maxRam,t.used.ram)}});for(const s of spec)await q.enqueue(s);A((await q.enqueue(spec[0])).duplicate,'dedup');const start=performance.now();let z=await q.start(),elapsed=performance.now()-start;A(!z.error,'run error '+z.error);A(z.snapshot.jobs.every(j=>j.state==='candidate'&&j.receipts.length===3),JSON.stringify(z.snapshot.jobs.map(j=>[j.spec.type,j.state,j.error,j.receipts.length])));await Q.verify(z.snapshot);let intervals=[];for(const a of e.filter(x=>x.kind==='actual_worker_start')){const end=e.find(x=>x.job===a.job&&x.index===a.index&&x.kind==='actual_worker_done');A(end,'missing finish');intervals.push({job:a.job,index:a.index,start:a.at,end:end.at})}const pts=intervals.flatMap(x=>[[x.start,1],[x.end,-1]]).sort((a,b)=>a[0]-b[0]||a[1]-b[1]);let active=0,observed=0;for(const [t,v] of pts){active+=v;observed=Math.max(observed,active)}return {elapsed,high,maxRam,observed,intervals,snapshot:z.snapshot}}
    const serial=await trial(1),parallel=await trial(3);A(serial.high===1&&parallel.high===3,'resource slot cap');A(serial.maxRam===32&&parallel.maxRam===96,'RAM reservation');const dig=x=>x.snapshot.jobs.map(j=>[j.id,j.receipts.map(r=>r.sha)]).sort();A(JSON.stringify(dig(serial))===JSON.stringify(dig(parallel)),'serial parallel outputs differ');checks.push('serial/parallel identical receipts; actual Worker intervals and declared quotas');
    let q,st=memory(),cut=null,requested=false;const s=spec[0];q=new Q.Queue(st,PlayerParallelClient.runner(),{onChange:(z)=>{const j=z.jobs[0];if(j?.state==='running'&&j.receipts.length===1&&!requested){requested=true;cut=structuredClone(z);queueMicrotask(()=>q.pause(j.id));}}});const k=(await q.enqueue(s)).id;await q.start();A(q.snapshot().jobs[0].state==='paused'&&q.snapshot().jobs[0].receipts.length>=1,'pause');const prior=q.snapshot().jobs[0].receipts.map(r=>r.sha);q.resume(k);await q.start();A(q.snapshot().jobs[0].state==='candidate','resume');A(prior.every((sha,i)=>q.snapshot().jobs[0].receipts[i].sha===sha),'pause data lost');checks.push('cooperative pause/resume at unit boundaries');
    const recover=memory();recover.write(Q.canonical(cut));const q2=new Q.Queue(recover,PlayerParallelClient.runner());await q2.load();A(q2.snapshot().jobs[0].state==='paused','crash checkpoint');q2.resume(k);await q2.start();A(JSON.stringify(q2.snapshot().jobs[0].receipts.map(r=>r.sha))===JSON.stringify(q.snapshot().jobs[0].receipts.map(r=>r.sha)),'recovery mismatch');checks.push('recovery no duplicated completed units');
    const corrupted=q2.snapshot();corrupted.jobs[0].receipts[0].output.base_metric+=.1;let denied=false;try{await q2.importCheckpoint(corrupted)}catch(_){denied=true}A(denied,'tamper');checks.push('tampered output digest rejected');
    const bad=new Q.Queue(memory(),async req=>({job:'wrong',lease:req.lease,index:req.index}));await bad.enqueue({...spec[2],units:[spec[2].units[0]]});await bad.start();A(bad.snapshot().jobs[0].state==='error'&&bad.snapshot().jobs[0].receipts.length===0,'cross worker');checks.push('cross-job response rejected');
    const locked=new Q.Queue(memory(),PlayerParallelClient.runner(),{caps:{cpu:3,ram:96,vram:0,workers:3,gpuSlots:0}});const l1=(await locked.enqueue({...spec[0],units:[spec[0].units[0]],lock:'fixture-save'})).id;const l2=(await locked.enqueue({...spec[0],units:[spec[0].units[1]],lock:'fixture-save'})).id;await locked.start();const ev=locked.snapshot().events;A(ev.findIndex(x=>x.kind==='candidate_review'&&x.job===l1)<ev.findIndex(x=>x.kind==='lease_reserved'&&x.job===l2),'exclusive lock');checks.push('exclusive save/clone lock serialization');
    const dep=new Q.Queue(memory(),PlayerParallelClient.runner());const a=(await dep.enqueue({...spec[1],units:[spec[1].units[0]]})).id;const d=(await dep.enqueue({...spec[2],units:[spec[2].units[0]],dependencies:[a]})).id;await dep.start();A(dep.snapshot().jobs.find(x=>x.id===d).state==='queued','dependency ran too early');let deniedInsert=false;try{dep.insertApproved(a)}catch(_){deniedInsert=true}A(deniedInsert,'insert unapproved');dep.decide(a,true);A(dep.insertApproved(a)&&!dep.insertApproved(a),'catalog dedup');await dep.start();A(dep.snapshot().jobs.find(x=>x.id===d).state==='candidate','dependency not released');checks.push('approval dependency and catalog insertion dedup');
    const negative=new Q.Queue(memory(),PlayerParallelClient.runner());await negative.enqueue({...spec[2],units:[{length:12,tile:24,steps:120,variant:'blocked'}]});await negative.start();A(negative.snapshot().jobs[0].state==='rejected','blocked gate');checks.push('native QA blocked fixture not approved');
    const quota=new Q.Queue({read:()=>null,write:()=>{throw Error('quota fixture')}},PlayerParallelClient.runner());let no=false;try{await quota.enqueue(spec[0])}catch(_){no=true}A(no&&quota.snapshot().jobs.length===0,'failed persistence mutated state');checks.push('persistence fail closed');
    let slot=null;const shared={read:()=>slot,write:(v,rev)=>{if((slot?JSON.parse(slot).revision:0)!==rev)throw Error('stale revision');slot=v}};const c1=new Q.Queue(shared,PlayerParallelClient.runner()),c2=new Q.Queue(shared,PlayerParallelClient.runner());await c1.load();await c2.load();await c1.enqueue(spec[0]);let stale=false;try{await c2.enqueue(spec[1])}catch(_){stale=true}A(stale&&JSON.parse(slot).jobs.length===1,'stale checkpoint overwrite');await c2.load();await c2.enqueue(spec[1]);A(JSON.parse(slot).jobs.length===2,'checkpoint refresh');checks.push('stale writer cannot overwrite verified checkpoint');
    let cancelQ,cancelledOnce=false,cancelEvents=[];cancelQ=new Q.Queue(memory(),PlayerParallelClient.runner(e=>{cancelEvents.push(e);if(e.kind==='actual_worker_start'&&!cancelledOnce){cancelledOnce=true;cancelQ.cancelRound()}}),{caps:{cpu:3,ram:96,vram:0,workers:3,gpuSlots:0}});for(const sp of spec)await cancelQ.enqueue(sp);const cutResult=await cancelQ.start();const committed=cutResult.snapshot.jobs.reduce((n,j)=>n+j.receipts.length,0);A(cutResult.cancelled===true&&committed>=1&&committed<=3&&cancelEvents.filter(e=>e.kind==='actual_worker_start').length===committed&&cutResult.snapshot.jobs.every(j=>j.state==='paused'),'actual worker drain');const cutSHAs=cutResult.snapshot.jobs.map(j=>j.receipts.map(r=>r.sha));for(const j of cancelQ.snapshot().jobs)cancelQ.resume(j.id);const recovered=await cancelQ.start();A(!recovered.error&&recovered.snapshot.jobs.every(j=>j.state==='candidate'&&j.receipts.length===3),'resume actual workers');A(cancelEvents.filter(e=>e.kind==='actual_worker_start').length===9,'no duplicate native work');A(JSON.stringify(dig({snapshot:recovered.snapshot}))===JSON.stringify(dig(parallel)),'native cancel/resume output changed');A(cutSHAs.every((rs,i)=>rs.every((x,j)=>x===recovered.snapshot.jobs[i].receipts[j].sha)),'committed receipt lost');checks.push('actual native workers cooperatively drain and replay only remaining units');
    return {checks,serial,parallel,cancel:{committed,started:cancelEvents.filter(e=>e.kind==='actual_worker_start').length},negative:negative.snapshot().jobs[0].receipts[0].output,proof_q:dep.snapshot()};}""")
  print(json.dumps({'checks':result['checks'],'serial_ms':result['serial']['elapsed'],'parallel_ms':result['parallel']['elapsed'],'actual_parallel_overlap':result['parallel']['observed']},ensure_ascii=False))
  (P/'worker-proof-raw.json').write_text(json.dumps(result,ensure_ascii=False),encoding='utf8')
  # Actual host UI case and native Baú receipt, no real app.
  pg=cx.new_page();pg.on('requestfailed',lambda r:print('REQUEST FAILED',r.url,r.failure));pg.on('dialog',lambda d:d.accept());pg.on('pageerror',lambda e:errors.append(str(e)));pg.goto(url+'/');pg.wait_for_function("window.App&&App.mesas.parallel_jobs&&document.querySelector('#bt-parallel_jobs')",timeout=30000)
  pg.evaluate("App.abrirProjeto({id:'fixture-P19',nome:'PLAYER · Execução simultânea',genero:'plataforma',dimensao:'2d',_rev:0},'parallel_jobs')")
  pg.get_by_text('Checkpoint por projeto carregado.',exact=False).wait_for(timeout=15000)
  pg.get_by_role('button',name='Adicionar lote sintético').click();pg.get_by_text('Lote sintético de três frentes registrado',exact=False).wait_for();pg.get_by_role('button',name='Adicionar lote sintético').click()
  pg.get_by_role('button',name='Executar filas').click()
  pg.get_by_text('Slots reservados 3/3',exact=False).wait_for(timeout=15000);pg.screenshot(path=str(P/'mesa-executando-real.png'))
  pg.get_by_text('Rodada concluída ou bloqueada',exact=False).wait_for(timeout=90000)
  assert pg.locator('article.cartao').count()==3
  pg.screenshot(path=str(P/'mesa-3-frentes.png'));card=pg.locator('article.cartao').filter(has_text='Itens · Candidato para revisão');card.get_by_role('button',name='Aprovar candidato').click();card=pg.locator('article.cartao').filter(has_text='Itens · Aprovado manualmente');card.get_by_role('button',name='Guardar item aprovado no Baú').click();pg.get_by_text('Baú confirmou o recibo',exact=False).wait_for(timeout=30000)
  assert any(x['tipo']=='MeshCandidateP19' for x in states['bau']['itens'])
  count_before=sum(x['tipo']=='MeshCandidateP19' for x in states['bau']['itens']);card=pg.locator('article.cartao').filter(has_text='Aprovado manualmente')
  card.get_by_role('button',name='Guardar item aprovado no Baú').click();pg.get_by_text('Item já confirmado no Baú.',exact=False).wait_for()
  assert sum(x['tipo']=='MeshCandidateP19' for x in states['bau']['itens'])==count_before

  pg.get_by_role('button',name='Exportar checkpoint').click();pg.get_by_text('Checkpoint exportado',exact=False).wait_for();assert len(exports)==1
  checkpoint=json.loads(next(iter(exports.values()))['texto']);assert len(checkpoint['catalog'])==1 and len(checkpoint['jobs'])==3
  pg.screenshot(path=str(P/'mesa-catalogo-aprovado.png'))
  pg.reload();pg.wait_for_function("window.App&&App.mesas.parallel_jobs&&document.querySelector('#bt-parallel_jobs')");pg.evaluate("App.abrirProjeto({id:'fixture-P19',nome:'PLAYER · Execução simultânea',genero:'plataforma',dimensao:'2d',_rev:0},'parallel_jobs')");pg.get_by_text('Catálogo candidato: 1 item(ns) com recibo',exact=False).wait_for(timeout=20000)
  assert not errors,errors;assert '/api/gep' not in events;assert '/api/player/projeto/salvar' not in events
  result['checks']+=['actual native App.mesa three completed candidates','human approval and native Baú fixture acknowledged','checkpoint export and no project/learning writes','checkpoint persisted across actual same-origin UI reload','zero JS errors','second native Baú click idempotent']
  result['ui']={'catalog':checkpoint['catalog'],'events':events}
  result['resource_scope']='psutil samples RSS and cumulative CPU time of Playwright driver plus generated Edge child processes only, not resident user browser; scheduler RAM slots declared, no OS-level enforcement'
  # compact proof: omit raw PNG and OBJ from comparative receipts; retain output SHA and metrics; actual approved fixture exported independently.
  (P/'checkpoint-fixture.json').write_text(json.dumps(checkpoint,ensure_ascii=False),encoding='utf8')
  for x in ['serial','parallel']:
   for j in result[x]['snapshot']['jobs']:
    for r in j['receipts']:
     o=r['output'];o.pop('png',None);o.pop('obj',None);o.pop('mesh',None)
  for j in result['proof_q']['jobs']:
   for r in j['receipts']:r['output'].pop('obj',None);r['output'].pop('mesh',None)
  b.close()
finally:
 stop.set();mt.join(2);server.shutdown();server.server_close();th.join(3)
result['resource_measurement']={'peak_rss_bytes':resource['peak_rss_bytes'],'peak_children':resource['peak_children'],'samples':resource['samples'],'cumulative_observed_cpu_seconds':sum(resource['per_pid_cpu'].values())}
(P/'report.json').write_text(json.dumps(result,ensure_ascii=False,indent=2),encoding='utf8')
print(json.dumps({'passed':len(result['checks']),'resource':result['resource_measurement'],'serial_ms':result['serial']['elapsed'],'parallel_ms':result['parallel']['elapsed'],'actual_overlap':result['parallel']['observed']},ensure_ascii=False))

