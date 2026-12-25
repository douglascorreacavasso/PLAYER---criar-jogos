"""R4.6: pinned canonical factory operations, bounded PLAYER QA contracts.
No generated source, external dispatch, or unauthorized factory execution.
"""
import hashlib,json,sys,importlib.util,time,math
from pathlib import Path
from contextlib import contextmanager
import numpy as np # packaged dependency of the canonical formula engine
from knowledge import canonical,digest,SOURCE

class FactoryPipeline:
 def __init__(self,root,db,allowed):
  self.root=Path(root).resolve();self.db=db;self.allowed=set(allowed)
  self.manifest=json.loads((self.root/'manifest.json').read_bytes())
  for f in self.manifest:
   p=(self.root/f['dest']).resolve()
   b=p.read_bytes()
   if not p.is_relative_to(self.root) or hashlib.sha256(b).hexdigest()!=f['sha256'] or hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest()!=f['blob']:raise ValueError('factory source pin mismatch')
  self.revision=digest(self.manifest)
  def load(name,rel,aliases=None):
   previous={k:sys.modules.get(k) for k in (aliases or {})}
   try:
    for k,v in (aliases or {}).items():sys.modules[k]=v
    spec=importlib.util.spec_from_file_location('player_factory_'+name,self.root/rel)
    m=importlib.util.module_from_spec(spec);sys.modules[spec.name]=m;spec.loader.exec_module(m);return m
   finally:
    for k,v in previous.items():
     if v is None:sys.modules.pop(k,None)
     else:sys.modules[k]=v
  mrc=load('recipe_mrc','receita/mrc.py')
  fab=load('recipe_fabrica','receita/fabrica.py',{'mrc':mrc})
  self.v31=load('recipe31','receita/receitas_v31.py',{'fabrica':fab})
  self.v32=load('recipe32','receita/receitas_v32.py',{'fabrica':fab,'receitas_v31':self.v31})
  self.formula=load('formula','formula/engine.py')
  self.rules=load('rules','regras/mre.py')
  self.meta=load('meta','meta/evolucao.py')
  self.meta.setup(db)
  db.executescript("""CREATE TABLE IF NOT EXISTS factory_audit(id TEXT PRIMARY KEY,kind TEXT NOT NULL,body TEXT NOT NULL);
  CREATE TABLE IF NOT EXISTS factory_fast_links(label TEXT PRIMARY KEY,route_key TEXT NOT NULL,plan_key TEXT NOT NULL);
  """)
  self.preflight_cache={};self.formula_cache={};self.cache_hits=0;self.cache_misses=0
 def stage(self,f,fn,result):
  return {'factory':f,'operation':fn,'result':result,'revision':self.revision}
 def policy(self,facts,action):
  R=self.rules
  # Locally authored typed contract. Canonical motor decides using four-value semantics
  # and authorization pinned to the exact rule content, not a discovered hypothesis.
  req=tuple((k,True) for k in sorted(facts))
  rule=R.Regra('player-qa-'+action,(req,),f'permitir:{action}',1,'validado')
  motor=R.MotorRegras();motor.autorizar(rule)
  obs=[R.Observacao(k,x,'local-typed-adapter') for k,vals in facts.items() for x in vals]
  decision=motor.decidir([rule],obs,action)
  values={k:R.valor_fato(obs,k).value for k in facts}
  # Conflict in a positive literal is not a permission. Explicit gate is stricter than proposal.
  ok=decision=='permitido' and all(v=='verdadeiro' for v in values.values())
  return {'decision':decision,'facts':values,'approved':ok,'ruleSha':rule.assinatura()}
 def form(self,c):
  family=c.get('family')
  if family=='ender': specs=[('5*baseHP','baseHP','expectedHP')]
  elif family=='cat':specs=[('2*reward','reward','expectedXP'),('reward','reward','expectedGold')]
  else:return {'skipped':True,'reason':'no pinned scalar formula for this typed task; native verifier remains authoritative'}
  out=[]
  for expr,var,expected in specs:
   x=c.get(var);y=c.get(expected)
   if type(x) is not int or type(y) is not int:raise ValueError('formula slot type')
   k=(expr,var)
   if k not in self.formula_cache:self.formula_cache[k]=self.formula.compile_expr(expr,[var])
   actual=self.formula_cache[k]([[x]])
   measured=self.formula.metrics(actual,np.asarray([y],dtype=float),atol=0,rtol=0)
   out.append({'expr':expr,'slot':var,'input':x,'expectedSlot':expected,'expected':y,'actual':float(actual[0]),'metrics':measured})
  return {'skipped':False,'checks':out,'approved':all(q['metrics']['acerto']==1 and q['metrics']['invalidos']==0 for q in out)}
 def plan(self,steps):
  key=digest([self.revision,steps])
  if key in self.preflight_cache:
   self.cache_hits+=1
   return json.loads(self.preflight_cache[key])
  self.cache_misses+=1
  chosen=self.meta.choose_recipe(limited=True)
  selected=chosen['escolhida'];assert selected
  meta_ok=self.meta.validate(selected['passos'])
  if not meta_ok[0]:raise ValueError('metacognition preflight')
  stages=[self.stage('metacognition','choose_recipe+validate',{'selected':selected,'valid':list(meta_ok),'scope':chosen['escopo']})]
  per={}
  if type(steps) is not list or not 1<=len(steps)<=12:raise ValueError('factory bounded plan')
  ids=set()
  for s in steps:
   if type(s) is not dict or set(s)!={'id','kind','deps','request','description'} or type(s['id']) is not str or s['id'] in ids or not isinstance(s['deps'],list):raise ValueError('factory step schema')
   ids.add(s['id']);c=s['request'];kind=s['kind']
   typeok=type(c) is dict
   if kind=='recipe' and typeok:
    source=c.get('sourceDigest')==SOURCE;goal=(c.get('family'),c.get('goal')) in self.allowed
   elif kind=='route' and typeok:
    source=type(c.get('graph')) is dict and c['graph'].get('source')=='PLAYER-route-r3';goal=set(c)=={'graph','origin','required','actor'}
   else:source=False;goal=False
   decision=self.policy({'typed':[typeok],'source':[source],'goal':[goal],'allowed_action':[kind in ('recipe','route')],'local_only':[True]},'qa_task')
   if not decision['approved']:raise ValueError('factory rule denied: '+canonical(decision))
   formula=self.form(c) if kind=='recipe' else {'skipped':True,'reason':'R3 path costs solved by verified graph algorithm, no applicable scalar formula'}
   if not formula.get('skipped') and not formula.get('approved'):raise ValueError('factory formula rejected: '+canonical(formula))
   per[s['id']]=[self.stage('rules','MotorRegras.decidir+valor_fato',decision),self.stage('formulas','compile_expr+metrics' if not formula.get('skipped') else 'skip',formula)]
  # Recipe factory derives layers and reduced edges before queue/persistence.
  graph=self.v32.grafo_receita({'nos':[s['id'] for s in steps],'arestas':[[a,s['id']] for s in steps for a in s['deps']]})
  stages.append(self.stage('recipes','grafo_receita',graph))
  out={'key':key,'revision':self.revision,'stages':stages,'perStep':per,'order':graph['ordem'],'steps':steps}
  if len(self.preflight_cache)>=256:self.preflight_cache.pop(next(iter(self.preflight_cache)))
  self.preflight_cache[key]=canonical(out)
  return out
 def final(self,step,result,plan,slots=None):
  if plan.get('revision')!=self.revision:raise ValueError('factory changed; revalidate preflight')
  # actual result evidence only. Recipe result still must be produced by native worker.
  ok=result.get('ok') is True
  trace=[]
  if ok and step['kind']=='recipe':
   f=step['request']['family']
   if f in ('ender','cat'):
    for c in result.get('checks',[]):
     if c.startswith('typed contract validated'):key='typed'
     elif c.startswith('directed route'):key='route'
     elif f=='ender' and c.startswith('actual pure Ender rules'):key='ender-profile'
     elif f=='ender' and (c.startswith('first valid hit only') or c.startswith('farthest reachable selected')):key='ender-first-hit'
     elif f=='cat' and c.startswith('actual pure XP'):key='cat-xp'
     elif f=='cat' and c.startswith('modeled capacity gold'):key='cat-gold'
     else:raise ValueError('unmapped native evidence trace')
     if not trace or trace[-1]!=key:trace.append(key)
    match=self.v31.conformidade({'variantes':[slots],'observado':trace})
    conform={'skipped':False,'actualSteps':trace,'verdict':match}
    ok=ok and match['conforme']
   else:conform={'skipped':True,'reason':'native family step trace not mapped; native checks still required'}
  else:conform={'skipped':True,'reason':'route proof uses exact verified path or failed native operation'}
  verdict=self.policy({'native_verified':[ok],'source_current':[True],'no_external':[True]},'graph_evidence')
  structure=next(x['result']['selected']['passos'] for x in plan['stages'] if x['factory']=='metacognition')
  meta=self.meta.validate(structure)
  result_ok=ok and verdict['approved'] and meta[0]
  return {'revision':self.revision,'preflightKey':plan['key'],'approved':bool(result_ok),'resultDigest':digest(result),'stages':[self.stage('recipes','conformidade' if not conform['skipped'] else 'skip',conform),self.stage('rules','MotorRegras.decidir',verdict),self.stage('metacognition','validate',list(meta))]}
 def event_key(self,kind,body):return digest([self.revision,kind,body])
 def persist(self,kind,body):
  # Caller provides transaction; this is separate evidence, not graph learning.
  k=self.event_key(kind,body)
  row=self.db.execute('INSERT OR IGNORE INTO factory_audit VALUES(?,?,?)',(k,kind,canonical(body)))
  if row.rowcount:
   if kind=='final' and body.get('approved'):
    self.meta.assertion(self.db,k,'typed_factory_verified',True,time.time(),None,body['resultDigest'])
   elif kind=='negative' or kind=='final' and not body.get('approved'):
    self.meta.reflect(self.db,'receita','player-factory-r46',{'audit':k,'reason':body.get('reason','final gate rejected')})
  return k
 def status(self):
  return {'revision':self.revision,'factorySources':self.manifest,'cacheHits':self.cache_hits,'cacheMisses':self.cache_misses,'audit':dict(self.db.execute('SELECT kind,count(*) FROM factory_audit GROUP BY kind')),'metaAssertions':self.db.execute('SELECT count(*) FROM mmc30_afirmacoes').fetchone()[0],'metaReflections':self.db.execute('SELECT count(*) FROM mmc30_falhas').fetchone()[0]}

