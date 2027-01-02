"""Compara a regra local de vizinhança e a rede orientada com casos sintéticos."""
import json,os,sys,subprocess,tempfile
from pathlib import Path
root=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(Path(os.environ['LOCALAPPDATA'])/'Programs/FOTRIZ'))
from fotriz.factory import FactoryStore,recipe,run_factory
spec=recipe(('escoamento','roda'),factory_id='vila-canais')
js="""const B=require('./PROGRAMA_V1/web/engines/vila19');
const a={escoamento_control:[],escoamento_candidate:[],roda_control:[],roda_candidate:[]};
for(let i=0;i<512;i++){
 const h=[0,2,4,6].map(n=>(i>>n)&3),open=i<256;
 const s=B.start(0);
 h.forEach((value,j)=>s.cells[j]={h:value,t:['spring',open?'canal':'grass','canal','mill'][j]});
 const ok=open&&h[0]>=h[1]&&h[1]>=h[2]&&h[2]>=h[3],turn=ok&&h[2]>h[3];
 const n=B.network(s);
 a.escoamento_control.push(+(open===ok));a.roda_control.push(+(open===turn));
 a.escoamento_candidate.push(+(n.wet.has(3)===ok));a.roda_candidate.push(+(n.mills.has(3)===turn));
}
console.log(JSON.stringify(a));"""
payload=json.loads(subprocess.check_output(['node','-e',js],cwd=root))
for lane in ['escoamento','roda']:assert all(payload[lane+'_candidate'])
with tempfile.TemporaryDirectory() as td:
 result=run_factory(FactoryStore(str(Path(td)/'experimentos.db')),spec,payload,request_id='nascentes-v1',workers=2)
 assert result['status']=='verified'
 print(result['status'],[(k,sum(v),len(v)) for k,v in payload.items()])
 (root/'experiencias/fabrica_nascentes.json').write_text(json.dumps(dict(factory=spec,inputs=payload,report=result),ensure_ascii=False,indent=2)+'\n',encoding='utf8')
