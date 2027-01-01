from pathlib import Path
import hashlib,json,os,sys,threading,unittest
from urllib.request import Request,urlopen
from urllib.error import HTTPError
# CI fixture must never depend on the developer's E: drive or real profile.
import tempfile
app=Path(__file__).resolve().parents[1];sys.path.insert(0,str(app))
_fixture=tempfile.TemporaryDirectory(prefix='player-feedback-qa-',dir=app.parent)
root=Path(_fixture.name).resolve();assert root.is_relative_to(app.parent) and root!=app.parent
os.environ['PLAYER_DATA_DIR']=str(root)
root.mkdir(parents=True,exist_ok=True);graph=root/'gep.jsonl';weights=root/'pesos_genero.json';graph.write_text('{"fixture":"do-not-edit"}\n');weights.write_text('{"fixture":1}');H=lambda p:hashlib.sha256(p.read_bytes()).hexdigest();hashes=(H(graph),H(weights))
import servidor as server
def launch():
 srv=server.ThreadingHTTPServer(('127.0.0.1',0),server.Tratador);t=threading.Thread(target=srv.serve_forever,daemon=True);t.start();return srv,t
def stop(st):srv,t=st;srv.shutdown();srv.server_close();t.join(2)
def call(st,route,body,expected=200,headers=None):
 srv,_=st;req=Request('http://127.0.0.1:'+str(srv.server_port)+'/api/player/cain_feedback/'+route,json.dumps(body).encode(),{'Content-Type':'application/json',**(headers or {})})
 try:
  with urlopen(req,timeout=5) as r:status=r.status;data=json.load(r)
 except HTTPError as e:status=e.code;data=json.load(e)
 assert status==expected,(status,data,expected);return data
f={'schema':'player-cain-game/1','scope':'exact request A','id':'abcdef01','verdict':'reject','reason':'test fixture'}
st=launch()
try:
 assert call(st,'ler',{})['feedback']==[]
 assert call(st,'salvar',{'feedback':f})['feedback']==[f]
 assert call(st,'salvar',{'feedback':{**f,'id':'invalid'}},400)['ok']==False
 assert call(st,'salvar',{'feedback':f},403,{'Origin':'https://example.invalid','Sec-Fetch-Site':'cross-site'})['ok']==False
 assert call(st,'ler',{})['feedback']==[f]
 f2={**f,'scope':'exact request B','verdict':'accept'}
 assert call(st,'salvar',{'feedback':f2})['feedback']==[f,f2]
finally:stop(st)
st=launch()
try:
 assert call(st,'ler',{})['feedback']==[f,f2]
 assert call(st,'salvar',{'feedback':{**f,'verdict':'accept'}})['feedback']==[f2,{**f,'verdict':'accept'}]
 assert (H(graph),H(weights))==hashes
finally:stop(st)
print('PASS feedback persistence after server restart, exact request isolation, overwrite per candidate, invalid/cross-origin rejected, graph/weights byte identical')
_fixture.cleanup()
