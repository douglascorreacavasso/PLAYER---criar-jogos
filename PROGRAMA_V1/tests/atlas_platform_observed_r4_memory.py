import json,subprocess
from pathlib import Path
r=Path(__file__).resolve().parents[2];p='experiencias/estudo_super_tux_mecanicas_r4.json';d=json.loads(subprocess.check_output(['python','-B','scripts/memoria_cumulativa.py',p],cwd=r,text=True));records={x['origem']:x for x in d['indice']};assert p in records and 'salto' in records[p]['tags'];assert 'grafo#web022_engine_fixture_r4' in records and 'grafo#web022_engine_fixture_r3' in records;assert d['estudo']['proved']['validPairs']==6 and not d['estudo']['proved']['overallQualified'];print('R4 native memory, partial proof')
