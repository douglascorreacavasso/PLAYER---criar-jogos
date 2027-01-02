import hashlib,json,subprocess
from pathlib import Path
root=Path(__file__).resolve().parents[1];repo=root.parent
manifest=json.loads((root/'web/assets/pbr-cc0-reference/MANIFEST.json').read_text());canon=json.loads((root/'web/data/fotriz-pbr-sources.json').read_text());assert len(manifest['maps'])==8 and len(manifest['held'])==5 and manifest['license']=='CC0-1.0'
for m in manifest['maps']:
 p=repo/m['path'];raw=p.read_bytes();assert len(raw)==m['size'] and hashlib.sha256(raw).hexdigest()==m['sha256'] and hashlib.md5(raw).hexdigest()==m['md5'];assert subprocess.check_output(['git','hash-object',str(p)],cwd=repo,text=True).strip()==m['git_blob_sha'];q=next(x for x in canon['maps'] if x['file']==m['file']);assert q['sha256']==m['sha256'] and q['role']==m['role'] and q['channel']==m['channel']
folder=root/'web/assets/pbr-cc0-reference';assert {p.name for p in folder.iterdir()}=={'MANIFEST.json'}|{x['file'] for x in manifest['maps']};assert not any((folder/x['file']).exists() for x in manifest['held'])
ledger=json.loads((root/'experiencias/catalogo_jogos_cobertura_20270101.json').read_text());matrix=json.loads((root/'experiencias/catalogo_fidelidade_tripletes_20270101.json').read_text());assert ledger['counts']['effectiveAtlasCards']==174 and ledger['counts']['totalUniqueCoveredCandidate']==105 and ledger['counts']['unimplemented']==51;assert matrix['referenceCount']==156 and matrix['summary']['faithfulCommercialParityVerified']==0
tx=next(x for x in matrix['references'] if 'WEB-022' in x['ids']);assert tx['faithful']['status']=='partial_core_prototype' and tx['faithful']['ci']==53176989791 and tx['observedLearning']['profile']=='observed063r3' and not tx['observedLearning']['fullCoverage']
net=next(x for x in matrix['references'] if 'WEB-032' in x['ids']);assert net['observedLearning']['status']=='partial_incomplete_coverage' and not net['observedLearning']['runtimePromoted']
g=json.loads((root/'web/data/player_learning_graph.json').read_text());assert len(g['nodes'])==150 and len(g['edges'])==304 and g['neural_weights_updated']==False
print('8 exact CC0 files and git objects; 5 vaulted excluded; 174/105/51 intact; optional learning, no full parity.')

r=json.loads((repo/'experiencias/estudo_go_logico_r30.json').read_text());assert r['proved']['ci']==53190433270 and r['proved']['commit']=='39ad3f58a68f8e22c1ac6f6bdc23442d9088aeb5' and r['proved']['interactive_games']==3 and not r['proved']['benchmarkGain'] and len(r['screens'])==3
go=next(x for x in matrix['references'] if 'NEW-030' in x['ids']);assert go['faithful']['status']=='core_mechanics_verified' and go['inspiredA']['status']==go['inspiredB']['status']=='native_ci_pass'
assert matrix['summary']['faithfulCoreTripletsVerified']==4
memory=json.loads(subprocess.check_output(['python','-B',str(repo/'scripts/memoria_cumulativa.py'),'experiencias/estudo_go_logico_r30.json'],cwd=repo,text=True))
assert any(x['origem']=='grafo#new030_logical_go_r30' for x in memory['indice'])
assert any(x['origem']=='experiencias/estudo_go_logico_r30.json' for x in memory['indice'])
print('Go receipt and native cumulative memory index validated; no neural weight change or external benchmark.')

selos=next(x for x in matrix['references'] if 'NEW-037' in x['ids'])
assert selos['faithful']['status']=='partial_core_prototype' and selos['inspiredA']['status']==selos['inspiredB']['status']=='native_ci_pass'
assert matrix['summary']['partialCoreTripletsWithTwoInspired']==57
s=json.loads((repo/'experiencias/estudo_selos_r31.json').read_text())
assert s['proved']['ci']==53191716962 and s['proved']['commit']=='742ccf5f3b5639696e362952c17af960310d9f69' and s['proved']['native_test_groups']==6 and s['proved']['interactive_games']==3 and not s['proved']['benchmarkGain']
assert [q['win']['removed'] for q in s['screens']]==[144,5,16] and all(q['win']['status']=='won' and q['loss']['status']=='lost' for q in s['screens'])
memory=json.loads(subprocess.check_output(['python','-B',str(repo/'scripts/memoria_cumulativa.py'),'experiencias/estudo_selos_r31.json'],cwd=repo,text=True))
assert any(x['origem']=='grafo#new037_selos_r31' for x in memory['indice'])
assert any(x['origem']=='experiencias/estudo_selos_r31.json' for x in memory['indice'])
print('Selos receipt and cumulative memory index verified; commercial parity remains unproved.')

xadrez=next(x for x in matrix['references'] if 'NEW-029' in x['ids'])
assert xadrez['faithful']['status']=='partial_core_prototype' and xadrez['inspiredA']['status']==xadrez['inspiredB']['status']=='native_ci_pass'
r=json.loads((repo/'experiencias/estudo_xadrez_r32.json').read_text())
assert r['proved']['ci']==53302896239 and r['proved']['commit']=='3df29c7b36c9e45399ce2b6cbe001b07e943581a' and r['proved']['native_test_groups']==9 and r['proved']['perft']==[20,400,8902] and r['proved']['interactive_games']==3 and not r['proved']['benchmarkGain']
a,b,c=r['screens'];assert a['win']['winner']=='w' and a['loss']['winner']=='b' and a['win']['status']==a['loss']['status']=='mate' and len(b['win']['visited'])==3 and len(c['win']['queens'])==8 and b['loss']['status']==c['loss']['status']=='lost'
memory=json.loads(subprocess.check_output(['python','-B',str(repo/'scripts/memoria_cumulativa.py'),'experiencias/estudo_xadrez_r32.json'],cwd=repo,text=True))
assert any(x['origem']=='grafo#new029_xadrez_r32' for x in memory['indice'])
assert any(x['origem']=='experiencias/estudo_xadrez_r32.json' for x in memory['indice'])
print('Xadrez receipt and cumulative memory verified; software render not GPU FPS, no commercial parity.')

cartas=next(x for x in matrix['references'] if 'CARD-001' in x['ids'])
assert cartas['faithful']['status']=='partial_core_prototype' and cartas['inspiredA']['status']==cartas['inspiredB']['status']=='native_ci_pass'
r=json.loads((repo/'experiencias/estudo_cartas_r33.json').read_text());assert r['proved']['ci']==53304595898 and r['proved']['commit']=='2729aa78c26f1e9b2196abe9d47e78ee79eb7e12' and r['proved']['native_test_groups']==7 and r['proved']['interactive_games']==3
a,b,c=r['screens'];assert a['win']['found']==[13,13,13,13] and a['loss']['passes']==2 and c['win']['total']==22 and all(q['win']['status']=='won' and q['loss']['status']=='lost' for q in r['screens'])
memory=json.loads(subprocess.check_output(['python','-B',str(repo/'scripts/memoria_cumulativa.py'),'experiencias/estudo_cartas_r33.json'],cwd=repo,text=True))
assert any(x['origem']=='grafo#card001_cartas_r33' for x in memory['indice'])
assert any(x['origem']=='experiencias/estudo_cartas_r33.json' for x in memory['indice'])
print('Cartas receipt and cumulative memory verified; no commercial parity.')

elem=next(x for x in matrix['references'] if 'NEW-023' in x['ids'])
assert elem['faithful']['status']=='partial_core_prototype' and elem['inspiredA']['status']==elem['inspiredB']['status']=='native_ci_pass'
r=json.loads((repo/'experiencias/estudo_elementos_r34.json').read_text());assert r['proved']['ci']==53306046811 and r['proved']['commit']=='6ccf712aa8de02e57ab077492695824eb72abd05' and r['proved']['native_test_groups']==7 and r['proved']['interactive_games']==3
a,b,c=r['screens'];assert a['win']['known']==20 and a['loss']['energy']==0 and b['win']['stock']['painel']==2 and b['win']['stock']['reserva']==1 and c['win']['lit']==9 and all(q['win']['status']=='won' and q['loss']['status']=='lost' for q in r['screens'])
memory=json.loads(subprocess.check_output(['python','-B',str(repo/'scripts/memoria_cumulativa.py'),'experiencias/estudo_elementos_r34.json'],cwd=repo,text=True))
assert any(x['origem']=='grafo#new023_elementos_r34' for x in memory['indice'])
assert any(x['origem']=='experiencias/estudo_elementos_r34.json' for x in memory['indice'])
print('Elementos receipt and cumulative memory verified; no commercial parity.')

