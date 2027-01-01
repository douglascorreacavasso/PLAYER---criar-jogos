from pathlib import Path
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from threading import Thread
from functools import partial
from playwright.sync_api import sync_playwright,expect
import json
root=Path(__file__).resolve().parents[1];ledger=json.loads((root/'experiencias/catalogo_jogos_cobertura_20270101.json').read_text());matrix=json.loads((root/'experiencias/catalogo_fidelidade_tripletes_20270101.json').read_text())
assert ledger['counts']['effectiveAtlasCards']==124 and ledger['counts']['totalUniqueCoveredCandidate']==55 and ledger['counts']['unimplemented']==101
assert len(matrix['references'])==156 and matrix['summary']['faithfulCoreTripletsVerified']==3 and matrix['summary']['coreTripletsWithDeclaredGap']==1 and matrix['summary']['faithfulCommercialParityVerified']==0 and matrix['summary']['partialCoreTripletsWithTwoInspired']==7
r=next(x for x in matrix['references'] if 'NEW-021' in x['ids']);assert r['faithful']['status']=='core_mechanics_verified' and r['inspiredA']['status']=='native_ci_pass' and r['inspiredB']['status']=='native_ci_pass'
for id in ['GAP-006','WEB-018']:
 r=next(x for x in matrix['references'] if id in x['ids']);assert r['faithful']['status']=='partial_core_expanded' and r['historical']['status']=='partial_core_prototype' and r['inspiredA']['status']=='native_ci_pass' and r['inspiredB']['status']=='native_ci_pass'
triplets={"CARD-018":{"names":["Observatório dos Sinais","Faróis de Sinal","Eco das Constelações"],"routes":["atlas_sinais_r13.html#observatorio","atlas_lote_r6.html#CARD-018","atlas_sinais_r13.html#eco"],"status":"core_mechanics_verified"},"CARD-022":{"names":["Círculo de Influências","Conselho das Máscaras","Mercado de Rumores"],"routes":["atlas_influencia_r15.html#influencia","atlas_trilhas_r7.html#corte","atlas_influencia_r15.html#mercado"],"status":"core_mechanics_verified"},"CARD-023":{"names":["Mensagens de Âmbar","Correio das Ilhas","Mosaico de Selos"],"routes":["atlas_mensagens_r16.html#mensagens","atlas_lote_r8.html#CARD-023","atlas_mensagens_r16.html#mosaico"],"status":"core_mechanics_verified_with_declared_gap"}}
class H(SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
s=ThreadingHTTPServer(('127.0.0.1',0),partial(H,directory=str(root/'web')));Thread(target=s.serve_forever,daemon=True).start();origin=f'http://127.0.0.1:{s.server_port}'
try:
 with sync_playwright() as pw:
  b=pw.chromium.launch();p=b.new_page();err=[];p.on('pageerror',lambda e:err.append(str(e)))
  p.goto(origin+'/oficina.html');expect(p.locator('#summary')).to_contain_text(str(ledger['counts']['effectiveAtlasCards'])+' fichas')
  assert p.evaluate('Object.keys(ATLAS_INDEX).length')==225 and p.evaluate('Object.values(ATLAS_INDEX).filter(x=>x.aprovados?.length).length')==0
  for id,e in triplets.items():
   r=next(x for x in matrix['references'] if id in x['ids']);assert r['faithful']['status']==e['status'] and r['inspiredA']['status']==r['inspiredB']['status']=='native_ci_pass'
   assert p.evaluate('(id)=>ATLAS_INDEX[id].prototipos',id)==e['names']
   for route,name in zip(e['routes'],e['names']):
    link=p.locator(f'a[href="{route}"]');expect(link).to_have_count(1);expect(link).to_have_text(name)
  assert not err,err;b.close()
finally:s.shutdown();s.server_close()
print('Triplets Hanabi/Coup/Love Letter classic: 9 native routes, explicit gap, no approvals')
