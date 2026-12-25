import pathlib,os,subprocess,time,json,urllib.request,urllib.error,hashlib,sqlite3,shutil,statistics
root=pathlib.Path(__file__).resolve().parent;src=root/'dist'/'PLAYER-LEARNING-QA';app=root/'guard-benchmark-r461';assert not app.exists();shutil.copytree(src,app)
profile=app/'profile';exe=app/'PLAYER-LEARNING-QA.exe'
def server(tag):
 ready=profile/'ready.json';stop=profile/'stop.flag'
 for f in (ready,stop):
  if f.exists():f.rename(f.with_name(f.name+'.'+tag))
 env={**os.environ,'PLAYER_DATA_DIR':str(profile),'PLAYER_RECIPE_TEST_SERVER':'1','PLAYER_RECIPE_GRAPH':'1'}
 p=subprocess.Popen([str(exe),'--serve-test',str(ready)],cwd=app,env=env,creationflags=getattr(subprocess,'CREATE_NO_WINDOW',0))
 for _ in range(200):
  if ready.exists():break
  if p.poll() is not None:raise RuntimeError('EXE exit')
  time.sleep(.1)
 return p,stop,json.loads(ready.read_bytes())
def close(p,stop):
 stop.write_text('stop',encoding='utf-8')
 try:p.wait(timeout=10)
 except subprocess.TimeoutExpired:p.terminate();p.wait(timeout=5)
def post(cmd,b):
 url=info['url'];rq=urllib.request.Request(url+'/api/player/recipe-graph/'+cmd,data=json.dumps(b).encode(),headers={'Content-Type':'application/json','Origin':url})
 with urllib.request.urlopen(rq,timeout=25) as f:return json.load(f)
def templ(n):
 q=post('template',{'family':'ender','variant':0})['contract'];q.update(baseHP=n,expectedHP=n*5);return q
def receipt_count():return len(list((profile/'recipe-graph/receipts').glob('*.json')))
def step(id,n):return {'id':id,'kind':'recipe','deps':[],'request':templ(n),'description':'first valid hit health route'}
route={'graph':{'source':'PLAYER-route-r3','scene':'cognitive-r42-route','revision':1,'n':8,'edges':[{'from':u,'to':v,'cost':w} for u,v,w in [(0,1,3),(1,2,2),(0,3,1),(3,2,1),(2,4,7),(4,5,2),(6,7,2)]]},'origin':0,'required':4,'actor':'player-qa'}
p,stop,info=server('first')
try:
 before=post('cognitive-status',{});assert before['nodes']==82 and before['edges']==68 and before['factories']['audit']['preflight']==4
 en=post('cognitive-enqueue',{'steps':[step('stale-guard-r461',977)],'learn':False});assert not en['duplicate']
 count=receipt_count()
finally:close(p,stop)
# Simulate only a stale queued plan revision in a disposable copy, not canonical pin change.
db=sqlite3.connect(profile/'cognitive-r4.sqlite')
row=db.execute("SELECT id,body FROM jobs WHERE plan=? AND state='QUEUED'",(en['planId'],)).fetchone()
body=json.loads(row[1]);body['factory_plan']['revision']='0'*64;db.execute("UPDATE jobs SET body=? WHERE id=?",(json.dumps(body),row[0]));db.commit();db.close()
p,stop,info=server('stale-restart')
try:
 z=post('cognitive-pulse',{'max_jobs':1});assert len(z['completed'])==1 and z['completed'][0]['state']=='FAILED' and 'revision changed before native execution' in z['completed'][0]['result']['error']
 assert receipt_count()==count # no native worker execution
 en=post('cognitive-enqueue',{'steps':[step('valid-guard-r461',983)],'learn':False});x=post('cognitive-pulse',{'max_jobs':1});assert x['completed'][0]['state']=='VERIFIED' and x['completed'][0]['result']['factoryFinal']['approved']
 after=post('cognitive-status',{});assert after['nodes']==before['nodes'] and after['edges']==before['edges']
 # Small fresh disjoint repeat fast vs strong warm. Four actual new slots.
 rows={k:[] for k in ('B','D1','D2')}
 for i in range(4):
  q=templ(1401+13*i)
  def direct():
   assert post('semantic-register',{'graph':route['graph']})['ok'];ctx=post('semantic-context',{'origin':0,'required':4,'actor':'player-qa'})['context'];post('semantic-resolve',{'context':ctx})
   t=time.perf_counter_ns();a=post('semantic-resolve',{'context':ctx});assert a['hit'] and a['cost']==11;post('semantic-export',{'context':ctx});b=post('run',{'contract':q,'label':'r461-B-'+str(i),'cold':False,'learn':False})['report'];assert b['outcome']=='PASSED_MICROTEST' and len(b['checks'])==5
   return (time.perf_counter_ns()-t)/1e6
  def fast():
   t=time.perf_counter_ns();q2=post('cognitive-fast-verified',{'route':route,'contract':q});ms=(time.perf_counter_ns()-t)/1e6
   assert q2['ok'] and all(x['approved'] for x in q2['factoryFinal']) and q2['route']['hit'] and q2['route']['cost']==11 and len(q2['recipe']['checks'])==5
   return ms
  if i%2==0:rows['B'].append(direct());rows['D1'].append(fast());rows['D2'].append(fast())
  else:rows['D1'].append(fast());rows['D2'].append(fast());rows['B'].append(direct())
 current=post('cognitive-status',{});assert current['nodes']==before['nodes'] and current['edges']==before['edges'] and current['pendingFastAudit']==8
 old=post('status',{});assert old['cacheCount']==47 and len(old['edges'])==8 and len(old['gridSegments'])==3
finally:close(p,stop)
p,stop,info=server('audit-restart')
try:
 last=post('cognitive-status',{});assert last['durableFastAudit']==8 and last['recoveredFastAudit']==0 and last['pendingFastAudit']==0
 assert last['nodes']==before['nodes'] and last['edges']==before['edges']
finally:close(p,stop)
# Source pin tamper in the disposable copy only. The factory module must reject before work.
f=app/'factory-sources/formula/engine.py';f.write_bytes(f.read_bytes()+b'\n')
p,stop,info=server('pin-tamper')
try:
 n=receipt_count()
 try:post('cognitive-status',{})
 except urllib.error.HTTPError as e:assert e.code==400
 else:raise Exception('tampered source accepted')
 assert receipt_count()==n
finally:close(p,stop)
proof={'stalePreExecutionRejected':True,'staleNoNativeReceipt':True,'validNativeFresh':True,'pinTamperRejected':True,'pinTamperNoNativeReceipt':True,'repeatFastAuditIdempotent':True,'metrics':{k:{'medianMs':statistics.median(v),'sampleMaxMs':max(v),'n':len(v)} for k,v in rows.items()},'before':before,'after':last,'sourcePrior47':True,'scope':'frozen R4.6.1 regression in disposable copy, no stable/game writes'}
with (root/'frozen-r461-guard-proof.json').open('x',encoding='utf-8') as f:json.dump(proof,f,indent=2)
print({k:v for k,v in proof.items() if k not in ('before','after')})