enigma=next(x for x in matrix['references'] if 'NEW-035' in x['ids'])
assert enigma['faithful']['status']=='partial_core_prototype' and enigma['inspiredA']['status']==enigma['inspiredB']['status']=='native_ci_pass'
r=json.loads((repo/'experiencias/estudo_enigmas_r35.json').read_text());assert r['proved']['ci']==53307244646 and r['proved']['commit']=='056a3c1cefd77b96aa47a4647ac8de061e65379a' and r['proved']['native_test_groups']==6 and r['proved']['interactive_games']==3
a,b,c=r['screens'];assert list(map(len,a['win']['found']))==[5,5] and a['loss']['errors']==4 and b['win']['marks']==[2,4,7] and c['win']['order']==[0,1,2,3] and all(q['win']['status']=='won' and q['loss']['status']=='lost' for q in r['screens'])
memory=json.loads(subprocess.check_output(['python','-B',str(repo/'scripts/memoria_cumulativa.py'),'experiencias/estudo_enigmas_r35.json'],cwd=repo,text=True))
assert any(x['origem']=='grafo#new035_enigmas_r35' for x in memory['indice'])
assert any(x['origem']=='experiencias/estudo_enigmas_r35.json' for x in memory['indice'])
print('Enigmas receipt and cumulative memory verified; no commercial parity.')

orb=next(x for x in matrix['references'] if 'NEW-002' in x['ids'])
assert orb['faithful']['status']=='partial_core_prototype' and orb['inspiredA']['status']==orb['inspiredB']['status']=='native_ci_pass'
r=json.loads((repo/'experiencias/estudo_orbita_r36.json').read_text());assert r['proved']['ci']==53308946949 and r['proved']['commit']=='b95e4bec009bdf7474b5cd71174b34d1f14211cd' and r['proved']['native_test_groups']==7 and r['proved']['interactive_games']==3
a,b,c=r['screens'];assert a['win']['mass']==34 and a['loss']['mass']==0 and a['win']['eatenBots']==1 and b['win']['delivered']==3 and c['win']['blocks']==6 and all(q['win']['status']=='won' and q['loss']['status']=='lost' for q in r['screens'])
memory=json.loads(subprocess.check_output(['python','-B',str(repo/'scripts/memoria_cumulativa.py'),'experiencias/estudo_orbita_r36.json'],cwd=repo,text=True))
assert any(x['origem']=='grafo#new002_orbita_r36' for x in memory['indice'])
assert any(x['origem']=='experiencias/estudo_orbita_r36.json' for x in memory['indice'])
print('Orbita receipt and cumulative memory verified; no commercial parity.')

dist=next(x for x in matrix['references'] if 'NEW-041' in x['ids'])
assert dist['faithful']['status']=='partial_core_prototype' and dist['inspiredA']['status']==dist['inspiredB']['status']=='native_ci_pass'
r=json.loads((repo/'experiencias/estudo_distrito_r37.json').read_text());assert r['proved']['ci']==53310236238 and r['proved']['commit']=='b03022be795a19894cd97ed7e34a378024113480' and r['proved']['native_test_groups']==7 and r['proved']['interactive_games']==3
a,b,c=r['screens'];assert a['win']['earned']==184 and a['win']['time']==40 and a['loss']['earned']==0 and b['win']['done']==[0,1,2] and b['win']['time']==7 and c['win']['lots'].count('home')==3 and c['win']['permits']==0 and all(q['win']['status']=='won' and q['loss']['status']=='lost' for q in r['screens'])
memory=json.loads(subprocess.check_output(['python','-B',str(repo/'scripts/memoria_cumulativa.py'),'experiencias/estudo_distrito_r37.json'],cwd=repo,text=True))
assert any(x['origem']=='grafo#new041_distrito_r37' for x in memory['indice'])
assert any(x['origem']=='experiencias/estudo_distrito_r37.json' for x in memory['indice'])
print('Distrito receipt and cumulative memory verified; no commercial parity.')

pista=next(x for x in matrix['references'] if 'NEW-025' in x['ids'])
assert pista['faithful']['status']=='partial_core_prototype' and pista['inspiredA']['status']==pista['inspiredB']['status']=='native_ci_pass'
r=json.loads((repo/'experiencias/estudo_pista_r38.json').read_text());assert r['proved']['ci']==53311506094 and r['proved']['commit']=='495d10bbd840e54627b906f22107c01cae95a8fb' and r['proved']['native_test_groups']==6 and r['proved']['interactive_games']==3
a,b,c=r['screens'];assert a['win']['tokens']==12 and a['win']['distance']==48 and a['loss']['actions']==1 and b['win']['round']==2 and b['loss']['errors']==3 and c['win']['island']==5 and all(q['win']['status']=='won' and q['loss']['status']=='lost' for q in r['screens'])
memory=json.loads(subprocess.check_output(['python','-B',str(repo/'scripts/memoria_cumulativa.py'),'experiencias/estudo_pista_r38.json'],cwd=repo,text=True))
assert any(x['origem']=='grafo#new025_pista_r38' for x in memory['indice'])
assert any(x['origem']=='experiencias/estudo_pista_r38.json' for x in memory['indice'])
print('Pista receipt and cumulative memory verified; no commercial parity.')

orvalho=next(x for x in matrix['references'] if 'NEW-040' in x['ids'])
assert orvalho['faithful']['status']=='partial_core_prototype' and orvalho['inspiredA']['status']==orvalho['inspiredB']['status']=='native_ci_pass'
r=json.loads((repo/'experiencias/estudo_orvalho_r39.json').read_text());assert r['proved']['ci']==53312753618 and r['proved']['commit']=='444dc937c88a322dd46f8a6709f4e7f25048a7db' and r['proved']['native_test_groups']==6 and r['proved']['interactive_games']==3
a,b,c=r['screens'];assert a['win']['wave']==3 and a['win']['pops']==12 and a['win']['leaks']==0 and a['loss']['lives']==0 and 2 in b['win']['route'] and 2 not in b['loss']['route'] and c['win']['day']==6 and c['win']['health']==[1,2,2] and all(q['win']['status']=='won' and q['loss']['status']=='lost' for q in r['screens'])
memory=json.loads(subprocess.check_output(['python','-B',str(repo/'scripts/memoria_cumulativa.py'),'experiencias/estudo_orvalho_r39.json'],cwd=repo,text=True))
assert any(x['origem']=='grafo#new040_orvalho_r39' for x in memory['indice'])
assert any(x['origem']=='experiencias/estudo_orvalho_r39.json' for x in memory['indice'])
print('Orvalho receipt and cumulative memory verified; no commercial parity.')

ambar=next(x for x in matrix['references'] if 'NEW-022' in x['ids'])
assert ambar['faithful']['status']=='partial_core_prototype' and ambar['inspiredA']['status']==ambar['inspiredB']['status']=='native_ci_pass'
r=json.loads((repo/'experiencias/estudo_ambar_r40.json').read_text());assert r['proved']['ci']==53314083815 and r['proved']['commit']=='49161d9101621fea09b3fcd3d7e4ae4cde379648' and r['proved']['native_test_groups']==6 and r['proved']['interactive_games']==3
a,b,c=r['screens'];assert a['win']['score']==120 and a['win']['merges']==7 and a['win']['highest']==4 and b['win']['delivered']==6 and b['win']['boxes']==[2,2,2] and c['win']['lit']==[0,3,12,15] and all(q['win']['status']=='won' and q['loss']['status']=='lost' for q in r['screens'])
memory=json.loads(subprocess.check_output(['python','-B',str(repo/'scripts/memoria_cumulativa.py'),'experiencias/estudo_ambar_r40.json'],cwd=repo,text=True))
assert any(x['origem']=='grafo#new022_ambar_r40' for x in memory['indice'])
assert any(x['origem']=='experiencias/estudo_ambar_r40.json' for x in memory['indice'])
print('Ambar receipt and cumulative memory verified; no commercial parity.')

tinta=next(x for x in matrix['references'] if 'NEW-004' in x['ids'])
assert tinta['faithful']['status']=='partial_core_prototype' and tinta['inspiredA']['status']==tinta['inspiredB']['status']=='native_ci_pass'
r=json.loads((repo/'experiencias/estudo_tinta_r41.json').read_text());assert r['proved']['ci']==53315437796 and r['proved']['commit']=='954be41517f8375ee6409da6e2a01961ca17a902' and r['proved']['native_test_groups']==6 and r['proved']['interactive_games']==3
a,b,c=r['screens'];assert len(a['win']['owned'])==14 and a['win']['captures']==10 and a['loss']['trail']==[17] and all(b['win']['water']['gardens']) and not b['win']['water']['drain'] and c['win']['covered']==[0,12,24] and all(q['win']['status']=='won' and q['loss']['status']=='lost' for q in r['screens'])
memory=json.loads(subprocess.check_output(['python','-B',str(repo/'scripts/memoria_cumulativa.py'),'experiencias/estudo_tinta_r41.json'],cwd=repo,text=True))
assert any(x['origem']=='grafo#new004_tinta_r41' for x in memory['indice'])
assert any(x['origem']=='experiencias/estudo_tinta_r41.json' for x in memory['indice'])
print('Tinta receipt and cumulative memory verified; no commercial parity.')

