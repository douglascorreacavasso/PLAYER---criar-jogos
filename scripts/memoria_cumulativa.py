"""Compila o histórico público antes de cada jogo. Não lê bases privadas instaladas."""
import hashlib,json,subprocess,re,sys,unicodedata,statistics
from pathlib import Path
root=Path(__file__).resolve().parents[1]
def read(p):
 return json.loads((root/p).read_bytes())
def normalize(s):
 return unicodedata.normalize('NFKD',s.lower()).encode('ascii','ignore').decode()
def build(study,excerpts=False):
 topic=read(study)
 terms=list(map(normalize,topic['termos']))
 records=[]
 previous=set()
 def index(path,obj):
  raw=json.dumps(obj,ensure_ascii=False,sort_keys=True)
  if path!=study:
   previous.update(re.findall(r'https?://[^"\s]+',raw))
  text=normalize(raw)
  tags=[t for t in terms if t in text]
  record=dict(origem=path,tags=tags,sha256=hashlib.sha256(raw.encode()).hexdigest())
  if excerpts and tags:
   pos=min(text.index(tag) for tag in tags)
   record['trecho']=raw[max(0,pos-90):pos+250]
  records.append(record)
 paths=subprocess.check_output(['git','ls-files','experiencias/*.json','PROGRAMA_V1/web/data/estudo_*.js'],cwd=root,text=True).splitlines()
 for p in sorted(set(paths+[study])):
  if p.endswith('.json'):index(p,read(p))
  else:index(p,json.loads((root/p).read_text(encoding='utf-8-sig').split('=',1)[1].strip().rstrip(';')))
 graph=read('PROGRAMA_V1/web/data/player_learning_graph.json')
 for n in graph['nodes']:index('grafo#'+n['id'],n)
 records.sort(key=lambda r:(-len(r['tags']),r['origem']))
 new={x['url'] for x in topic['fontes']}-previous
 return dict(estudo=topic,indice=records,fontes_novas=sorted(new),fontes_acumuladas=sorted(previous|new))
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
 if len(sys.argv)>1:print(json.dumps(build(sys.argv[1],True),ensure_ascii=False,indent=2))
 else:island()
