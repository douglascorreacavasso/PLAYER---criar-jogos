"""Uso: python scripts/pesquisar_texturas_voxel.py /caminho/Pesquisador [--all-blocks] [--start 0] [--limit 12]. Candidatos exigem revisão."""
import argparse,json,sys
from pathlib import Path
def main():
    p=argparse.ArgumentParser()
    p.add_argument('pesquisador',type=Path)
    p.add_argument('--all-blocks',action='store_true')
    p.add_argument('--start',type=int,default=0)
    p.add_argument('--limit',type=int,default=12)
    p.add_argument('--output',type=Path,default=Path('pesquisa_texturas_local'))
    a=p.parse_args()
    if a.start<0 or not 1<=a.limit<=50: p.error('limite 1..50 e início não negativo')
    root=a.pesquisador.resolve()
    sys.path[:0]=[str(root/'PROGRAMA_V1'),str(root/'V3_AMPLIACAO')]
    from pq.motor4 import Motor4
    import camada_busca as cb
    import configuracao as cf
    manifest=json.loads((Path(__file__).resolve().parents[1]/'experiencias/voxel_research_r27.json').read_text(encoding='utf-8'))
    mode='blocks' if a.all_blocks else 'materials'
    rows=manifest[mode][a.start:a.start+a.limit]
    a.output.mkdir(parents=True,exist_ok=True)
    for i,row in enumerate(rows,a.start):
        dest=a.output/f'{mode}-{i:04d}.json'
        if dest.exists(): continue
        cfg={**cf.CONFIG_DOUG,'onion_ligado':False,'web_pelo_tor':False}
        try:
            motor=Motor4(cb.Buscador(cfg),{'fontes':['commons','openverse'],'rodadas':1,'max_paginas':8,'max_segundos':90})
            result=motor.pesquisar(row['query'],quero=('imagem',))
            payload={'id':row['id'],'query':row['query'],'status':'candidates_unreviewed','result':result}
            with dest.open('x',encoding='utf-8') as f: json.dump(payload,f,ensure_ascii=False,indent=2)
            print(row['id'],len(result.get('achados',[])))
        except Exception as ex:
            print(row['id'],'falha',type(ex).__name__,str(ex)[:200],file=sys.stderr)
if __name__=='__main__': main()