prismas=next(x for x in matrix['references'] if 'CARD-031' in x['ids'])
assert prismas['faithful']['status']=='partial_core_prototype' and prismas['inspiredA']['status']==prismas['inspiredB']['status']=='native_ci_pass'
r=json.loads((repo/'experiencias/estudo_prismas_r42.json').read_text());assert r['proved']['ci']==53316584990 and r['proved']['commit']=='a11fa9879a8b38fac56f3fd9446361aea7666be6' and r['proved']['native_test_groups']==6 and r['proved']['interactive_games']==3
a,b,c=r['screens'];assert len(a['win']['found'])==4 and a['loss']['errors']==3 and b['win']['matrix']==[0,1,2,1,2,0,2,0,1] and c['win']['channel']==[0,1,2] and c['win']['phase']==[1,2,2] and all(q['win']['status']=='won' and q['loss']['status']=='lost' for q in r['screens'])
memory=json.loads(subprocess.check_output(['python','-B',str(repo/'scripts/memoria_cumulativa.py'),'experiencias/estudo_prismas_r42.json'],cwd=repo,text=True))
assert any(x['origem']=='grafo#card031_prismas_r42' for x in memory['indice'])
assert any(x['origem']=='experiencias/estudo_prismas_r42.json' for x in memory['indice'])
print('Prismas receipt and cumulative memory verified; no commercial parity.')

filamento=next(x for x in matrix['references'] if 'NEW-003' in x['ids'])
assert filamento['faithful']['status']=='partial_core_prototype' and filamento['inspiredA']['status']==filamento['inspiredB']['status']=='native_ci_pass'
r=json.loads((repo/'experiencias/estudo_filamento_r43.json').read_text());assert r['proved']['ci']==53317887612 and r['proved']['commit']=='5de49a9bef8a75d5a86b09a8a80feceeb997fe7c' and r['proved']['native_test_groups']==6 and r['proved']['interactive_games']==3
a,b,c=r['screens'];assert len(a['win']['body'])==8 and a['win']['eaten']==5 and a['rival_defeat']['defeated']==1 and a['rival_defeat']['rival']==[] and b['win']['connected'] and c['win']['queue']==[1,5,0,2,3,4] and all(q['win']['status']=='won' and q['loss']['status']=='lost' for q in r['screens'])
memory=json.loads(subprocess.check_output(['python','-B',str(repo/'scripts/memoria_cumulativa.py'),'experiencias/estudo_filamento_r43.json'],cwd=repo,text=True))
assert any(x['origem']=='grafo#new003_filamento_r43' for x in memory['indice'])
assert any(x['origem']=='experiencias/estudo_filamento_r43.json' for x in memory['indice'])
print('Filamento receipt and cumulative memory verified; no commercial parity.')

camaras=next(x for x in matrix['references'] if 'CARD-003' in x['ids'])
assert camaras['faithful']['status']=='partial_core_prototype' and camaras['inspiredA']['status']==camaras['inspiredB']['status']=='native_ci_pass'
r=json.loads((repo/'experiencias/estudo_camaras_r44.json').read_text());assert r['proved']['ci']==53319461230 and r['proved']['commit']=='1b5f1e0048670f78ac25812b309abd7fe5900d3b' and r['proved']['native_test_groups']==6 and r['proved']['interactive_games']==3
a,b,c=r['screens'];assert a['win']['found']==[13,13,13,13] and a['win']['moves']==54 and a['loss']['repeats']==3 and b['win']['delivered']==[0,1,2,3,4,5] and c['win']['towers']==[[],[],[4,3,2,1]] and c['win']['moves']==15 and all(q['win']['status']=='won' and q['loss']['status']=='lost' for q in r['screens'])
memory=json.loads(subprocess.check_output(['python','-B',str(repo/'scripts/memoria_cumulativa.py'),'experiencias/estudo_camaras_r44.json'],cwd=repo,text=True))
assert any(x['origem']=='grafo#card003_camaras_r44' for x in memory['indice'])
assert any(x['origem']=='experiencias/estudo_camaras_r44.json' for x in memory['indice'])
print('Camaras receipt and cumulative memory verified; no commercial parity.')

gabinete=next(x for x in matrix['references'] if 'NEW-034' in x['ids'])
assert gabinete['faithful']['status']=='partial_core_prototype' and gabinete['inspiredA']['status']==gabinete['inspiredB']['status']=='native_ci_pass'
r=json.loads((repo/'experiencias/estudo_gabinete_r45.json').read_text());assert r['proved']['ci']==53320552122 and r['proved']['commit']=='6ec0a42ae2713a649ee4a28f520e4e85f08afc83' and r['proved']['native_test_groups']==6 and r['proved']['interactive_games']==3
a,b,c=r['screens'];assert a['win']['lens'] and a['win']['drawer'] and a['win']['token'] and a['win']['inserted'] and a['win']['lid'] and a['loss']['errors']==3 and b['win']['phase']==[2,3,1] and c['win']['light']['path']==[10,11,12,7,2,3,4,9,14,19,24] and c['win']['light']['hit'] and all(q['win']['status']=='won' and q['loss']['status']=='lost' for q in r['screens'])
memory=json.loads(subprocess.check_output(['python','-B',str(repo/'scripts/memoria_cumulativa.py'),'experiencias/estudo_gabinete_r45.json'],cwd=repo,text=True))
assert any(x['origem']=='grafo#new034_gabinete_r45' for x in memory['indice'])
assert any(x['origem']=='experiencias/estudo_gabinete_r45.json' for x in memory['indice'])
print('Gabinete receipt and cumulative memory verified; no commercial parity.')

vale=next(x for x in matrix['references'] if 'NEW-036' in x['ids'])
assert vale['faithful']['status']=='partial_core_prototype' and vale['inspiredA']['status']==vale['inspiredB']['status']=='native_ci_pass'
r=json.loads((repo/'experiencias/estudo_vale_r46.json').read_text());assert r['proved']['ci']==53321615009 and r['proved']['commit']=='a8fcf543bf63e3507c00ea7f126c3b8c28bf6a9c' and r['proved']['native_test_groups']==6 and r['proved']['interactive_games']==3
a,b,c=r['screens'];assert len(a['win']['placed'])==9 and all(v==0 for v in a['win']['rot']) and a['loss']['errors']==3 and b['win']['slide']==[1,2,3,4,5,6,7,8,0] and b['win']['moves']==8 and c['win']['matched'] and all(q['win']['status']=='won' and q['loss']['status']=='lost' for q in r['screens'])
memory=json.loads(subprocess.check_output(['python','-B',str(repo/'scripts/memoria_cumulativa.py'),'experiencias/estudo_vale_r46.json'],cwd=repo,text=True))
assert any(x['origem']=='grafo#new036_vale_r46' for x in memory['indice'])
assert any(x['origem']=='experiencias/estudo_vale_r46.json' for x in memory['indice'])
print('Vale receipt and cumulative memory verified; no commercial parity.')

ipes=next(x for x in matrix['references'] if 'WEB-034' in x['ids'])
assert ipes['faithful']['status']=='partial_core_prototype' and ipes['inspiredA']['status']==ipes['inspiredB']['status']=='native_ci_pass'
r=json.loads((repo/'experiencias/estudo_ipes_r47.json').read_text());assert r['proved']['ci']==53322826581 and r['proved']['commit']=='75141f4e697bfd88e1b7241ad3007a2e2fde9e60' and r['proved']['native_test_groups']==6 and r['proved']['interactive_games']==3
a,b,c=r['screens'];assert a['win']['rod'] and a['win']['bench'] and a['win']['delivered'] and a['win']['placed'] and a['win']['clock']==18 and a['loss']['clock']==24 and b['win']['growth']==[3,4,3] and b['win']['water']==1 and len(c['win']['furniture'])==3 and c['win']['path'] and all(q['win']['status']=='won' and q['loss']['status']=='lost' for q in r['screens'])
memory=json.loads(subprocess.check_output(['python','-B',str(repo/'scripts/memoria_cumulativa.py'),'experiencias/estudo_ipes_r47.json'],cwd=repo,text=True))
assert any(x['origem']=='grafo#web034_ipes_r47' for x in memory['indice'])
assert any(x['origem']=='experiencias/estudo_ipes_r47.json' for x in memory['indice'])
print('Ipes receipt and cumulative memory verified; no commercial parity.')

constelacoes=next(x for x in matrix['references'] if 'NEW-043' in x['ids'])
assert constelacoes['faithful']['status']=='partial_core_prototype' and constelacoes['inspiredA']['status']==constelacoes['inspiredB']['status']=='native_ci_pass'
r=json.loads((repo/'experiencias/estudo_constelacoes_r48.json').read_text());assert r['proved']['ci']==53324647606 and r['proved']['commit']=='3071180f4447fc23bc9351c94863f0518ad8baca' and r['proved']['native_test_groups']==6 and r['proved']['interactive_games']==3
a,b,c=r['screens'];assert a['win']['total']==350 and [q['points'] for q in a['win']['played']]==[40,140,170] and a['loss']['total']==20 and b['win']['moduleStats']=={'cost':6,'power':18} and c['win']['contract']==3 and len(c['win']['pigUsed'])==6 and all(q['win']['status']=='won' and q['loss']['status']=='lost' for q in r['screens'])
memory=json.loads(subprocess.check_output(['python','-B',str(repo/'scripts/memoria_cumulativa.py'),'experiencias/estudo_constelacoes_r48.json'],cwd=repo,text=True))
assert any(x['origem']=='grafo#new043_constelacoes_r48' for x in memory['indice'])
assert any(x['origem']=='experiencias/estudo_constelacoes_r48.json' for x in memory['indice'])
print('Constelacoes receipt and cumulative memory verified; no commercial parity.')

