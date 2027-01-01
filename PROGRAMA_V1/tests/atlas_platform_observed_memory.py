import json,subprocess
from pathlib import Path
r=Path(__file__).resolve().parents[2];study='experiencias/estudo_super_tux_mecanicas_r2.json'
d=json.loads(subprocess.check_output(['python','-B','scripts/memoria_cumulativa.py',study],cwd=r,text=True));records={x['origem']:x for x in d['indice']};assert study in records and 'movimento' in records[study]['tags'];assert 'grafo#web022_engine_fixture_r1' in records and 'grafo#web022_engine_fixture_r2' in records
q=json.loads((r/'PROGRAMA_V1/web/data/player_learning_graph.json').read_text());n=next(x for x in q['nodes'] if x['id']=='web022_engine_fixture_r2');assert n['metrics']['partial_gain'] and not n['metrics']['full_coverage'] and q['neural_weights_updated']==False
assert d['estudo']['proved']['r2']['application'].startswith('profile observed063r2');print('Native cumulative memory indexed study and both graph nodes; candidate partial proof, no neural weights update')
