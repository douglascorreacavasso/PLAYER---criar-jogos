import sys,os,json,subprocess,time,statistics,uuid,copy
from pathlib import Path
from urllib.request import Request,urlopen
from urllib.error import HTTPError
root=Path(__file__).resolve().parents[1]; qa=root.parent/'QA_DATA'/('run-'+uuid.uuid4().hex[:8]);qa.mkdir(parents=True)
checks=[]; rows=[]; starts=[]; proc=None
def check(n,x):
    assert x,n
    checks.append(n); print('PASS',n,flush=True)
def start(flag='1'):
    global proc,base,log
    log=open(qa/('server-'+str(len(starts))+'.log'),'wb')
    env={**os.environ,'PLAYER_DATA_DIR':str(qa/'data'),'PLAYER_RECIPE_GRAPH':flag}
    t=time.perf_counter()
    proc=subprocess.Popen([sys.executable,str(root/'tests/recipe_server_entry.py')],stdin=subprocess.PIPE,stdout=subprocess.PIPE,stderr=log,text=True,env=env,encoding='utf-8')
    base='http://127.0.0.1:'+str(json.loads(proc.stdout.readline())['port']); starts.append((time.perf_counter()-t)*1000)
def stop():
    global proc
    if proc:
        proc.stdin.write('stop\n');proc.stdin.flush();proc.wait(timeout=10);log.close();proc=None
def post(route,b,status=200,origin=True):
    t=time.perf_counter(); req=Request(base+'/api/player/recipe-graph/'+route,json.dumps(b).encode(),{'Content-Type':'application/json','Origin':base if origin else 'http://example.invalid'})
    try:
        with urlopen(req,timeout=20) as f:j=json.load(f);code=f.status
    except HTTPError as e:j=json.load(e);code=e.code
    assert code==status,(route,code,j)
    return j,(time.perf_counter()-t)*1000
def run(c,label,cold=False,learn=True):
    j,elapsed=post('run',dict(contract=c,label=label,cold=cold,learn=learn))
    return j['report'], elapsed, j
try:
    start()
    j,_=post('status',{});check('initial graph empty',j['cacheCount']==0)
    c=post('template',{'family':'mutant','variant':0})[0]['contract'];v=post('template',{'family':'mutant','variant':1})[0]['contract'];v2=post('template',{'family':'mutant','variant':2})[0]['contract']
    a,_,_=run(c,'first-cold');check('cold verified fresh increases weight',a['route']=='cold' and a['outcome']=='PASSED_MICROTEST' and a['edgeWeightAfter']>a['edgeWeightBefore'])
    b,_,_=run(c,'exact-rerun');check('exact fresh receipt and weight',b['route']=='exact' and b['receiptHash']!=a['receiptHash'] and b['edgeWeightAfter']>b['edgeWeightBefore'])
    s,_,_=run(v,'new-typed-slots');check('similar unseen transformed slots, verified independently',s['route']=='similar' and s['contractHash']!=a['contractHash'] and s['outcome']=='PASSED_MICROTEST' and s['recipeHash']==a['recipeHash'])
    bad=copy.deepcopy(v2);bad['expectedDamage']=35
    n,_,j=run(bad,'counterexample');check('bad expected damage lowers edge, no new contract',n['outcome']=='FAILED_MICROTEST' and n['edgeWeightAfter']<n['edgeWeightBefore'] and j['cacheCount']==2)
    stale=copy.deepcopy(c);stale['sourceDigest']='0'*64;post('run',dict(contract=stale,label='stale',cold=False,learn=True),400);check('stale source rejected',True)
    post('status',{},403,False);post('status',{'x':1},400);post('unknown',{},404);post('reset',{'confirm':False},400);check('origin/fields/route/reset guards',True)
    for i in range(20):
        for mode,contract,force in [('cold',c,True),('exact',c,False),('similar',v2,False)]:
            r,elapsed,j=run(contract,f'bench-{mode}-{i}',force,False)
            assert r['route']==mode and r['outcome']=='PASSED_MICROTEST'; rows.append({'mode':mode,'httpMs':elapsed,**r,'pinMs':j['pinsMs'],'receiptMs':j['receiptMs'],'cacheMs':j['cacheMs']})
    check('60 HTTP fresh verifiers, no benchmark promotion',len(rows)==60 and post('status',{})[0]['cacheCount']==2)
    batchrows=[]
    for i in range(5):
        for mode,contract,force in [('cold',c,True),('exact',c,False),('similar',v2,False)]:
            items=[dict(contract=contract,label=f'batch-{mode}-{i}-{k}',cold=force) for k in range(20)]
            j,elapsed=post('batch',{'items':items})
            assert len(j['reports'])==20 and len({r['receiptHash'] for r in j['reports']})==20 and all(r['route']==mode and r['outcome']=='PASSED_MICROTEST' for r in j['reports'])
            assert (qa/'data/recipe-graph/batches'/(j['batchId']+'.json')).is_file()
            batchrows.append(dict(mode=mode,httpMs=elapsed,perCaseMs=elapsed/20,pinMs=j['pinsMs'],receiptMs=j['receiptMs'],totalInternalMs=sum(r['totalMs'] for r in j['reports'])))
    check('15 bounded batch durable receipts, 300 independently executed cases, no promotion',len(batchrows)==15 and post('status',{})[0]['cacheCount']==2)
    stop();start()
    e,_,j=run(c,'reopened-exact');check('restart retained exact and learned weights',e['route']=='exact' and abs(e['edgeWeightBefore']-n['edgeWeightAfter'])<1e-8 and e['receiptHash']!=b['receiptHash'])
    reset,_=post('reset',{'confirm':True});check('reset backup plus empty graph',reset['cacheCount']==0 and (qa/'data/recipe-graph/backups'/reset['backup']).is_file())
    r,_,_=run(c,'post-reset');check('reset next run cold',r['route']=='cold')
    stop(); cache=qa/'data/recipe-graph/cache.json'; d=json.loads(cache.read_text());d['sourceDigest']='0'*64;cache.write_text(json.dumps(d))
    start();check('corrupt graph detected on reopen',post('status',{})[0]['rejectedLoad']>0)
    post('run',dict(contract=c,label='blocked',cold=False,learn=True),400);check('corrupt graph blocks execution until reset',True)
    post('reset',{'confirm':True});stop();start('0');post('status',{},503);check('disabled by default guard',True)
finally:stop()
def stats(x):
    x=sorted(x);return {'median':statistics.median(x),'p95':x[int((len(x)-1)*.95)],'min':x[0],'max':x[-1]}
summary={m:{k:stats([r[k] for r in rows if r['mode']==m]) for k in ['httpMs','dispatchMs','setupMs','executionMs','totalMs','pinMs','receiptMs','cacheMs']} for m in ['cold','exact','similar']}
proof={'scope':'isolated HTTP pure microtests, no native gameplay, no neural weights','checks':checks,'n':len(rows),'serverStartMs':starts,'stats':summary,'rows':rows,'batchRows':batchrows,'batchStats':{m:{k:stats([r[k] for r in batchrows if r['mode']==m]) for k in ['httpMs','perCaseMs','pinMs','receiptMs','totalInternalMs']} for m in ['cold','exact','similar']}}
(qa/'http-proof.json').write_text(json.dumps(proof,indent=2));print(json.dumps({'qa':str(qa),'checks':len(checks),'stats':summary,'serverStartMs':starts,'batchStats':proof['batchStats']},indent=2))