mares=next(x for x in matrix['references'] if 'NEW-006' in x['ids'])
assert mares['faithful']['status']=='partial_core_prototype' and mares['inspiredA']['status']==mares['inspiredB']['status']=='native_ci_pass'
r=json.loads((repo/'experiencias/estudo_mares_r49.json').read_text());assert r['proved']['ci']==53325900307 and r['proved']['commit']=='8231812297a68c46b3dcd09f3cba07e22e738d2f' and r['proved']['native_test_groups']==7 and r['proved']['interactive_games']==3
a,b,c=r['screens'];assert a['win']['pos']==12 and a['win']['jumps']==3 and a['win']['rivals']==[6,5] and a['loss']['hits']==11 and b['win']['garden']==[2,3,2] and b['win']['water']==1 and c['win']['visited']==[1,2,3] and c['win']['fuel']==0 and all(q['win']['status']=='won' and q['loss']['status']=='lost' for q in r['screens'])
memory=json.loads(subprocess.check_output(['python','-B',str(repo/'scripts/memoria_cumulativa.py'),'experiencias/estudo_mares_r49.json'],cwd=repo,text=True))
assert any(x['origem']=='grafo#new006_mares_r49' for x in memory['indice'])
assert any(x['origem']=='experiencias/estudo_mares_r49.json' for x in memory['indice'])
print('Mares receipt and cumulative memory verified; no commercial parity.')

aurora=next(x for x in matrix['references'] if 'WEB-031' in x['ids'])
assert aurora['faithful']['status']=='partial_core_prototype' and aurora['inspiredA']['status']==aurora['inspiredB']['status']=='native_ci_pass'
r=json.loads((repo/'experiencias/estudo_aurora_r50.json').read_text());assert r['proved']['ci']==53326795355 and r['proved']['commit']=='f6122510f4d158b1655e116e52c9159f2c796403' and r['proved']['native_test_groups']==7 and r['proved']['interactive_games']==3
a,b,c=r['screens'];assert a['win']['vote']==1 and a['loss']['vote']==0 and a['taskwin']['completed']==[1,2,3] and a['taskwin']['status']=='won' and b['win']['frequency']==[2,1,3,2] and b['win']['energy']==4 and c['win']['assign']==[1,2,0] and all(q['win']['status']=='won' and q['loss']['status']=='lost' for q in r['screens'])
memory=json.loads(subprocess.check_output(['python','-B',str(repo/'scripts/memoria_cumulativa.py'),'experiencias/estudo_aurora_r50.json'],cwd=repo,text=True))
assert any(x['origem']=='grafo#web031_aurora_r50' for x in memory['indice'])
assert any(x['origem']=='experiencias/estudo_aurora_r50.json' for x in memory['indice'])
print('Aurora receipt and cumulative memory verified; no commercial parity.')

lumen=next(x for x in matrix['references'] if 'WEB-019' in x['ids'])
assert lumen['faithful']['status']=='partial_core_prototype' and lumen['inspiredA']['status']==lumen['inspiredB']['status']=='native_ci_pass'
r=json.loads((repo/'experiencias/estudo_lumen_r51.json').read_text());assert r['proved']['ci']==53327726775 and r['proved']['commit']=='544ffc90c02c30559cb29d36459cabff11f98520' and r['proved']['native_test_groups']==7 and r['proved']['interactive_games']==3
a,b,c=r['screens'];assert a['win']['upgrade'] and a['win']['shelter'] and a['win']['mined']==9 and a['win']['energy']==6 and a['loss']['energy']==0 and b['win']['found']==[1,7,12] and b['loss']['sampleBudget']==0 and c['win']['blocks']==[0,1,4,2,3,5] and c['loss']['blocks']==[] and all(q['win']['status']=='won' and q['loss']['status']=='lost' for q in r['screens'])
memory=json.loads(subprocess.check_output(['python','-B',str(repo/'scripts/memoria_cumulativa.py'),'experiencias/estudo_lumen_r51.json'],cwd=repo,text=True))
assert any(x['origem']=='grafo#web019_lumen_r51' for x in memory['indice'])
assert any(x['origem']=='experiencias/estudo_lumen_r51.json' for x in memory['indice'])
print('Lumen receipt and cumulative memory verified; no commercial parity.')

cobre=next(x for x in matrix['references'] if 'HYB-014' in x['ids'])
assert cobre['faithful']['status']=='partial_core_prototype' and cobre['inspiredA']['status']==cobre['inspiredB']['status']=='native_ci_pass'
r=json.loads((repo/'experiencias/estudo_cobre_r52.json').read_text());assert r['proved']['ci']==53328801181 and r['proved']['commit']=='a3c1a8b002254399ba7c841d99499f5b11d2e13e' and r['proved']['native_test_groups']==7 and r['proved']['interactive_games']==3
a,b,c=r['screens'];assert a['win']['stock']==[2,2,1,5] and a['win']['generated']==16 and a['win']['ticks']==8 and a['loss']['stock'][3]==2 and b['win']['delivered']==[0,1,2,3,4,5] and c['win']['allocation']==[3,2,1] and c['win']['phase']==3 and all(q['win']['status']=='won' and q['loss']['status']=='lost' for q in r['screens'])
memory=json.loads(subprocess.check_output(['python','-B',str(repo/'scripts/memoria_cumulativa.py'),'experiencias/estudo_cobre_r52.json'],cwd=repo,text=True))
assert any(x['origem']=='grafo#hyb014_cobre_r52' for x in memory['indice'])
assert any(x['origem']=='experiencias/estudo_cobre_r52.json' for x in memory['indice'])
print('Cobre receipt and cumulative memory verified; no commercial parity.')

folhas=next(x for x in matrix['references'] if 'CARD-009' in x['ids'])
assert folhas['faithful']['status']=='partial_core_prototype' and folhas['inspiredA']['status']==folhas['inspiredB']['status']=='native_ci_pass'
r=json.loads((repo/'experiencias/estudo_folhas_r53.json').read_text());assert r['proved']['ci']==53329972796 and r['proved']['commit']=='86fcd241e6d557830990a4092af74d9309def6ad' and r['proved']['native_test_groups']==7 and r['proved']['interactive_games']==3
a,b,c=r['screens'];assert a['win']['scores']==[0,1,21,4] and a['loss']['scores']==[7,1,18,0] and len(a['win']['history'])==13 and len({x['card'] for t in a['win']['history'] for x in t['cards']})==52 and b['win']['delivered']==[0,1,3,2,0,3] and b['win']['usedReserve'] and c['win']['slots']==[[1,6],[2,5],[3,4]] and all(q['win']['status']=='won' and q['loss']['status']=='lost' for q in r['screens'])
memory=json.loads(subprocess.check_output(['python','-B',str(repo/'scripts/memoria_cumulativa.py'),'experiencias/estudo_folhas_r53.json'],cwd=repo,text=True))
assert any(x['origem']=='grafo#card009_folhas_r53' for x in memory['indice'])
assert any(x['origem']=='experiencias/estudo_folhas_r53.json' for x in memory['indice'])
print('Folhas receipt and cumulative memory verified; no commercial parity.')

mercado=next(x for x in matrix['references'] if 'HYB-012' in x['ids'])
assert mercado['faithful']['status']=='partial_core_prototype' and mercado['inspiredA']['status']==mercado['inspiredB']['status']=='native_ci_pass'
r=json.loads((repo/'experiencias/estudo_mercado_r54.json').read_text());assert r['proved']['ci']==53330975996 and r['proved']['commit']=='0ea15d52f2937dc90060c8a3c0cf908cc578e8f2' and r['proved']['native_test_groups']==7 and r['proved']['interactive_games']==3
a,b,c=r['screens'];assert a['win']['night'] and a['win']['served']==[0,1,2] and a['win']['air']==8 and a['win']['bag']==[0,0,0] and a['loss']['air']==0 and a['evening']['sha256'] and b['win']['album']==[0,1,2,3] and b['win']['shots']==2 and c['win']['sent']==[0,1,2] and c['win']['food']==[0,0,0] and all(q['win']['status']=='won' and q['loss']['status']=='lost' for q in r['screens'])
memory=json.loads(subprocess.check_output(['python','-B',str(repo/'scripts/memoria_cumulativa.py'),'experiencias/estudo_mercado_r54.json'],cwd=repo,text=True))
assert any(x['origem']=='grafo#hyb012_mercado_r54' for x in memory['indice'])
assert any(x['origem']=='experiencias/estudo_mercado_r54.json' for x in memory['indice'])
print('Mercado receipt and cumulative memory verified; no commercial parity.')

