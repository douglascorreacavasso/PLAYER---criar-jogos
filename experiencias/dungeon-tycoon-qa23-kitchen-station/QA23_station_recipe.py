"""One authorial stove/cauldron subassembly in a caller-provided envelope.
No game asset or texture. Output is proposal-only rip-modelo/1, local coordinates.
Usage: python QA23_station_recipe.py width height depth output.json
"""
import json,math,sys
from pathlib import Path
def cross(a,b):return (a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0])
def dot(a,b):return sum(x*y for x,y in zip(a,b))
def mesh_volume(v,f):return sum(dot(v[a],cross(v[b],v[c])) for a,b,c in f)/6
def build(width,height,depth):
 if any(not math.isfinite(v) or v<=0 for v in (width,height,depth)) or width<depth*.9 or height<depth*1.30:raise ValueError('envelope incompatível: não gerar')
 o={'formato':'rip-modelo/1','nome':'player-qa23-estacao-fogao-proposta','pixel':True,'origem':'PLAYER QA23 submontagem procedural autoral; proposta, sem runtime','raizes':[0],'nos':[{'nome':'raiz','pai':-1,'malha':-1,'t':[0,0,0],'r':[0,0,0,1],'s':[1,1,1]}],'malhas':[],'mats':[],'anims':[]}
 def add(name,v,f,color):
  if mesh_volume(v,f)<0:f=[(a,c,b) for a,b,c in f]
  if mesh_volume(v,f)<=1e-12:raise ValueError('volume inválido '+name)
  mi=len(o['malhas']);mat=len(o['mats']);o['mats'].append({'nome':name,'tex':None,'cor':[*(q/255 for q in color),1],'emissao':[0,0,0],'corte':None,'transp':False,'duplo':False})
  o['malhas'].append([{'v':[round(x,10) for p in v for x in p],'i':[x for t in f for x in t],'n':[],'uv':[],'mat':mat}])
  o['nos'].append({'nome':name,'pai':0,'malha':mi,'t':[0,0,0],'r':[0,0,0,1],'s':[1,1,1]})
 def loops(name,rings,color,closed=False):
  n=len(rings[0]);assert all(len(q)==n for q in rings);v=[p for q in rings for p in q];f=[]
  for k in range(len(rings) if closed else len(rings)-1):
   a=k*n;b=((k+1)%len(rings))*n
   for i in range(n):
    j=(i+1)%n;f.extend([(a+i,a+j,b+j),(a+i,b+j,b+i)])
  if not closed:
   k=(len(rings)-1)*n
   for i in range(1,n-1):f.extend([(0,i+1,i),(k,k+i,k+i+1)])
  add(name,v,f,color)
 def circle(radius,y,x=0,z=0,n=8):return [(x+radius*math.cos(2*math.pi*i/n),y,z+radius*math.sin(2*math.pi*i/n)) for i in range(n)]
 def bevel(w,d,y,c):
  x=w/2;z=d/2;c=min(c,x*.45,z*.45);return [(-x+c,y,-z),(x-c,y,-z),(x,y,-z+c),(x,y,z-c),(x-c,y,z),(-x+c,y,z),(-x,y,z-c),(-x,y,-z+c)]
 def cuboid(name,pos,span,color,angle=0):
  x,y,z=pos;w,h,d=span;v=[]
  for zz in (-.5,.5):
   for xx,yy in [(-.5,-.5),(.5,-.5),(.5,.5),(-.5,.5)]:
    X=xx*w;Y=yy*h;v.append((x+math.cos(angle)*X-math.sin(angle)*Y,y+math.sin(angle)*X+math.cos(angle)*Y,z+zz*d))
  f=[(0,2,1),(0,3,2),(4,5,6),(4,6,7),(0,1,5),(0,5,4),(3,7,6),(3,6,2),(0,4,7),(0,7,3),(1,2,6),(1,6,5)]
  add(name,v,f,color)
 # Scale all vertical features by supplied height, maintaining old maximum envelope.
 D=depth;W=width;H=height;R=.44*D;top=.225*H;bottom=top
 loops('fogao-pedra-chanfrada',[bevel(W*.97,D*.96,0,D*.08),bevel(W,D,.06*H,D*.08),bevel(W*.97,D*.96,top,D*.08)],(49,54,62))
 # Outer-wall then inner-wall rings close at bottom and interior floor. Open top lumen.
 # A single manifold wall, not stacked solid prisms nor lid.
 rings=[circle(R*.66,top),circle(R*.95,top+.16*H),circle(R*.87,top+.39*H),circle(R,top+.50*H),circle(R*.76,top+.50*H),circle(R*.68,top+.34*H),circle(R*.49,top+.09*H)]
 loops('panela-oca-facetada',rings,(103,117,134))
 rim_y=top+.50*H
 loops('aro-metalico-chanfrado',[circle(R*.93,rim_y),circle(R,rim_y+.025*H),circle(R*.79,rim_y+.025*H),circle(R*.74,rim_y)],(140,151,161),True)
 # Soup inside the cavity, below the upper lip; sealed shallow disk.
 soup_y=top+.45*H
 loops('caldo-visivel',[circle(R*.66,soup_y-.012*H),circle(R*.66,soup_y)],(185,156,73))
 cuboid('ingrediente-laranja',(-R*.24,soup_y+.012*H,-R*.10),(R*.22,.024*H,R*.20),(190,92,42))
 cuboid('ingrediente-verde',(R*.20,soup_y+.010*H,R*.12),(R*.18,.020*H,R*.22),(96,132,68))
 # Hollow rectangular ears. Four rings define each sealed annular metal handle.
 def ear(side):
  cx=side*(R*1.06);cy=top+.35*H; w=R*.52; h=.13*H; thickness=R*.19
  def rect(w,h,z):return [(cx-w/2,cy-h/2,z),(cx+w/2,cy-h/2,z),(cx+w/2,cy+h/2,z),(cx-w/2,cy+h/2,z)]
  loops('alca-metal-'+('E' if side<0 else 'D'),[rect(w,h,-thickness/2),rect(w*.55,h*.52,-thickness/2),rect(w*.55,h*.52,thickness/2),rect(w,h,thickness/2)],(55,61,67),True)
 ear(-1);ear(1)
 # Two compact burner supports; top lies below pot flare, within old plate.
 for side in (-1,1):cuboid('apoio-queimador-'+('E' if side<0 else 'D'),(side*R*.89,top+.018*H,0),(R*.14,.036*H,R*1.45),(69,70,73))
 # Short wood ladle handle, angled out of soup, still inside original height.
 cuboid('cabo-colher',(R*.18,top+.55*H,-R*.18),(R*.15,.34*H,R*.12),(145,88,47),-.34)
 vs=[tuple(p) for m in o['malhas'] for q in m for p in zip(*[iter(q['v'])]*3)]
 if any(abs(x)>W/2+1e-8 or y< -1e-8 or y>H+1e-8 or abs(z)>D/2+1e-8 for x,y,z in vs):raise ValueError('fora do envelope')
 return o
if __name__=='__main__':
 if len(sys.argv)!=5:raise SystemExit('usage: width height depth output.json')
 Path(sys.argv[4]).write_text(json.dumps(build(*map(float,sys.argv[1:4])),ensure_ascii=False,separators=(',',':')),encoding='utf8')

