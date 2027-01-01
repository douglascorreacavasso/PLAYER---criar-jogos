import hashlib,json,subprocess
from pathlib import Path
root=Path(__file__).resolve().parents[1];repo=root.parent
manifest=json.loads((root/'web/assets/pbr-cc0-reference/MANIFEST.json').read_text());canon=json.loads((root/'web/data/fotriz-pbr-sources.json').read_text());assert len(manifest['maps'])==8 and len(manifest['held'])==5 and manifest['license']=='CC0-1.0'
for m in manifest['maps']:
 p=repo/m['path'];raw=p.read_bytes();assert len(raw)==m['size'] and hashlib.sha256(raw).hexdigest()==m['sha256'] and hashlib.md5(raw).hexdigest()==m['md5'];assert subprocess.check_output(['git','hash-object',str(p)],cwd=repo,text=True).strip()==m['git_blob_sha'];q=next(x for x in canon['maps'] if x['file']==m['file']);assert q['sha256']==m['sha256'] and q['role']==m['role'] and q['channel']==m['channel']
folder=root/'web/assets/pbr-cc0-reference';assert {p.name for p in folder.iterdir()}=={'MANIFEST.json'}|{x['file'] for x in manifest['maps']};assert not any((folder/x['file']).exists() for x in manifest['held'])
ledger=json.loads((root/'experiencias/catalogo_jogos_cobertura_20270101.json').read_text());matrix=json.loads((root/'experiencias/catalogo_fidelidade_tripletes_20270101.json').read_text());assert ledger['counts']['effectiveAtlasCards']==127 and ledger['counts']['totalUniqueCoveredCandidate']==58 and ledger['counts']['unimplemented']==98;assert matrix['referenceCount']==156 and matrix['summary']['faithfulCommercialParityVerified']==0
tx=next(x for x in matrix['references'] if 'WEB-022' in x['ids']);assert tx['faithful']['status']=='partial_core_prototype' and tx['faithful']['ci']==53176989791 and tx['observedLearning']['profile']=='observed063r3' and not tx['observedLearning']['fullCoverage']
net=next(x for x in matrix['references'] if 'WEB-032' in x['ids']);assert net['observedLearning']['status']=='partial_incomplete_coverage' and not net['observedLearning']['runtimePromoted']
g=json.loads((root/'web/data/player_learning_graph.json').read_text());assert len(g['nodes'])==103 and len(g['edges'])==210 and g['neural_weights_updated']==False
print('8 exact CC0 files and git objects; 5 vaulted excluded; 127/58/98 intact; optional learning, no full parity.')

r=json.loads((repo/'experiencias/estudo_go_logico_r30.json').read_text());assert r['proved']['ci']==53190433270 and r['proved']['commit']=='39ad3f58a68f8e22c1ac6f6bdc23442d9088aeb5' and r['proved']['interactive_games']==3 and not r['proved']['benchmarkGain'] and len(r['screens'])==3
go=next(x for x in matrix['references'] if 'NEW-030' in x['ids']);assert go['faithful']['status']=='core_mechanics_verified' and go['inspiredA']['status']==go['inspiredB']['status']=='native_ci_pass'
assert matrix['summary']['faithfulCoreTripletsVerified']==4
memory=json.loads(subprocess.check_output(['python','-B',str(repo/'scripts/memoria_cumulativa.py'),'experiencias/estudo_go_logico_r30.json'],cwd=repo,text=True))
assert any(x['origem']=='grafo#new030_logical_go_r30' for x in memory['indice'])
assert any(x['origem']=='experiencias/estudo_go_logico_r30.json' for x in memory['indice'])
print('Go receipt and native cumulative memory index validated; no neural weight change or external benchmark.')