genese=next(x for x in matrix['references'] if 'NEW-018' in x['ids'])
assert genese['faithful']['status']=='partial_core_prototype' and genese['inspiredA']['status']==genese['inspiredB']['status']=='native_ci_pass'
r=json.loads((repo/'experiencias/estudo_genese_r55.json').read_text());assert r['proved']['ci']==53332103375 and r['proved']['commit']=='3379d21569491997d023e2d76c6731f25841f476' and r['proved']['native_test_groups']==7 and r['proved']['interactive_games']==3
a,b,c=r['screens'];assert a['win']['genes']==[0,1,2] and a['win']['visited']==[0,1,2] and a['win']['colony'] and a['win']['energy']==3 and b['win']['pairs']==[[0,1],[2,3],[4,5]] and c['win']['growth']==[[1,1],[2,1],[1,2]] and c['win']['water']==c['win']['light']==0 and all(q['win']['status']=='won' and q['loss']['status']=='lost' for q in r['screens'])
memory=json.loads(subprocess.check_output(['python','-B',str(repo/'scripts/memoria_cumulativa.py'),'experiencias/estudo_genese_r55.json'],cwd=repo,text=True))
assert any(x['origem']=='grafo#new018_genese_r55' for x in memory['indice'])
assert any(x['origem']=='experiencias/estudo_genese_r55.json' for x in memory['indice'])
print('Genese receipt and cumulative memory verified; no commercial parity.')

vila=next(x for x in matrix['references'] if 'GAP-004' in x['ids'])
assert vila['faithful']['status']=='partial_core_prototype' and vila['inspiredA']['status']==vila['inspiredB']['status']=='native_ci_pass'
r=json.loads((repo/'experiencias/estudo_vila_r56.json').read_text());assert r['proved']['ci']==53333331004 and r['proved']['commit']=='0dae2fd2ca6774bcb03c23b147e97fc7485a2b48' and r['proved']['native_test_groups']==7 and r['proved']['interactive_games']==3
a,b,c=r['screens'];assert a['win']['job']==a['win']['friend']==2 and a['win']['decorate'] and a['win']['needs']==[5,5,5] and a['loss']['needs'][1]==0 and b['win']['path'] and len(b['win']['placed'])==4 and not b['loss']['path'] and c['win']['done']==[0,1,2,3,4,5] and c['win']['taskTime']==7 and all(q['win']['status']=='won' and q['loss']['status']=='lost' for q in r['screens'])
memory=json.loads(subprocess.check_output(['python','-B',str(repo/'scripts/memoria_cumulativa.py'),'experiencias/estudo_vila_r56.json'],cwd=repo,text=True))
assert any(x['origem']=='grafo#gap004_vila_r56' for x in memory['indice'])
assert any(x['origem']=='experiencias/estudo_vila_r56.json' for x in memory['indice'])
print('Vila receipt and cumulative memory verified; no commercial parity.')

farol=next(x for x in matrix['references'] if 'WEB-039' in x['ids'])
assert farol['faithful']['status']=='partial_core_prototype' and farol['inspiredA']['status']==farol['inspiredB']['status']=='native_ci_pass'
r=json.loads((repo/'experiencias/estudo_farol_r57.json').read_text());assert r['proved']['ci']==53334374636 and r['proved']['commit']=='fa2687bcd51c9aff73aaf9458a4f697e0c3b24ce' and r['proved']['native_test_groups']==7 and r['proved']['interactive_games']==3
a,b,c=r['screens'];assert a['win']['queries']==3 and a['win']['opened']==[2,3,4] and a['win']['answer']==1 and a['loss']['answer']==0 and b['win']['order']==[0,1,2,3] and c['win']['classified']==[[0,0],[1,1],[2,2],[3,0],[4,1],[5,2]] and all(q['win']['status']=='won' and q['loss']['status']=='lost' for q in r['screens'])
memory=json.loads(subprocess.check_output(['python','-B',str(repo/'scripts/memoria_cumulativa.py'),'experiencias/estudo_farol_r57.json'],cwd=repo,text=True))
assert any(x['origem']=='grafo#web039_farol_r57' for x in memory['indice'])
assert any(x['origem']=='experiencias/estudo_farol_r57.json' for x in memory['indice'])
print('Farol receipt and cumulative memory verified; no commercial parity.')

cidade=next(x for x in matrix['references'] if 'HYB-006' in x['ids'])
assert cidade['faithful']['status']=='partial_core_prototype' and cidade['inspiredA']['status']==cidade['inspiredB']['status']=='native_ci_pass'
r=json.loads((repo/'experiencias/estudo_cidade_r58.json').read_text());assert r['proved']['ci']==53335420718 and r['proved']['commit']=='bfaa480244c603ba1b7d71250f447c379f72f7c7' and r['proved']['native_test_groups']==7 and r['proved']['interactive_games']==3
a,b,c=r['screens'];assert a['win']['population']==4 and a['win']['stats']==[1,2,3] and a['win']['round']==6 and len(a['win']['events'])==2 and a['loss']['stats']==[-1,-1,1] and b['win']['reached']==[0,1,2,3,4] and b['win']['budget']==1 and c['win']['incident']==3 and c['win']['stock']==[0,0,0] and all(q['win']['status']=='won' and q['loss']['status']=='lost' for q in r['screens'])
memory=json.loads(subprocess.check_output(['python','-B',str(repo/'scripts/memoria_cumulativa.py'),'experiencias/estudo_cidade_r58.json'],cwd=repo,text=True))
assert any(x['origem']=='grafo#hyb006_cidade_r58' for x in memory['indice'])
assert any(x['origem']=='experiencias/estudo_cidade_r58.json' for x in memory['indice'])
print('Cidade receipt and cumulative memory verified; no commercial parity.')

pilhas=next(x for x in matrix['references'] if 'HYB-007' in x['ids'])
assert pilhas['faithful']['status']=='partial_core_prototype' and pilhas['inspiredA']['status']==pilhas['inspiredB']['status']=='native_ci_pass'
r=json.loads((repo/'experiencias/estudo_pilhas_r59.json').read_text());assert r['proved']['ci']==53336510678 and r['proved']['commit']=='19999c1889f80a55fa05ed07ca20d544a60fcd06' and r['proved']['native_test_groups']==7 and r['proved']['interactive_games']==3
a,b,c=r['screens'];assert a['win']['cards']==[0,1,5] and a['win']['cycle']==3 and a['loss']['done']==2 and b['win']['cards']==[6,8,8] and c['win']['cards']==[11,12,12,12] and c['loss']['steps']==10 and all(q['win']['status']=='won' and q['loss']['status']=='lost' for q in r['screens'])
memory=json.loads(subprocess.check_output(['python','-B',str(repo/'scripts/memoria_cumulativa.py'),'experiencias/estudo_pilhas_r59.json'],cwd=repo,text=True))
assert any(x['origem']=='grafo#hyb007_pilhas_r59' for x in memory['indice'])
assert any(x['origem']=='experiencias/estudo_pilhas_r59.json' for x in memory['indice'])
print('Pilhas receipt and cumulative memory verified; no commercial parity.')

praca=next(x for x in matrix['references'] if 'NEW-005' in x['ids'])
assert praca['faithful']['status']=='partial_core_prototype' and praca['inspiredA']['status']==praca['inspiredB']['status']=='native_ci_pass'
r=json.loads((repo/'experiencias/estudo_praca_r60.json').read_text());assert r['proved']['ci']==53337474618 and r['proved']['commit']=='2a0953836d3d33858e2f318fe11eccf4b35c5b8b' and r['proved']['native_test_groups']==7 and r['proved']['interactive_games']==3
a,b,c=r['screens'];assert a['win']['team']==17 and a['win']['other']==7 and a['loss']['team']==1 and a['loss']['other']==7 and b['win']['cargo']==4 and b['loss']['cargo']==3 and c['win']['lit']==[0,1,7,17,23,24] and c['win']['energy']==3 and all(q['win']['status']=='won' and q['loss']['status']=='lost' for q in r['screens'])
memory=json.loads(subprocess.check_output(['python','-B',str(repo/'scripts/memoria_cumulativa.py'),'experiencias/estudo_praca_r60.json'],cwd=repo,text=True))
assert any(x['origem']=='grafo#new005_praca_r60' for x in memory['indice'])
assert any(x['origem']=='experiencias/estudo_praca_r60.json' for x in memory['indice'])
print('Praca receipt and cumulative memory verified; no commercial parity.')

cores=next(x for x in matrix['references'] if 'CARD-008' in x['ids'])
assert cores['faithful']['status']=='partial_core_prototype' and cores['inspiredA']['status']==cores['inspiredB']['status']=='native_ci_pass'
r=json.loads((repo/'experiencias/estudo_cores_r61.json').read_text());assert r['proved']['ci']==53338526113 and r['proved']['commit']=='db04921e5a0045e77d802df8cb9de882c6bb963d' and r['proved']['native_test_groups']==7 and r['proved']['interactive_games']==3
a,b,c=r['screens'];assert a['win']['hand']==[] and a['win']['opponent']==2 and a['win']['turn']==6 and a['loss']['opponent']==0 and a['loss']['turn']==5 and b['win']['chain']==[0,7,6,5,4,3] and c['win']['trays']==[[0,1],[2,3],[4,5]] and all(q['win']['status']=='won' and q['loss']['status']=='lost' for q in r['screens'])
memory=json.loads(subprocess.check_output(['python','-B',str(repo/'scripts/memoria_cumulativa.py'),'experiencias/estudo_cores_r61.json'],cwd=repo,text=True))
assert any(x['origem']=='grafo#card008_cores_r61' for x in memory['indice'])
assert any(x['origem']=='experiencias/estudo_cores_r61.json' for x in memory['indice'])
print('Cores receipt and cumulative memory verified; no commercial parity.')

