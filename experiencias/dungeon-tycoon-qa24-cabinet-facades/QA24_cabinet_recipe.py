"""QA24 six authorial cabinet proposals. Input: own existing rip-modelo kitchen interior. No imported game textures or meshes.
Usage: python cabinet_recipe.py kitchen_authorial.json output.json
"""
import math,json,sys
from pathlib import Path
def cross(a,b):return (a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0])
def vol(v,f):return sum(sum(v[i][k]*cross(v[j],v[l])[k] for k in range(3)) for i,j,l in f)/6
BOX=[(0,2,1),(0,3,2),(4,5,6),(4,6,7),(0,1,5),(0,5,4),(3,7,6),(3,6,2),(0,4,7),(0,7,3),(1,2,6),(1,6,5)]
def groups(m):
 g=[]
 for n in m['nos'][1:]:
  if n['nome']=='balcao':g.append([n])
  elif n['nome'] in ('tampo','gaveta','puxador'):g[-1].append(n)
 if len(g)!=6 or any(q[0]['nome']!='balcao' or q[1]['nome']!='tampo' or len(q) not in (2,4) for q in g):raise ValueError('unexpected authorial source')
 return g
def parts(m,nodes):
 a=[]
 for n in nodes:
  if n['r']!=[0,0,0,1]:raise ValueError('rotated reference')
  for q in m['malhas'][n['malha']]:
   v=[tuple(x*s+t for x,s,t in zip(p,n['s'],n['t'])) for p in zip(*[iter(q['v'])]*3)]
   f=list(zip(*[iter(q['i'])]*3));a.append((n['nome'],v,f,m['mats'][q['mat']]['cor'][:3]))
 return a
def bounds(a):
 vs=[v for _,verts,_,_ in a for v in verts]
 return [min(v[k] for v in vs) for k in range(3)],[max(v[k] for v in vs) for k in range(3)]
def build(m):
 o={'formato':'rip-modelo/1','nome':'qa24-six-cabinet-proposals','origem':'PLAYER QA24 procedural authorial review only, no runtime','pixel':True,'raizes':[0],'nos':[{'nome':'raiz','pai':-1,'malha':-1,'t':[0,0,0],'r':[0,0,0,1],'s':[1,1,1]}],'malhas':[],'mats':[],'anims':[]}
 def add(name,v,f,c):
  f=list(f)
  if vol(v,f)<0:f=[(i,k,j) for i,j,k in f]
  if vol(v,f)<=1e-12:raise ValueError('invalid volume')
  mi=len(o['malhas']);mat=len(o['mats'])
  o['mats'].append({'nome':name,'tex':None,'cor':[*(x/255 for x in c),1],'emissao':[0,0,0],'corte':None,'transp':False,'duplo':False})
  o['malhas'].append([{'v':[round(x,12) for q in v for x in q],'i':[x for q in f for x in q],'n':[],'uv':[],'mat':mat}])
  o['nos'].append({'nome':name,'pai':0,'malha':mi,'t':[0,0,0],'r':[0,0,0,1],'s':[1,1,1]})
 def chamfer(name,center,span,color):
  x,y,z=center;w,h,d=span;cx=w/2;cz=d/2;c=min(w,d)*.07
  ring=[(-cx+c,-cz),(cx-c,-cz),(cx,-cz+c),(cx,cz-c),(cx-c,cz),(-cx+c,cz),(-cx,cz-c),(-cx,-cz+c)]
  v=[(x+a,y+b*h/2,z+q) for b in (-1,1) for a,q in ring];f=[]
  for i in range(8):
   j=(i+1)%8;f += [(i,j,j+8),(i,j+8,i+8)]
  for i in range(1,7):f += [(0,i+1,i),(8,8+i,8+i+1)]
  add(name,v,f,color)
 def box(name,center,span,color):
  x,y,z=center;w,h,d=span;v=[(x+a*w/2,y+b*h/2,z+c*d/2) for c in (-1,1) for a,b in [(-1,-1),(1,-1),(1,1),(-1,1)]]
  add(name,v,BOX,color)
 info=[]
 for j,g in enumerate(groups(m)):
  a=parts(m,g);lo,hi=bounds(a);body,top=g[:2];cx,by,cz=body['t'];W,H,D=body['s'];f=cz+D/2;front=hi[2]-f
  if front<=1e-5:raise ValueError('no front clearance')
  prefix=f'cab{j+1}-';start=len(o['nos'])
  chamfer(prefix+'corpo-madeira',body['t'],body['s'],(97,46,34))
  chamfer(prefix+'tampo-chanfrado',top['t'],top['s'],(146,82,51))
  # Protruding shallow panels within prior front envelope. Dark cabinet substrate
  # forms the seam; no physical functionality or new occupancy.
  face_depth=front*.43;face_z=f+face_depth/2
  box(prefix+'gaveta-facial',(cx,.72*H,face_z),(W*.78,.23*H,face_depth),(124,60,38))
  for k in (-1,1):
   box(prefix+('porta-E' if k<0 else 'porta-D'),(cx+k*.212*W,.29*H,face_z),(W*.405,.49*H,face_depth),(116,59,41))
  knob_depth=front*.32
  box(prefix+'puxador-compacto',(cx,.72*H,f+face_depth+knob_depth/2),(W*.19,.027,knob_depth),(170,117,57))
  b=parts(o,o['nos'][start:]);low,high=bounds(b);tris=sum(len(f) for _,_,f,_ in b)
  assert tris<=114 and all(low[k]>=lo[k]-1e-9 and high[k]<=hi[k]+1e-9 for k in range(3))
  assert abs(high[1]-hi[1])<1e-9
  assert abs((low[0]+high[0])/2-cx)<1e-9
  info.append({'group':j+1,'before_triangles':sum(len(f) for _,_,f,_ in a),'after_triangles':tris,'components':len(b),'within_envelope':True,'top_height_preserved':True,'body_center_preserved':True,'functional_changes':False})
 return o,info
if __name__=='__main__':
 m=json.loads(Path(sys.argv[1]).read_text(encoding='utf8'));o,info=build(m);Path(sys.argv[2]).write_text(json.dumps(o,separators=(',',':')),encoding='utf8');print(json.dumps(info))
