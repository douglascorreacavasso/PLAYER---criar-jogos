import hashlib,json,re,math,heapq
from pathlib import Path
SOURCE="bca03801db4c389896adf0e406a5381b987e857443421654c6010d1927869a59"
SCHEMA="player.cognitive.memory/1"
# Hand-authored feature vocabulary; no learned claim for extraction itself.
VOCAB=(
("health","hp","vida","saude","life"),
("damage","dano","attack","ataque","hit"),
("directed route","route","path","porta","caminho","reachable","farthest"),
("first valid","first hit","primeiro","once","one hit"),
("xp","experience","experiencia","experi�ncia"),
("gold","ouro","coins","moedas","reward"),
("capacity","stored","store","capacidade","armazen"),
("stationary","station","head","cabeca","cabe�a","imovel"),
("fire","fogo","ray","cone","telegraph","cooldown","direction","raio"),
("topology","grid","square","grade","quadrado","room"),
("train","cargo","carried","transport","trem","carga","arrival","home"),
("runner","split","regen","regener","linhagem","lifecycle","division"),
("catalog","catalogo","cat�logo","custom","profile","roster","perfil","id"),
("scale","height","altura","escala","size","normalized"),
("titan","scrap","shark","kraken"),
("callback","fault","restoration","restore","rollback","restaur"),
)
def hashbytes(b):return hashlib.sha256(b).hexdigest()
def canonical(x):return json.dumps(x,sort_keys=True,separators=(",",":"),ensure_ascii=False,allow_nan=False)
def digest(x):return hashbytes(canonical(x).encode())
def feat(text):
 text=text.lower()
 return [float(any(re.search(r"(?<!\w)"+re.escape(t)+r"(?!\w)",text) for t in terms)) for terms in VOCAB]
def load_model(path):
 m=json.loads(Path(path).read_bytes())
 assert m["schema"]=="player.semantic.mlp3/1" and m["sourceDigest"]==SOURCE
 assert len(m["W1"])==len(VOCAB) and all(len(x)==3 for x in m["W1"]) and len(m["b1"])==3
 assert len(m["W2"])==3 and all(len(x)==len(m["classes"]) for x in m["W2"])
 assert len(m["b2"])==len(m["classes"])
 assert all(math.isfinite(v) for x in [m["b1"],m["b2"],*m["W1"],*m["W2"]] for v in x)
 return m
def infer(m,text):
 f=feat(text);z=tuple(math.tanh(m["b1"][j]+sum(f[i]*m["W1"][i][j] for i in range(len(f)))) for j in range(3))
 logits=[m["b2"][j]+sum(z[i]*m["W2"][i][j] for i in range(3)) for j in range(len(m["classes"]))]
 e=[math.exp(s-max(logits)) for s in logits];probs=[x/sum(e) for x in e]
 return z,probs
def receipt_nodes(cache,m):
 if cache["sourceDigest"]!=SOURCE:raise ValueError("source changed")
 weights={e["recipeHash"]:e["weight"] for e in cache["edges"]}
 nodes=[]
 for e in cache["entries"]:
  if e["sourceDigest"]!=SOURCE or hashbytes(e["receiptProof"].encode())!=e["firstReceiptHash"]:raise ValueError("receipt proof")
  p=json.loads(e["receiptProof"])
  if p["key"]!=e["contractHash"] or p["recipeHash"]!=e["recipeHash"] or p["outcome"]!="PASSED_MICROTEST" or p["failed"]:raise ValueError("unverified receipt")
  text=" ".join(p["checks"]); xyz,_=infer(m,text)
  nodes.append(dict(id=e["contractHash"],family=e["family"],goal=e["goal"],signature=e["signature"],recipeHash=e["recipeHash"],slots=e["steps"],sourceDigest=SOURCE,receipt=e["firstReceiptHash"],xyz=list(xyz),weight=max(.01,min(1.,weights[e["recipeHash"]])),provenance=e["provenance"]))
 if len({n["id"] for n in nodes})!=len(nodes):raise ValueError("duplicate")
 return nodes
def d2(a,b):return sum((x-y)**2 for x,y in zip(a,b))
def score(q,n,weighted):return d2(q,n["xyz"])/(n["weight"] if weighted else 1.)
def brute(q,nodes,weighted=False,k=3):
 return sorted(((score(q,n,weighted),n["id"],n) for n in nodes),key=lambda t:t[:2])[:k],len(nodes)
class KD:
 def __init__(self,nodes,depth=0):
  if not nodes:raise ValueError("empty index")
  self.low=tuple(min(n["xyz"][i] for n in nodes) for i in range(3));self.high=tuple(max(n["xyz"][i] for n in nodes) for i in range(3));self.maxw=max(n["weight"] for n in nodes)
  axis=max(range(3),key=lambda i:self.high[i]-self.low[i]);self.axis=axis;a=sorted(nodes,key=lambda n:(n["xyz"][axis],n["id"]));mid=len(a)//2
  self.n=a[mid];self.left=KD(a[:mid],depth+1) if mid else None;self.right=KD(a[mid+1:],depth+1) if mid+1<len(a) else None
 def insert(self,n):
  self.low=tuple(min(x,y) for x,y in zip(self.low,n["xyz"]));self.high=tuple(max(x,y) for x,y in zip(self.high,n["xyz"]));self.maxw=max(self.maxw,n["weight"])
  side="left" if (n["xyz"][self.axis],n["id"])<(self.n["xyz"][self.axis],self.n["id"]) else "right"
  child=getattr(self,side)
  if child is None:setattr(self,side,KD([n]))
  else:child.insert(n)
 def bound(self,q,weighted):
  return sum((max(self.low[i]-q[i],q[i]-self.high[i],0.))**2 for i in range(3))/(self.maxw if weighted else 1.)
 def search(self,q,weighted=False,k=3):
  best=[];visited=0
  def visit(t):
   nonlocal visited
   if t is None:return
   if len(best)==k and t.bound(q,weighted)>best[-1][0]+1e-14:return
   visited+=1;n=t.n
   best.append((score(q,n,weighted),n["id"],n));best.sort(key=lambda a:a[:2]);del best[k:]
   for ch in sorted([c for c in (t.left,t.right) if c],key=lambda c:c.bound(q,weighted)):visit(ch)
  visit(self);return best,visited