esfera=next(x for x in matrix['references'] if 'NEW-026' in x['ids'])
assert esfera['faithful']['status']=='partial_core_prototype' and esfera['inspiredA']['status']==esfera['inspiredB']['status']=='native_ci_pass'
r=json.loads((repo/'experiencias/estudo_esfera_r62.json').read_text());assert r['proved']['ci']==53339655044 and r['proved']['commit']=='65dbbbdfa4d7278b61a01f43e2d2de8321352e6e' and r['proved']['native_test_groups']==7 and r['proved']['interactive_games']==3
a,b,c=r['screens'];assert a['win']['z']==11 and a['win']['got']==[0,1,2] and a['loss']['z']==2.2 and b['win']['beam']['path']==[10,11,16,21,22,23,24] and b['win']['beam']['hit'] and c['win']['balls']==[8,14] and c['loss']['balls']==[6,21] and all(q['win']['status']=='won' and q['loss']['status']=='lost' for q in r['screens'])
memory=json.loads(subprocess.check_output(['python','-B',str(repo/'scripts/memoria_cumulativa.py'),'experiencias/estudo_esfera_r62.json'],cwd=repo,text=True))
assert any(x['origem']=='grafo#new026_esfera_r62' for x in memory['indice'])
assert any(x['origem']=='experiencias/estudo_esfera_r62.json' for x in memory['indice'])
print('Esfera receipt and cumulative memory verified; no commercial parity.')

reserva=next(x for x in matrix['references'] if 'HYB-013' in x['ids'])
assert reserva['faithful']['status']=='partial_core_prototype' and reserva['inspiredA']['status']==reserva['inspiredB']['status']=='native_ci_pass'
r=json.loads((repo/'experiencias/estudo_reserva_r63.json').read_text());assert r['proved']['ci']==53340728277 and r['proved']['commit']=='8bbf9948b379df5fb0c0e05585e378fac7b33515' and r['proved']['native_test_groups']==7 and r['proved']['interactive_games']==3
a,b,c=r['screens'];assert a['win']['crystals']==2 and a['win']['seed']==a['win']['rescued']==a['win']['fed']==[0,1] and a['win']['turn']==21 and a['loss']['crystals']==0 and b['win']['slots']==[0,3,1,2] and b['loss']['slots']==[0,1,3,2] and c['win']['credit']==24 and c['loss']['credit']==10 and c['win']['stock']==[0,0,0] and all(q['win']['status']=='won' and q['loss']['status']=='lost' for q in r['screens'])
memory=json.loads(subprocess.check_output(['python','-B',str(repo/'scripts/memoria_cumulativa.py'),'experiencias/estudo_reserva_r63.json'],cwd=repo,text=True))
assert any(x['origem']=='grafo#hyb013_reserva_r63' for x in memory['indice'])
assert any(x['origem']=='experiencias/estudo_reserva_r63.json' for x in memory['indice'])
print('Reserva receipt and cumulative memory verified; no commercial parity.')

teia=next(x for x in matrix['references'] if 'CARD-002' in x['ids'])
assert teia['faithful']['status']=='partial_core_prototype' and teia['inspiredA']['status']==teia['inspiredB']['status']=='native_ci_pass'
r=json.loads((repo/'experiencias/estudo_teia_r64.json').read_text());assert r['proved']['ci']==53341850658 and r['proved']['commit']=='434437bf435e543c7cf2795a93b6d3d098d40543' and r['proved']['native_test_groups']==7 and r['proved']['interactive_games']==3
a,b,c=r['screens'];assert len(a['win']['completed'])==8 and len({j for p in a['win']['completed'] for j in p})==104 and a['win']['moves']==8 and a['loss']['repeats']==3 and b['win']['loads']==[[],[],[0,1,2,3]] and b['win']['moves']==15 and c['win']['order']==[1,2,3,4,5,6] and c['win']['moves']==3 and all(q['win']['status']=='won' and q['loss']['status']=='lost' for q in r['screens'])
memory=json.loads(subprocess.check_output(['python','-B',str(repo/'scripts/memoria_cumulativa.py'),'experiencias/estudo_teia_r64.json'],cwd=repo,text=True))
assert any(x['origem']=='grafo#card002_teia_r64' for x in memory['indice'])
assert any(x['origem']=='experiencias/estudo_teia_r64.json' for x in memory['indice'])
print('Teia receipt and cumulative memory verified; no commercial parity.')

subsolo=next(x for x in matrix['references'] if 'GAP-007' in x['ids'])
assert subsolo['faithful']['status']=='partial_core_prototype' and subsolo['inspiredA']['status']==subsolo['inspiredB']['status']=='native_ci_pass'
r=json.loads((repo/'experiencias/estudo_subsolo_r65.json').read_text());assert r['proved']['ci']==53343457658 and r['proved']['commit']=='2bb0e4086e1c1c9e29bd33681a9114f61cdb2eae' and r['proved']['native_test_groups']==7 and r['proved']['interactive_games']==3
a,b,c=r['screens'];assert a['win']['reserve']==[11,7,6] and a['win']['cycle']==6 and a['win']['events']==['vedado'] and a['loss']['reserve']==[-1,0,1] and b['win']['heat']==[2,2,2,2,2,2] and c['win']['route']['delivered']==[2,2] and c['win']['route']['leaks']==0 and all(q['win']['status']=='won' and q['loss']['status']=='lost' for q in r['screens'])
n=next(x for x in g['nodes'] if x['id']=='gap007_subsolo_r65');assert n['evidence_metrics']['material_ab_pixels']==[q['material'] for q in r['screens']] and all(type(v) in (int,float) for v in n['metrics'].values())
memory=json.loads(subprocess.check_output(['python','-B',str(repo/'scripts/memoria_cumulativa.py'),'experiencias/estudo_subsolo_r65.json'],cwd=repo,text=True))
assert any(x['origem']=='grafo#gap007_subsolo_r65' for x in memory['indice'])
assert any(x['origem']=='experiencias/estudo_subsolo_r65.json' for x in memory['indice'])
print('Subsolo receipt and cumulative memory verified; no commercial parity.')

boreal=next(x for x in matrix['references'] if 'WEB-027' in x['ids'])
assert boreal['faithful']['status']=='partial_core_prototype' and boreal['inspiredA']['status']==boreal['inspiredB']['status']=='native_ci_pass'
r=json.loads((repo/'experiencias/estudo_boreal_r66.json').read_text());assert r['proved']['ci']==53344687463 and r['proved']['commit']=='4dc5dfc77f89a7e17d0fb91f7f299b0d2575c361' and r['proved']['native_test_groups']==7 and r['proved']['interactive_games']==3
a,b,c=r['screens'];assert a['win']['sector']==16 and len(a['win']['telemetry'])==16 and a['win']['time']==29 and a['win']['wear']==0 and a['loss']['wear']==5 and b['win']['stage']==6 and b['win']['battery']==1 and b['win']['time']==17 and b['loss']['battery']==-2 and c['win']['clock']==6 and c['win']['finished']==[2,3,0,1,4,5] and all(q['win']['status']=='won' and q['loss']['status']=='lost' for q in r['screens'])
n=next(x for x in g['nodes'] if x['id']=='web027_boreal_r66');assert n['evidence_metrics']['material_ab_pixels']==[q['material'] for q in r['screens']] and all(type(v) in (int,float) for v in n['metrics'].values())
memory=json.loads(subprocess.check_output(['python','-B',str(repo/'scripts/memoria_cumulativa.py'),'experiencias/estudo_boreal_r66.json'],cwd=repo,text=True))
assert any(x['origem']=='grafo#web027_boreal_r66' for x in memory['indice'])
assert any(x['origem']=='experiencias/estudo_boreal_r66.json' for x in memory['indice'])
print('Boreal receipt and cumulative memory verified; no commercial parity.')

