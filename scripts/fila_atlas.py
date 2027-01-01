"""Lista todas as fichas na ordem da documentação e separa cobertura de aprovação."""
from pathlib import Path
from collections import Counter
import json
root=Path(__file__).resolve().parents[1]
atlas=json.loads((root/'experiencias/atlas_r7.json').read_bytes())
counts=Counter(len(v['prototipos']) for v in atlas.values())
approved=sum(bool(v['aprovados']) for v in atlas.values())
total=sum(len(v['prototipos']) for v in atlas.values())
lines=['# Fila do Atlas R7','',f'{len(atlas)} fichas na ordem do documento. {len(atlas)-counts[0]} têm pelo menos um protótipo e {counts[0]} aguardam o primeiro. {approved} têm alguma aprovação registrada.','',f'As {total} entradas incluem variações de missão. O índice não distingue jogo independente de missão, nem comprova fidelidade visual. O total de jogos inspirados independentes ainda exige revisão.','']
for done,title in [(False,'Aguardam o primeiro protótipo'),(True,'Com protótipo')]:
 lines.extend(['## '+title,'','| Ordem | Ficha | Gênero | Referência do Atlas | Entradas | Aprovações |','|---:|---|---|---|---:|---:|'])
 for i,(ref,v) in enumerate(atlas.items(),1):
  if bool(v['prototipos'])==done:
   lines.append('| '+' | '.join(str(x).replace('|','/').replace('\n',' ') for x in [i,ref,v['genero'],v['titulo'],len(v['prototipos']),len(v['aprovados'])])+' |')
 lines.append('')
(root/'FILA_ATLAS.md').write_text('\n'.join(lines),encoding='utf8')
print(counts,approved,total)
