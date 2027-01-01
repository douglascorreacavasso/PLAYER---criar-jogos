"""Compila o histórico público antes de cada jogo. Não lê bases privadas instaladas."""
import hashlib,json,subprocess,re,sys,unicodedata,statistics
from pathlib import Path
root=Path(__file__).resolve().parents[1]
def read(p):
 return json.loads((root/p).read_bytes())
def normalize(s):
 return unicodedata.normalize('NFKD',s.lower()).encode('ascii','ignore').decode()
def build(study):
 topic=read(study)
 terms=list(map(normalize,topic['termos']))
 records=[]
 def index(path,obj):
  raw=json.dumps(obj,ensure_ascii=False,sort_keys=True)
  text=normalize(raw)
  tags=[t for t in terms if t in text]
  records.append(dict(origem=path,tags=tags,sha256=hashlib.sha256(raw.encode()).hexdigest()))
 paths=subprocess.check_output(['git','ls-files','experiencias/*.json','PROGRAMA_V1/web/data/estudo_*.js'],cwd=root,text=True).splitlines()
 for p in sorted(set(paths+[study])):
  if p.endswith('.json'):index(p,read(p))
  else:index(p,json.loads((root/p).read_text(encoding='utf-8-sig').split('=',1)[1].strip().rstrip(';')))
 graph=read('PROGRAMA_V1/web/data/player_learning_graph.json')
 for n in graph['nodes']:index('grafo#'+n['id'],n)
 records.sort(key=lambda r:(-len(r['tags']),r['origem']))
 return dict(estudo=topic,indice=records)
def island():
 d=build('experiencias/estudo_ilha.json')
 # Parâmetros derivados de medições anteriores. As escolhas de projeto são experimentais.
 body=read('experiencias/regras_corpo_fogo.json')['medidas']['runner']
 previous=read('experiencias/resgate.json').values()
 surfaces=read('experiencias/patina.json')
 weave=json.loads((root/'PROGRAMA_V1/web/data/estudo_cais.js').read_text(encoding='utf8').split('=',1)[1].strip().rstrip(';'))
 d['aplicacao']=dict(
  modelo=dict(origem='regras_corpo_fogo',cabecas=body['heads'],altura=round(.25*body['heads'],3)),
  municao=dict(origem='resgate',pente=max(6,min(14,round(statistics.median(x['shots'] for x in previous))))),
  piso=dict(origem='patina',material=max(range(len(surfaces)),key=lambda i:surfaces[i]['relief'])),
  tecido=dict(origem='estudo_cais',rugosidade=weave['parametros_experimentais']['tecido']),
  motores=['Palco','Varredura','Pátina','PlayerRig','Passada'],
  passo=1/60)
 out=root/'PROGRAMA_V1/web/data/memoria_ilha.js'
 out.write_text('const MemoriaIlha='+json.dumps(d,ensure_ascii=False,indent=2)+';\nif(typeof module==="object")module.exports=MemoriaIlha;\n',encoding='utf8')
 print(len(d['indice']),d['aplicacao'])
if __name__=='__main__':
 if len(sys.argv)>1:print(json.dumps(build(sys.argv[1]),ensure_ascii=False,indent=2))
 else:island()