prisma=next(x for x in matrix['references'] if 'NEW-015' in x['ids'])
assert prisma['faithful']['status']=='partial_core_prototype' and prisma['inspiredA']['status']==prisma['inspiredB']['status']=='native_ci_pass'
r=json.loads((repo/'experiencias/estudo_prisma_r67.json').read_text());assert r['proved']['ci']==53345863023 and r['proved']['commit']=='4e2d364002d3b4f9b3056067c9dee4f15e4bb442' and r['proved']['native_test_groups']==7 and r['proved']['interactive_games']==3
a,b,c=r['screens'];assert a['win']['enemy']==[0,0,0] and a['win']['hp']==[12,3,14] and a['win']['round']==4 and a['loss']['round']==7 and b['win']['bought']==[0,2,4,6,1] and b['win']['stats']==[4,2,2] and c['win']['opened']==[7,12,17] and c['win']['claimed']==[8,16,24] and all(q['win']['status']=='won' and q['loss']['status']=='lost' for q in r['screens'])
n=next(x for x in g['nodes'] if x['id']=='new015_prisma_r67');assert n['evidence_metrics']['material_ab_pixels']==[q['material'] for q in r['screens']] and all(type(v) in (int,float) for v in n['metrics'].values())
memory=json.loads(subprocess.check_output(['python','-B',str(repo/'scripts/memoria_cumulativa.py'),'experiencias/estudo_prisma_r67.json'],cwd=repo,text=True))
assert any(x['origem']=='grafo#new015_prisma_r67' for x in memory['indice'])
assert any(x['origem']=='experiencias/estudo_prisma_r67.json' for x in memory['indice'])
print('Prisma receipt and cumulative memory verified; no commercial parity.')

mares=next(x for x in matrix['references'] if 'NEW-039' in x['ids'])
assert mares['faithful']['status']=='partial_core_prototype' and mares['inspiredA']['status']==mares['inspiredB']['status']=='native_ci_pass'
r=json.loads((repo/'experiencias/estudo_mares_r68.json').read_text());assert r['proved']['ci']==53348329291 and r['proved']['commit']=='c6e9de2037de3c097e5e6c597504e385a123c9fc' and r['proved']['native_test_groups']==7 and r['proved']['interactive_games']==3
a,b,c=r['screens'];assert a['win']['health']==4 and a['win']['day']==4 and a['win']['workers']==[1,1] and a['loss']['health']==0 and b['win']['water']==[3,3,3] and b['win']['tank']==3 and b['loss']['tank']==6 and c['win']['lit']==[1,2,3] and c['win']['turn']==9 and c['loss']['turn']==13 and all(q['win']['status']=='won' and q['loss']['status']=='lost' for q in r['screens'])
n=next(x for x in g['nodes'] if x['id']=='new039_mares_r68');assert n['evidence_metrics']['material_ab_pixels']==[q['material'] for q in r['screens']] and all(type(v) in (int,float) for v in n['metrics'].values())
memory=json.loads(subprocess.check_output(['python','-B',str(repo/'scripts/memoria_cumulativa.py'),'experiencias/estudo_mares_r68.json'],cwd=repo,text=True))
assert any(x['origem']=='grafo#new039_mares_r68' for x in memory['indice'])
assert any(x['origem']=='experiencias/estudo_mares_r68.json' for x in memory['indice'])
print('Marés receipt and cumulative memory verified; no commercial parity.')

feira=next(x for x in matrix['references'] if 'CARD-030' in x['ids'])
assert feira['faithful']['status']=='partial_core_prototype' and feira['inspiredA']['status']==feira['inspiredB']['status']=='native_ci_pass'
r=json.loads((repo/'experiencias/estudo_feira_r69.json').read_text());assert r['proved']['ci']==53349430089 and r['proved']['commit']=='3ccdef92567ef7d889caabb3082133ada03263da' and r['proved']['native_test_groups']==7 and r['proved']['interactive_games']==3
a,b,c=r['screens'];assert a['win']['scores']==[17,12,16] and a['loss']['scores']==[16,16,19] and len(a['win']['history'])==3 and a['win']['hands']==[[],[],[]] and b['win']['piece']==4 and b['win']['lines']==3 and b['loss']['piece']==1 and c['win']['done']==[0,1,2] and c['win']['pantry']==[0,0,0,0] and c['loss']['done']==[] and all(q['win']['status']=='won' and q['loss']['status']=='lost' for q in r['screens'])
n=next(x for x in g['nodes'] if x['id']=='card030_feira_r69');assert n['evidence_metrics']['material_ab_pixels']==[q['material'] for q in r['screens']] and all(type(v) in (int,float) for v in n['metrics'].values())
memory=json.loads(subprocess.check_output(['python','-B',str(repo/'scripts/memoria_cumulativa.py'),'experiencias/estudo_feira_r69.json'],cwd=repo,text=True))
assert any(x['origem']=='grafo#card030_feira_r69' for x in memory['indice'])
assert any(x['origem']=='experiencias/estudo_feira_r69.json' for x in memory['indice'])
print('Feira receipt and cumulative memory verified; no commercial parity.')

geleira=next(x for x in matrix['references'] if 'NEW-008' in x['ids'])
assert geleira['faithful']['status']=='partial_core_prototype' and geleira['inspiredA']['status']==geleira['inspiredB']['status']=='native_ci_pass'
r=json.loads((repo/'experiencias/estudo_geleira_r70.json').read_text());assert r['proved']['ci']==53350788877 and r['proved']['commit']=='9cda5c49894a90ee234b39f5a61c0c6f00f6c014' and r['proved']['native_test_groups']==7 and r['proved']['interactive_games']==3
a,b,c=r['screens'];assert a['win']['turn']==6 and not any(e['alive'] for e in a['win']['enemies']) and a['loss']['pos']==[-1,3] and b['win']['visited']==[[2,6],[6,0],[6,4]] and b['loss']['visited']==[] and c['win']['saved']==[[2,0],[3,2],[6,4]] and len(c['win']['cleared'])==5 and c['win']['cargo']==3 and c['loss']['saved']==[] and all(q['win']['status']=='won' and q['loss']['status']=='lost' for q in r['screens'])
n=next(x for x in g['nodes'] if x['id']=='new008_geleira_r70');assert n['evidence_metrics']['material_ab_pixels']==[q['material'] for q in r['screens']] and all(type(v) in (int,float) for v in n['metrics'].values())
memory=json.loads(subprocess.check_output(['python','-B',str(repo/'scripts/memoria_cumulativa.py'),'experiencias/estudo_geleira_r70.json'],cwd=repo,text=True))
assert any(x['origem']=='grafo#new008_geleira_r70' for x in memory['indice'])
assert any(x['origem']=='experiencias/estudo_geleira_r70.json' for x in memory['indice'])
print('Geleira receipt and cumulative memory verified; no commercial parity.')

vigilia=next(x for x in matrix['references'] if 'WEB-023' in x['ids'])
assert vigilia['faithful']['status']=='partial_core_prototype' and vigilia['inspiredA']['status']==vigilia['inspiredB']['status']=='native_ci_pass'
r=json.loads((repo/'experiencias/estudo_vigilia_r71.json').read_text());assert r['proved']['ci']==53352081996 and r['proved']['commit']=='46fe88ae1c16a050a1b9deeee05f79b74f813dbe' and r['proved']['native_test_groups']==7 and r['proved']['interactive_games']==3
a,b,c=r['screens'];assert a['win']['ability'] and a['win']['room']==2 and a['win']['defeated']==[1,2] and a['win']['health']==2 and a['loss']['health']==0 and b['win']['seeds']==[2,4,6] and b['loss']['seeds']==[] and c['win']['polarity']==[1,0,1,1] and c['win']['heat']==3 and c['loss']['heat']==6 and all(q['win']['status']=='won' and q['loss']['status']=='lost' for q in r['screens'])
n=next(x for x in g['nodes'] if x['id']=='web023_vigilia_r71');assert n['evidence_metrics']['material_ab_pixels']==[q['material'] for q in r['screens']] and all(type(v) in (int,float) for v in n['metrics'].values())
memory=json.loads(subprocess.check_output(['python','-B',str(repo/'scripts/memoria_cumulativa.py'),'experiencias/estudo_vigilia_r71.json'],cwd=repo,text=True))
assert any(x['origem']=='grafo#web023_vigilia_r71' for x in memory['indice'])
assert any(x['origem']=='experiencias/estudo_vigilia_r71.json' for x in memory['indice'])
print('Vigilia receipt and cumulative memory verified; no commercial parity.')

biosfera=next(x for x in matrix['references'] if 'WEB-044' in x['ids'])
assert biosfera['faithful']['status']=='partial_core_prototype' and biosfera['inspiredA']['status']==biosfera['inspiredB']['status']=='native_ci_pass'
r=json.loads((repo/'experiencias/estudo_biosfera_r72.json').read_text());assert r['proved']['ci']==53353306684 and r['proved']['commit']=='12afebf333a5038471c70292b89bbd1709e5cfca' and r['proved']['native_test_groups']==7 and r['proved']['interactive_games']==3
a,b,c=r['screens'];assert a['win']['age']==2 and a['win']['eco']==6 and a['win']['food']==10 and a['win']['energy']==3 and a['loss']['food']==-1 and b['win']['worlds']==[[2,2,1],[1,2,2],[2,1,2]] and b['win']['reserve']==0 and b['loss']['reserve']==0 and b['loss']['worlds']!=b['win']['worlds'] and c['win']['delivered']==[1,2,3] and c['win']['fuel']==5 and c['loss']['delivered']==[] and all(q['win']['status']=='won' and q['loss']['status']=='lost' for q in r['screens'])
n=next(x for x in g['nodes'] if x['id']=='web044_biosfera_r72');assert n['evidence_metrics']['material_ab_pixels']==[q['material'] for q in r['screens']] and all(type(v) in (int,float) for v in n['metrics'].values())
memory=json.loads(subprocess.check_output(['python','-B',str(repo/'scripts/memoria_cumulativa.py'),'experiencias/estudo_biosfera_r72.json'],cwd=repo,text=True))
assert any(x['origem']=='grafo#web044_biosfera_r72' for x in memory['indice'])
assert any(x['origem']=='experiencias/estudo_biosfera_r72.json' for x in memory['indice'])
print('Biosfera receipt and cumulative memory verified; no commercial parity.')

