"""FOTRIZ R2: comparação de cenários sintéticos, sem inferência sobre jogadores."""
import json,os,sys,subprocess,tempfile,re
from pathlib import Path
root=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(Path(os.environ['LOCALAPPDATA'])/'Programs/FOTRIZ'))
from fotriz.factory import FactoryStore,recipe,run_factory
spec=recipe(('trilhas','mineracao'),factory_id='refugio-trilhas-mina')
payload={}
for version in ['control','candidate']:
 def get(name):
  file='PROGRAMA_V1/web/engines/'+name+'.js'
  return (subprocess.check_output(['git','show','b34d3bc0:'+file],cwd=root) if version=='control' else (root/file).read_bytes()).decode('utf-8-sig')
 geo=get('bosque18')
 match=re.search(r'put\(null,rock,stone,(-?[\d.]+)\+Math.sin\(i\*\.628\)\*\.89,\.2,([\d.]+)\+',geo)
 x,z=map(float,match.groups())
 # Raio da fogueira + meia largura da trilha + margem variável ao longo da ligação do campo à pedreira antiga.
 payload['trilhas_'+version]=[int((x+6+7*t/60)**2+(z-7*t/60)**2>(1.19+1.2+r/50)**2) for r in range(10) for t in range(60)]
 with tempfile.TemporaryDirectory() as tmp:
  for name in ['trilha18','neblina','lavra']:
   if name=='lavra' and version=='control':continue
   Path(tmp,name+'.js').write_text(get(name).replace('../data/memoria_neblina',str(root/'PROGRAMA_V1/web/data/memoria_neblina').replace(chr(92),'/')),encoding='utf8')
  prog="""const b=require('./trilha18'),tests=[];
  for(let tier=0;tier<3;tier++)for(let n=0;n<16;n++)for(let goal=1;goal<=6;goal++){
   const s=b.start(0);s.bag[1]=n;
   if(b.yieldOf)s.made=[[],[12],[12,13]][tier];
   const p=b.plan(s,1);
   tests.push(Number(!p.error&&p.bag[1]-n>=goal));
  }
  console.log(JSON.stringify(tests))"""
  payload['mineracao_'+version]=json.loads(subprocess.check_output(['node','-e',prog],cwd=tmp))
with tempfile.TemporaryDirectory() as td:
 result=run_factory(FactoryStore(str(Path(td)/'experimentos.db')),spec,payload,request_id='refugio-v2',workers=2)
 print(list(result),[(k,sum(v),len(v)) for k,v in payload.items()])
 print(str(result)[:340])
 (root/'experiencias/fabrica_lavra.json').write_text(json.dumps(dict(factory=spec,inputs=payload,report=result),ensure_ascii=False,indent=2)+'\n',encoding='utf8')
