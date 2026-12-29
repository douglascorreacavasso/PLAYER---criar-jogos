from pathlib import Path
s=Path(__file__).with_name('recipe_graph_http_test.py').read_text(encoding='utf-8')
exec(s[:s.index('\ntry:\n    start()')])
mapping=[(920005,'hay-world',0),(920010,'train-world',0),(920007,'dragon-world',0),(920004,'ender',0),(920006,'mutant',0),(920011,'cat',0),(920009,'roster-extra',1),(920008,'roster-extra',0),(920001,'roster-base',0),(920002,'roster-base',1),(920003,'roster-base',2)]
t0=time.perf_counter();status={};j=None
try:
    start();t=time.perf_counter();items=[]
    for id,family,variant in mapping:
        contract=post('template',dict(family=family,variant=variant))[0]['contract'];items.append(dict(contract=contract,label=str(id)+'-'+family,cold=False))
    template_ms=(time.perf_counter()-t)*1000
    j,batch_ms=post('batch',{'items':items,'learn':True})
    assert len(j['reports'])==11 and j['cacheCount']==11
    train=j['reports'][1];assert 'reused=2' in ' '.join(train['checks']) and train['outcome']=='PASSED_MICROTEST'
    check('all 11 fresh roster cases verified, Train reuses Hay grid inside one batch',all(x['outcome']=='PASSED_MICROTEST' for x in j['reports']))
    check('one batch receipt durable, no per-monster receipt files',len(list((qa/'data/recipe-graph/batches').glob('*.json')))==1 and not (qa/'data/recipe-graph/receipts').exists())
    g=json.loads((qa/'data/recipe-graph/grid-cache.json').read_text());check('shared internal segments point to final batch receipts',len(g['Entries'])==3 and all(x['Batch']==j['batchId'] and x['Receipt']==j['reports'][0]['receiptHash'] for x in g['Entries']))
    stop();start();status=post('status',{})[0];check('whole batch graph reopened, eleven recipes persisted',status['cacheCount']==11 and status['rejectedLoad']==0 and len(status['edges'])==8)
finally:stop()
out={'mode':'single worker, one learning batch, no game/render','checks':checks,'startup_ms':starts,'template_ms':template_ms,'batch_http_ms':batch_ms,'batch_worker_internal_ms':sum(x['totalMs'] for x in j['reports']),'batch_receipt_ms':j['receiptMs'],'graph_cache_ms':j['cacheMs'],'pinMs':j['pinsMs'],'whole_test_ms':(time.perf_counter()-t0)*1000,'batch_id':j['batchId'],'rows':[{'id':id,'family':fam,'outcome':report['outcome'],'route':report['route'],'receipt':report['receiptHash'],'totalMs':report['totalMs'],'failed':report['failed'],'edgeWeightAfter':report['edgeWeightAfter']} for (id,fam,_),report in zip(mapping,j['reports'])],'nativeApproved':False}
(qa/'roster-batch-summary.json').write_text(json.dumps(out,indent=2));print(json.dumps({'qa':str(qa),**out},indent=2))

