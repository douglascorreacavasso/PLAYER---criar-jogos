"""MOTRIZ APRNDIZ 0.1.0 proposal-only bridge for PLAYER QA."""
import pathlib,os,sys,subprocess,json,hashlib,shutil
ROOT=pathlib.Path(__file__).resolve().parent.parent
MOTOR=pathlib.Path(os.environ["LOCALAPPDATA"])/"Programs/MOTRIZ/motores/aprendiz/0.1.0"
PINS={"motor.py":"cf68caca3297552115b79785a62710880aa508a3d78b1e21664bd1a9f346bbbb","p_ver.py":"f61911b2cb01eac69194df561d4ca12b568341c7d95b7af8704baec0b64b3a18","p_plano.py":"4da51947e42f94bc1bbdc1dc2f81c3cd33d7b4e05d456c33e71916eb7d305d78","p_base.py":"b9760ea89156c55097f77eef953a88cba55f91ef817d9c2dbb90a9eb133c21b6"}
def propose(profile,body,compile_call):
 if pathlib.Path(profile).resolve()!=ROOT/"profile" or type(body) is not dict or set(body)!={"learning","actions"}:raise ValueError("isolated proposal only")
 data=body["learning"];actions=body["actions"]
 if type(data) is not dict or set(data)!={"fatos","exemplos","conferencia","atual","objetivo"} or type(actions) is not dict or not 1<=len(actions)<=12:raise ValueError("planner contract")
 if len(json.dumps(data))>100000 or any(type(data[k]) is not list for k in data):raise ValueError("bounded planner request")
 facts=data["fatos"]
 if not 1<=len(facts)<=64 or any(type(f) is not str for f in facts) or len(set(facts))!=len(facts):raise ValueError("facts")
 for k in ("atual","objetivo"):
  if not set(data[k])<=set(facts):raise ValueError("unknown fact")
 for k in ("exemplos","conferencia"):
  if not 1<=len(data[k])<=128:raise ValueError("records")
  for e in data[k]:
   if type(e) is not dict or set(e)!={"acao","antes","depois","deu_certo"} or e["acao"] not in actions or type(e["deu_certo"]) is not bool or not set(e["antes"]+e["depois"])<=set(facts):raise ValueError("typed action example")
 for n,h in PINS.items():
  if hashlib.sha256((MOTOR/n).read_bytes()).hexdigest()!=h:raise ValueError("MOTRIZ source revision changed")
 code="""
import sys,json
sys.path.insert(0,sys.argv[1]);import motor,p_ver
e=json.load(sys.stdin);F=e['fatos']
def conv(p,rows):
 return [{'id':f'{p}{i}','acao':r['acao'],'antes':{f:f in r['antes'] for f in F},'sucesso':r['deu_certo'],'depois':{f:f in r['depois'] for f in F}} for i,r in enumerate(rows)]
v=p_ver.aprender_acoes({'fatos':F,'treino':conv('t',e['exemplos']),'validacao':conv('v',e['conferencia'])})
if v['cobertura']!=1 or v['contraexemplos']!=0:
 print(json.dumps({'ok':False,'reason':'validation rejected','coverage':v['cobertura'],'counterexamples':v['contraexemplos']}))
else:
 print(json.dumps({'ok':True,'proposal':motor.executar(e),'coverage':v['cobertura'],'counterexamples':v['contraexemplos']}))
"""
 python_exe=shutil.which("python") if getattr(sys,"frozen",False) else sys.executable
 if not python_exe:raise ValueError("Python runtime required for local MOTRIZ bridge")
 out=subprocess.run([python_exe,"-I","-B","-c",code,str(MOTOR)],input=json.dumps(data),text=True,capture_output=True,timeout=5)
 if out.returncode!=0:raise ValueError("MOTRIZ proposal failed")
 result=json.loads(out.stdout)
 if not result["ok"] or result["proposal"].get("estado")!="plano_encontrado":return result
 steps=result["proposal"]["passos"]
 if not 1<=len(steps)<=12 or len(set(steps))!=len(steps) or not set(steps)<=set(actions):raise ValueError("unsupported plan")
 compiled=[]
 for i,name in enumerate(steps):
  action=actions[name]
  if type(action) is not dict or set(action)!={"kind","request","description"}:raise ValueError("typed action spec")
  compiled.append({"id":name,"deps":[steps[i-1]] if i else [],**action})
 typed=compile_call(compiled)
 return {**result,"typedPlan":typed,"steps":compiled,"proposalOnly":True,"externalActions":False,"sourcePins":PINS}

