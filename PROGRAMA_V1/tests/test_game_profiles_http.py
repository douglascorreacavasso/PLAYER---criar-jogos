"""Round R1 profiles: isolated HTTP, persistence, optimistic concurrency and legacy projects."""
import hashlib
import json
import os
import pathlib
import sys
import threading
import tempfile
import unittest
from concurrent.futures import ThreadPoolExecutor
from urllib.request import Request, urlopen
from urllib.error import HTTPError

app=pathlib.Path(__file__).resolve().parents[1]
sys.path.insert(0,str(app))
_fixture=tempfile.TemporaryDirectory(prefix="player-profiles-http-",dir=app.parent)
root=pathlib.Path(_fixture.name).resolve()
assert root.is_relative_to(app.parent) and root != app.parent
os.environ["PLAYER_DATA_DIR"]=str(root)
import servidor as server

PROFILE={"id":"custom_qa","nome":"Perfil verificação","descricao":"Um perfil diagnóstico original.",
"revisao":1,"axes":{"ritmo":40,"desafio":20,"exploracao":60,"precisao":30,"progressao":40,"acolhimento":80},
"mecanicas":{"inimigos":False,"armadilhas":False,"chaves":None,"agua":None},
"categorias":{"clima":"relaxante","publico":"familiar","visual":"pixel","estiloProgressao":"por fases","modo":"individual","tema":"padrão"},
"bases":["plataforma","aventura"]}

class TestCatalog(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        from game_profile_store import GameProfileStore
        from project_store import ProjectStore
        root.mkdir(parents=True,exist_ok=True)
        server.GAME_PROFILES=GameProfileStore(root)
        server.STORE=ProjectStore(root/'projetos',root/'saida')
        cls.srv=server.ThreadingHTTPServer(('127.0.0.1',0),server.Tratador)
        cls.t=threading.Thread(target=cls.srv.serve_forever,daemon=True);cls.t.start()
        cls.url=f'http://127.0.0.1:{cls.srv.server_port}'
    @classmethod
    def tearDownClass(cls):
        cls.srv.shutdown();cls.srv.server_close();cls.t.join(2)
    def post(self,path,body,status=200,headers=None):
        req=Request(self.url+path,json.dumps(body).encode('utf8'),{'Content-Type':'application/json','Origin':self.url,**(headers or {})})
        try:
            with urlopen(req,timeout=5) as r: code,result=r.status,json.load(r)
        except HTTPError as e: code,result=e.code,json.load(e)
        self.assertEqual(code,status,result)
        return result
    def test_serial_flow(self):
        read='/api/player/perfis_jogo/ler';save='/api/player/perfis_jogo/salvar'; path=root/'perfis_jogo_v1.json'
        self.assertEqual(self.post(read,{})['catalogo']['revisao'],0)
        self.post(save,{'revisao':0,'perfil':dict(PROFILE,id='acao')},400)
        self.assertFalse(path.exists())
        self.post(save,{'revisao':0,'perfil':PROFILE},403,headers={'Origin':'https://outside.invalid'})
        self.assertFalse(path.exists())
        c=self.post(save,{'revisao':0,'perfil':PROFILE})['catalogo']
        self.assertEqual(c['revisao'],1); self.assertEqual(c['perfis'][0]['revisao'],1)
        orig=path.read_bytes()
        self.post(save,{'revisao':0,'perfil':PROFILE},409)
        self.assertEqual(path.read_bytes(),orig)
        p={'id':'fixture_game','nome':'Jogo com perfil','perfisJogo':{'schema':1,'selecao':[{'perfil':PROFILE,'peso':60,'prioridade':1}]}}
        self.post('/api/player/projeto/salvar',{'projeto':p})
        project_hash=(root/'projetos/v2/fixture_game.json').read_bytes()
        def attempt(i):
            req=Request(self.url+save,json.dumps({'revisao':1,'perfil':dict(PROFILE,nome='Versão '+str(i))}).encode('utf8'),{'Content-Type':'application/json','Origin':self.url})
            try:
                with urlopen(req,timeout=5) as r:return r.status
            except HTTPError as e:return e.code
        with ThreadPoolExecutor(max_workers=4) as pool: statuses=list(pool.map(attempt,range(4)))
        self.assertEqual(sorted(statuses),[200,409,409,409])
        c=self.post(read,{})['catalogo']; self.assertEqual(c['revisao'],2); self.assertEqual(c['perfis'][0]['revisao'],2)
        self.assertEqual(path.with_suffix('.bak').read_bytes(),orig)
        self.assertEqual((root/'projetos/v2/fixture_game.json').read_bytes(),project_hash)
        self.post('/api/player/projeto/salvar',{'projeto':{'id':'fixture_legacy','nome':'Sem perfil'}})
        rows=self.post('/api/player/projetos',{})['projetos']
        self.assertEqual([r['perfis_jogo'] for r in rows if r['id']=='fixture_legacy'],[[]])
        self.assertEqual([r['perfis_jogo'][0]['id'] for r in rows if r['id']=='fixture_game'],['custom_qa'])
        # Corruption must not silently overwrite the catalog.
        path.write_bytes(b'{bad')
        self.post(read,{},409); self.post(save,{'revisao':2,'perfil':dict(PROFILE,revisao=2)},409)
        self.assertEqual(path.read_bytes(),b'{bad')
        path.write_bytes(json.dumps(c,ensure_ascii=False).encode('utf8'))
        self.assertEqual(self.post(read,{})['catalogo']['revisao'],2)
        print('HTTP proof: persistence / 4 concurrent writes (1 success, 3 conflicts) / 403 cross-origin / 400 invalid / corrupted catalog retained / project snapshot unchanged / old project preserved')
if __name__=='__main__':unittest.main()

