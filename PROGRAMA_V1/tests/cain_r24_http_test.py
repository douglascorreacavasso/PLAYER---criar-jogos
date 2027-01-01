from pathlib import Path
import hashlib,json,os,subprocess,sys,tempfile,threading
from urllib.request import Request,urlopen
from urllib.error import HTTPError
app=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(app))
with tempfile.TemporaryDirectory(prefix='player-cain-qa-') as tmp:
    os.environ['PLAYER_DATA_DIR']=tmp
    root=Path(tmp); graph=root/'gep.jsonl'; weights=root/'pesos_genero.json'
    graph.write_text('fixture');weights.write_text('fixture')
    H=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
    before=(H(graph),H(weights))
    import servidor as srv
    comp=json.loads(subprocess.check_output(['node','-e',"const P=require('./web/engines/game_profiles.js');console.log(JSON.stringify(P.compose(P.catalog(null),[{id:'cozy',peso:50,prioridade:1},{id:'familia',peso:50,prioridade:2}],'labirinto')))"],cwd=app,encoding="utf-8"))
    def launch():
        s=srv.ThreadingHTTPServer(('127.0.0.1',0),srv.Tratador);t=threading.Thread(target=s.serve_forever,daemon=True);t.start();return s,t
    def stop(st):
        s,t=st;s.shutdown();s.server_close();t.join(2)
    def call(st,body,expected=200,headers=None):
        s,_=st;req=Request('http://127.0.0.1:'+str(s.server_port)+'/api/player/cain_r24/gerar',json.dumps(body).encode(),{'Content-Type':'application/json',**(headers or {})})
        try:
            with urlopen(req,timeout=25) as x:status=x.status;data=json.load(x)
        except HTTPError as e:status=e.code;data=json.load(e)
        assert status==expected,(status,data);return data
    req={'composition':comp,'options':{'title':'QA','goal':'chegada','seed':73490,'budget':24}}
    st=launch()
    try:
        a=call(st,req)['run'];assert a['r24']['neural']['status']=='cold_start' and a['candidates']
        f=root/'cain_r24_puzzle_v1.json';h=H(f);s=json.loads(f.read_text(encoding='utf8'));assert s['neural']['receipts']==[]
        call(st,req,403,{'Origin':'https://example.invalid','Sec-Fetch-Site':'cross-site'});assert H(f)==h
        call(st,{**req,'composition':{**comp,'mecanicas':{**comp['mecanicas'],'inimigos':True}}},400);assert H(f)==h
        call(st,{**req,'foreign':1},400);assert H(f)==h
    finally:stop(st)
    st=launch()
    try:
        b=call(st,{**req,'options':{**req['options'],'seed':73492}})['run'];assert b['candidates']
        u=json.loads(f.read_text(encoding='utf8'));assert len(u['records'])>len(s['records']);assert u['neural']['receipts']==[]
        assert (H(graph),H(weights))==before
        assert not (root/'cain_feedback_v1.json').exists()
    finally:stop(st)
print('PASS HTTP local, restart, cross-origin and forbidden profile rejection, isolated graph and cold ML; host data preserved.')
