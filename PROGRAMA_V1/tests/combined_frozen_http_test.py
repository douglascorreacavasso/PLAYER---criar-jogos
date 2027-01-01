"""Reconciled frozen PLAYER: one explicit QA process exercises both backend lineages."""
from pathlib import Path
import hashlib, json, os, subprocess, sys, tempfile, time
from urllib.request import Request, urlopen

exe=Path(sys.argv[1]).resolve()
root=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(root))
from player_version import TAG

with tempfile.TemporaryDirectory(prefix='player-convergence-frozen-') as tmp:
    profile=Path(tmp); ready=profile/'ready.json'; stop=profile/'stop.flag'
    graph=profile/'gep.jsonl'; weights=profile/'pesos_genero.json'
    graph.write_bytes(b'fixture graph'); weights.write_bytes(b'fixture weights')
    hashes=[hashlib.sha256(p.read_bytes()).hexdigest() for p in (graph,weights)]
    env={**os.environ,'PLAYER_DATA_DIR':str(profile),'PLAYER_RECIPE_GRAPH':'1','PLAYER_RECIPE_TEST_SERVER':'1'}
    proc=subprocess.Popen([str(exe),'--serve-test',str(ready)],env=env,creationflags=getattr(subprocess,'CREATE_NO_WINDOW',0))
    checks=[]
    def check(name,ok):
        assert ok,name
        checks.append(name)
    try:
        for _ in range(200):
            if ready.exists(): break
            if proc.poll() is not None: raise RuntimeError('Frozen server exited before ready')
            time.sleep(.1)
        r=json.loads(ready.read_text());base=r['url']
        check('frozen candidate version and owned loopback',r['frozen'] and r['pid']==proc.pid and r['version']==TAG and base.startswith('http://127.0.0.1:'))
        def post(route,obj):
            req=Request(base+'/api/player/'+route,json.dumps(obj).encode(),{'Content-Type':'application/json','Origin':base})
            with urlopen(req,timeout=35) as f: return json.load(f)
        status=post('recipe-graph/status',{})
        check('real recipe worker available',status['ok'] and status['cacheCount']==0)
        c=post('recipe-graph/template',{'family':'hay-world','variant':0})['contract']
        micro=post('recipe-graph/run',{'contract':c,'label':'frozen-convergence','cold':True,'learn':False})['report']
        check('recipe real fresh microtest, no native claim',micro['outcome']=='PASSED_MICROTEST' and not micro['nativeValidated'])
        visual=post('visual/material',{'schema':'player.visual.motriz/1','palette':['#152D25','#49846A','#EAD5A1'],'seed':3,'mode':'pedra','style':'natureza','explore':True})['result']['recipe']
        digest=hashlib.sha256(bytes.fromhex(visual['reference']['pyramid']['64'])).hexdigest()
        check('R9 exact frozen material albedo',digest=='80740418eb1c911ddc66358565bb8530958e8df29133899f334db91d0464980d')
        module=exe.parent/'_internal/web/engines/game_profiles.js'
        comp=json.loads(subprocess.check_output(['node','-e',"const P=require(process.argv[1]);console.log(JSON.stringify(P.compose(P.catalog(null),[{id:'cozy',peso:50,prioridade:1},{id:'familia',peso:50,prioridade:2}],'labirinto')))",str(module)],encoding='utf-8'))
        run=post('cain_r24/gerar',{'composition':comp,'options':{'title':'QA','goal':'chegada','seed':73490,'budget':24}})['run']
        check('frozen R24 independent model cold start',run['r24']['neural']['status']=='cold_start' and bool(run['candidates']))
        state=json.loads((profile/'cain_r24_puzzle_v1.json').read_text())
        check('no neural receipts promoted',state['neural']['receipts']==[])
        check('profile and feedback endpoints coexist',post('perfis_jogo/ler',{})['catalogo']['revisao']==0 and post('cain_feedback/ler',{})['feedback']==[])
        check('main graph and weights untouched',hashes==[hashlib.sha256(p.read_bytes()).hexdigest() for p in (graph,weights)])
        check('recipe source generation unchanged',post('recipe-graph/status',{})['sourceDigest']==status['sourceDigest'])
        print(json.dumps({'checks':checks,'version':TAG,'sourceDigest':status['sourceDigest'],'visualSHA256':digest,'scope':'frozen isolated real HTTP, not native gameplay'}))
    finally:
        stop.write_text('QA complete')
        try: proc.wait(timeout=20)
        except subprocess.TimeoutExpired:
            proc.terminate();proc.wait(timeout=10)