ciclos=next(x for x in matrix['references'] if 'HYB-017' in x['ids'])
assert ciclos['faithful']['status']=='partial_core_prototype' and ciclos['inspiredA']['status']==ciclos['inspiredB']['status']=='native_ci_pass'
r=json.loads((repo/'experiencias/estudo_ciclos_r73.json').read_text());assert r['proved']['ci']==53355074562 and r['proved']['commit']=='1a66c9a0353ae2a01a123d5862bbbe0dc88d5233' and r['proved']['native_test_groups']==7 and r['proved']['interactive_games']==3
a,b,c=r['screens'];assert a['win']['loop']==3 and len(a['win']['log'])==24 and a['win']['hp']==12 and a['win']['gear']==3 and a['loss']['hp']==0 and b['win']['links']==12 and b['win']['budget']==0 and b['loss']['links']==0 and c['win']['cycle']==6 and c['win']['wear']==[0,0,0] and max(c['loss']['wear'])>=5 and all(q['win']['status']=='won' and q['loss']['status']=='lost' for q in r['screens'])
n=next(x for x in g['nodes'] if x['id']=='hyb017_ciclos_r73');assert n['evidence_metrics']['material_ab_pixels']==[q['material'] for q in r['screens']] and all(type(v) in (int,float) for v in n['metrics'].values())
memory=json.loads(subprocess.check_output(['python','-B',str(repo/'scripts/memoria_cumulativa.py'),'experiencias/estudo_ciclos_r73.json'],cwd=repo,text=True))
assert any(x['origem']=='grafo#hyb017_ciclos_r73' for x in memory['indice'])
assert any(x['origem']=='experiencias/estudo_ciclos_r73.json' for x in memory['indice'])
print('Ciclos receipt and cumulative memory verified; no commercial parity.')

acervo=next(x for x in matrix['references'] if 'CARD-013' in x['ids'])
assert acervo['faithful']['status']=='partial_core_prototype' and acervo['inspiredA']['status']==acervo['inspiredB']['status']=='native_ci_pass'
r=json.loads((repo/'experiencias/estudo_acervo_r74.json').read_text());assert r['proved']['ci']==53356436065 and r['proved']['commit']=='24c33fedbb51db695d531bdc9455ffeac0453b25' and r['proved']['native_test_groups']==7 and r['proved']['interactive_games']==3
a,b,c=r['screens'];assert len(a['win']['all'])==14 and a['win']['victory']==10 and 1 in a['win']['all'] and 2 in a['win']['all'] and len(a['win']['history'])==8 and a['loss']['victory']==2 and b['win']['sequence']==[0,1,2,3,4] and b['win']['points']==6 and b['loss']['points']==0 and c['win']['archive']==[0,1,0,1,0,1,0] and [q['quality'] for q in c['win']['samples']]==[3,3,3] and [q['quality'] for q in c['loss']['samples']]==[2,2,2] and all(q['win']['status']=='won' and q['loss']['status']=='lost' for q in r['screens'])
n=next(x for x in g['nodes'] if x['id']=='card013_acervo_r74');assert n['evidence_metrics']['material_ab_pixels']==[q['material'] for q in r['screens']] and all(type(v) in (int,float) for v in n['metrics'].values())
memory=json.loads(subprocess.check_output(['python','-B',str(repo/'scripts/memoria_cumulativa.py'),'experiencias/estudo_acervo_r74.json'],cwd=repo,text=True))
assert any(x['origem']=='grafo#card013_acervo_r74' for x in memory['indice'])
assert any(x['origem']=='experiencias/estudo_acervo_r74.json' for x in memory['indice'])
print('Acervo receipt and cumulative memory verified; no commercial parity.')

aurora75=next(x for x in matrix['references'] if 'WEB-041' in x['ids'])
assert aurora75['faithful']['status']=='partial_core_prototype' and aurora75['inspiredA']['status']==aurora75['inspiredB']['status']=='native_ci_pass'
r=json.loads((repo/'experiencias/estudo_aurora_r75.json').read_text());assert r['proved']['ci']==53357615322 and r['proved']['commit']=='8eb51127afcb0fc4d4568eb232b014444580127b' and r['proved']['native_test_groups']==7 and r['proved']['interactive_games']==3
a,b,c=r['screens'];assert a['win']['charge']==[2,2,2] and a['win']['integrity']==2 and a['win']['pos']==35 and a['loss']['charge']==[0,0,0] and b['win']['safe']==[0,1,2] and b['win']['groups']==[5,30,35] and b['loss']['safe']==[] and c['win']['channels']==[0,1,2] and c['win']['alarm']==0 and c['loss']['alarm']==3 and all(q['win']['status']=='won' and q['loss']['status']=='lost' for q in r['screens'])
n=next(x for x in g['nodes'] if x['id']=='web041_aurora_r75');assert n['evidence_metrics']['material_ab_pixels']==[q['material'] for q in r['screens']] and all(type(v) in (int,float) for v in n['metrics'].values())
memory=json.loads(subprocess.check_output(['python','-B',str(repo/'scripts/memoria_cumulativa.py'),'experiencias/estudo_aurora_r75.json'],cwd=repo,text=True))
assert any(x['origem']=='grafo#web041_aurora_r75' for x in memory['indice'])
assert any(x['origem']=='experiencias/estudo_aurora_r75.json' for x in memory['indice'])
print('Aurora R75 receipt and cumulative memory verified; no commercial parity.')

restauro=next(x for x in matrix['references'] if 'NEW-020' in x['ids'])
assert restauro['faithful']['status']=='partial_core_prototype' and restauro['inspiredA']['status']==restauro['inspiredB']['status']=='native_ci_pass'
r=json.loads((repo/'experiencias/estudo_restauro_r76.json').read_text());assert r['proved']['ci']==53358877600 and r['proved']['commit']=='be7b288e9718df4c9abd7fd62b25bdd2c8796362' and r['proved']['native_test_groups']==7 and r['proved']['interactive_games']==3
a,b,c=r['screens'];assert a['win']['restored']==[0,1,2] and a['win']['spawn']==2 and a['loss']['restored']==[] and b['win']['growth']==[2,3,2] and b['win']['waterStock']==0 and b['loss']['harvested']==[] and c['win']['matched']==9 and c['win']['moves']==13 and c['loss']['matched']==3 and all(q['win']['status']=='won' and q['loss']['status']=='lost' for q in r['screens'])
n=next(x for x in g['nodes'] if x['id']=='new020_restauro_r76');assert n['evidence_metrics']['material_ab_pixels']==[q['material'] for q in r['screens']] and all(type(v) in (int,float) for v in n['metrics'].values())
memory=json.loads(subprocess.check_output(['python','-B',str(repo/'scripts/memoria_cumulativa.py'),'experiencias/estudo_restauro_r76.json'],cwd=repo,text=True))
assert any(x['origem']=='grafo#new020_restauro_r76' for x in memory['indice'])
assert any(x['origem']=='experiencias/estudo_restauro_r76.json' for x in memory['indice'])
print('Restauro receipt and cumulative memory verified; no commercial parity.')

baralho=next(x for x in matrix['references'] if 'CARD-007' in x['ids'])
assert baralho['faithful']['status']=='partial_core_prototype' and baralho['inspiredA']['status']==baralho['inspiredB']['status']=='native_ci_pass'
r=json.loads((repo/'experiencias/estudo_baralho_r77.json').read_text());assert r['proved']['ci']==53360138011 and r['proved']['commit']=='1d0b7c1e971e7bd59177525a730ae9830b38f367' and r['proved']['native_test_groups']==7 and r['proved']['interactive_games']==3
a,b,c=r['screens'];assert a['win']['deadwood']==0 and a['win']['score']==30 and a['loss']['rivalDeadwood']==0 and a['loss']['score']==-30 and b['win']['sums']==[6,7,8] and b['loss']['sums']==[1,0,0] and c['win']['gears']==[1,3,0,0] and c['win']['moves']==3 and c['loss']['aligned']==1 and all(q['win']['status']=='won' and q['loss']['status']=='lost' for q in r['screens'])
n=next(x for x in g['nodes'] if x['id']=='card007_baralho_r77');assert n['evidence_metrics']['material_ab_pixels']==[q['material'] for q in r['screens']] and all(type(v) in (int,float) for v in n['metrics'].values())
memory=json.loads(subprocess.check_output(['python','-B',str(repo/'scripts/memoria_cumulativa.py'),'experiencias/estudo_baralho_r77.json'],cwd=repo,text=True))
assert any(x['origem']=='grafo#card007_baralho_r77' for x in memory['indice'])
assert any(x['origem']=='experiencias/estudo_baralho_r77.json' for x in memory['indice'])
print('Baralho receipt and cumulative memory verified; no commercial parity.')
