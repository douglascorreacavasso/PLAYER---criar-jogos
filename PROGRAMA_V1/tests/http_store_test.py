import concurrent.futures
import hashlib
import json
import tempfile
import threading
import unittest
import sys
from pathlib import Path
from urllib.request import Request, urlopen
from urllib.error import HTTPError
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import servidor as server
from project_store import ProjectStore
from canonical_store import CanonicalStore

class HTTPTests(unittest.TestCase):
    def setUp(self):
        tmp=tempfile.TemporaryDirectory();self.addCleanup(tmp.cleanup)
        root=Path(tmp.name)
        server.STORE=ProjectStore(root/'projects',root/'out')
        server.CANONICAL=CanonicalStore(root/'canonical',root/'out')
        server.ESTADO=str(root/'state.json');server.PESOS=str(root/'weights.json')
        self.http=server.ThreadingHTTPServer(('127.0.0.1',0),server.Tratador)
        self.base='http://127.0.0.1:'+str(self.http.server_port)
        thread=threading.Thread(target=self.http.serve_forever,daemon=True);thread.start()
        self.addCleanup(thread.join,2);self.addCleanup(self.http.server_close);self.addCleanup(self.http.shutdown)
    def post(self,route,body,expected=200):
        req=Request(self.base+route,json.dumps(body).encode(),{'Content-Type':'application/json'})
        try:
            with urlopen(req,timeout=5) as r:status,data=r.status,json.load(r)
        except HTTPError as e:status,data=e.code,json.load(e)
        self.assertEqual(status,expected,data)
        return data
    def test_project_flow(self):
        save='/api/player/projeto/salvar';read='/api/player/projeto/ler'
        self.post(save,{'projeto':{'id':'p1','nome':'A','fases':[{'mapa':['PF']}]}})
        self.post(save,{'projeto':{'id':'p2','nome':'A'}})
        p=self.post(read,{'id':'p1'})['projeto'];self.assertEqual(p['_rev'],1)
        self.post(save,{'projeto':dict(p,nome='B')})
        self.post(save,{'projeto':p},409)
        p=self.post(read,{'id':'p1'})['projeto'];self.assertEqual(p['nome'],'B')
        self.assertEqual(p['fases'][0]['mapa'],['PF'])
        r=self.post('/api/player/projeto/recuperar',{'id':'p1','rev':2})['projeto'];self.assertEqual((r['nome'],r['_rev']),('A',3))
        self.assertEqual(len(self.post('/api/player/projetos',{})['projetos']),2)
    def test_concurrent_revision(self):
        self.post('/api/player/projeto/salvar',{'projeto':{'id':'p1','nome':'A'}})
        def attempt(i):
            try:
                req=Request(self.base+'/api/player/projeto/salvar',json.dumps({'projeto':{'id':'p1','nome':str(i),'_rev':1}}).encode(),{'Content-Type':'application/json'})
                with urlopen(req,timeout=5) as r:return r.status
            except HTTPError as e:return e.code
        with concurrent.futures.ThreadPoolExecutor(max_workers=8) as ex:results=list(ex.map(attempt,range(16)))
        self.assertEqual((results.count(200),results.count(409)),(1,15))
    def test_export_contract(self):
        r=self.post('/api/exportar',{'caminho':'a.gif','base64':'R0lG'})
        self.assertEqual(Path(r['salvo']).read_bytes(),b'GIF')
        self.assertEqual(r['sha256'],hashlib.sha256(b'GIF').hexdigest())
        self.post('/api/salvar',{'caminho':'legacy.txt','texto':'ok'})
        self.post('/api/exportar',{'caminho':'../x','texto':'x'},400)
        self.post('/api/exportar',{'caminho':'a.gif','texto':'x'},409)
        self.assertEqual(self.post('/api/player/projetos',{})['projetos'],[])
    def test_state_and_feedback(self):
        for i in range(10): self.post('/api/estado/gravar',{'slot':str(i),'estado':i})
        for i in range(10): self.assertEqual(self.post('/api/estado/ler',{'slot':str(i)})['estado'],i)
        self.post('/api/player/apontar_genero',{'genero':'3d','certo':False})
        self.assertEqual(self.post('/api/player/pesos_genero',{})['pesos'],{})
        self.post('/api/player/apontar_genero',{'genero':'3d','certo':True})
        self.assertEqual(self.post('/api/player/pesos_genero',{})['pesos'],{'3d':1})
    def test_canonical_flow(self):
        route='/api/player/canonical/'
        doc={'schema':'player.project/2','id':'same','name':'A','revision':0,'scenes':[{}],'assets':[]}
        self.post('/api/player/projeto/salvar',{'projeto':{'id':'same','nome':'Legado'}})
        a=self.post(route+'save',{'document':doc,'diskRevision':0})
        self.assertEqual(a['diskRevision'],1)
        b=self.post(route+'save',{'document':dict(doc,name='B',revision=7),'diskRevision':1})
        self.assertEqual(b['document']['revision'],7)
        self.post(route+'save',{'document':doc,'diskRevision':1},409)
        self.assertEqual(self.post(route+'read',{'id':'same'})['document']['name'],'B')
        recovered=self.post(route+'recover',{'id':'same','diskRevision':2})
        self.assertEqual((recovered['document']['name'],recovered['diskRevision']),('A',3))
        self.assertEqual(self.post('/api/player/projeto/ler',{'id':'same'})['projeto']['nome'],'Legado')
        self.assertEqual(len(self.post(route+'list',{})['projects']),1)
        self.post(route+'save',{'document':dict(doc,schema='other'),'diskRevision':3},400)
        self.post(route+'read',{'id':'../x'},400)
        self.post(route+'save',{'document':doc,'diskRevision':True},400)
    def test_invalid(self):
        self.post('/api/player/projeto/ler',{'id':'missing'},404)
        self.post('/api/player/projeto/ler',{'id':'../x'},400)
        self.post('/api/player/projeto/salvar',{'projeto':[]},400)
        self.post('/api/player/projeto/salvar',[],400)

if __name__=='__main__':unittest.main(verbosity=2)
