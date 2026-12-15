import concurrent.futures
import hashlib
import json
import tempfile
import unittest
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from project_store import ProjectStore, StoreError

class StorageTests(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.root = Path(self.tmp.name) / 'projects'
        self.root.mkdir()
        self.s = ProjectStore(self.root, Path(self.tmp.name) / 'out')
    def test_identity_rename(self):
        a = self.s.save({'id':'p1','nome':'Mesmo'})
        self.s.save({'id':'p2','nome':'Mesmo'})
        a['nome'] = 'Novo'
        self.s.save(a)
        self.assertEqual(len(self.s.list()),2)
        self.assertEqual(self.s.read('p1')['nome'],'Novo')
        self.assertEqual(self.s.read('p2')['nome'],'Mesmo')
    def test_legacy(self):
        p = self.root / 'Antigo.json'
        raw = b'{"id":"old","nome":"Antigo","fases":[]}'
        p.write_bytes(raw)
        ident = self.s.list()[0]['id']
        a = self.s.read(ident)
        self.assertEqual(a['_legacy_id'],'old')
        self.assertEqual(a['_rev'],0)
        self.s.save(a)
        self.assertEqual(p.read_bytes(),raw)
        self.assertEqual(len(self.s.list()),1)
        self.assertEqual(self.s.read(ident)['_rev'],1)
    def test_conflict_concurrent(self):
        p = self.s.save({'id':'p1','nome':'Inicial'})
        def attempt(i):
            try:
                return self.s.save(dict(p,nome=str(i)))['_rev']
            except StoreError as e:
                return e.status
        with concurrent.futures.ThreadPoolExecutor(max_workers=8) as ex:
            results = list(ex.map(attempt,range(32)))
        self.assertEqual(results.count(2),1)
        self.assertEqual(results.count(409),31)
        self.assertEqual(self.s.read('p1')['_rev'],2)
    def test_recovery(self):
        p = self.s.save({'id':'p1','nome':'Antes'})
        p = self.s.save(dict(p,nome='Depois'))
        r = self.s.recover('p1',p['_rev'])
        self.assertEqual(r['nome'],'Antes')
        self.assertEqual(r['_rev'],3)
        with self.assertRaises(StoreError): self.s.recover('p1',2)
    def test_corruption(self):
        self.s.save({'id':'p1','nome':'Antes'})
        p = self.s.path('p1')
        p.write_bytes(b'{')
        with self.assertRaises(StoreError): self.s.save({'id':'p1','nome':'Novo'})
        self.assertEqual(p.read_bytes(),b'{')
        self.assertIn('erro',self.s.list()[0])
    def test_export(self):
        r = self.s.export({'caminho':'gifs/a.gif','base64':'data:image/gif;base64,R0lG'})
        self.assertEqual(Path(r['salvo']).read_bytes(),b'GIF')
        self.assertEqual(r['sha256'],hashlib.sha256(b'GIF').hexdigest())
        r = self.s.export({'caminho':'texto.txt','texto':'ação'})
        self.assertEqual(Path(r['salvo']).read_text(encoding='utf-8'),'ação')
        with self.assertRaises(StoreError): self.s.export({'caminho':'texto.txt','texto':'outro'})
        self.assertEqual(self.s.list(),[])
    def test_invalid(self):
        for p in ['../x','a/../../x','C:/x','/x','a\\..\\x','NUL.txt','a/COM1.dat','a//b']:
            with self.subTest(p=p),self.assertRaises(StoreError): self.s.export({'caminho':p,'texto':'x'})
        for p in [{'id':'../x','nome':'x'},{'id':'p1','nome':'x','_rev':True},{'id':'p1','nome':'x','n':float('nan')}]:
            with self.subTest(p=p),self.assertRaises(StoreError): self.s.save(p)
        with self.assertRaises(StoreError): self.s.export({'caminho':'x.bin','base64':'??'})
        with self.assertRaises(StoreError): self.s.read('ausente')

if __name__=='__main__': unittest.main(verbosity=2)
