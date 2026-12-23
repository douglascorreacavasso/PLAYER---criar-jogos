"""PLAYER QA21 authorial kitchen interior recipe.
Requires caller-supplied authorized anatomy JSON. Contains no private layout,
game mesh or texture. Usage: python interior_recipe.py anatomy.json candidate.json
"""
import sys,json,math
from pathlib import Path
import numpy as np
boxv=[[-.5,-.5,-.5],[.5,-.5,-.5],[.5,.5,-.5],[-.5,.5,-.5],[-.5,-.5,.5],[.5,-.5,.5],[.5,.5,.5],[-.5,.5,.5]]
boxt=[[0,2,1],[0,3,2],[4,5,6],[4,6,7],[0,1,5],[0,5,4],[3,7,6],[3,6,2],[0,4,7],[0,7,3],[1,2,6],[1,6,5]]
def build(name):
 return {'formato':'rip-modelo/1','nome':name,'pixel':True,'origem':'PLAYER QA21 geometria autoral, calibrada por metricas privadas','raizes':[0],'nos':[{'nome':'raiz','pai':-1,'malha':-1,'t':[0,0,0],'r':[0,0,0,1],'s':[1,1,1]}],'malhas':[],'mats':[],'anims':[]}
def add(o,name,pos,span,c,shape='box',n=6):
 if shape=='box':v,t=boxv,boxt
 elif shape=='prism':
  v=[(math.cos(2*math.pi*i/n)*.5,y,math.sin(2*math.pi*i/n)*.5) for y in (-.5,.5) for i in range(n)]
  t=[]
  for i in range(n):
   j=(i+1)%n;t += [[i,j,j+n],[i,j+n,i+n]]
  for i in range(1,n-1):t += [[0,i+1,i],[n,n+i,n+i+1]]
 elif shape=='gem':
  v=[(math.cos(2*math.pi*i/n)*.5,0,math.sin(2*math.pi*i/n)*.5) for i in range(n)]+[(0,-.5,0),(0,.5,0)]
  t=[[i,(i+1)%n,n] for i in range(n)]+[[i,n+1,(i+1)%n] for i in range(n)]
 mid=len(o['mats']);o['mats'].append({'nome':name,'tex':None,'cor':[*(np.array(c)/255).tolist(),1],'emissao':[0,0,0],'corte':None,'transp':False,'duplo':False})
 mi=len(o['malhas']);o['malhas'].append([{'v':np.array(v).flatten().tolist(),'i':np.array(t).flatten().tolist(),'n':[],'uv':[],'mat':mid}])
 o['nos'].append({'nome':name,'pai':0,'malha':mi,'t':pos,'r':[0,0,0,1],'s':span})
def fill(o,name,items):
 for i,(p,s,c,*sh) in enumerate(items):add(o,f'{name}-{i}',p,s,c,*(sh or ['box']))
stone=(101,105,109); lightstone=(164,168,164); dark=(51,48,58); gold=(195,142,52); wood=(109,55,39); lightwood=(149,88,57); cream=(205,198,178); teal=(67,115,113); purple=(114,71,122); burgundy=(110,49,65)

def generate(an):
 o=build('cozinha-interior-candidata')
 Lx,Lz=an['tam']
 for i,(x,z,w,h) in enumerate(an['bloqueios']):
  # placements in original normalized anatomy grid, not world active
  sx=w*Lx;sz=h*Lz;cx=(x+w/2)*Lx;cz=(z+h/2)*Lz
  if min(sx,sz)<.13:continue
  add(o,'balcao',[cx,.19,cz],[sx*.91,.38,sz*.92],wood)
  add(o,'tampo',[cx,.41,cz],[sx*.95,.065,sz*.95],lightwood)
  if sx>.23 and sz>.22:
   add(o,'fogao',[cx,.455,cz],[sx*.43,.065,sz*.65],dark)
   d=min(sx,sz)
   add(o,'panela',[cx,.525,cz],[d*.38,.16,d*.38],stone,'prism',6)
   add(o,'aro-panela',[cx,.61,cz],[d*.47,.035,d*.47],lightstone,'prism',6)
   add(o,'tampa-panela',[cx,.64,cz],[d*.42,.04,d*.42],dark,'prism',6)
   add(o,'puxador-panela',[cx,.685,cz],[d*.16,.06,d*.13],gold)
   for direction in (-1,1):
    add(o,'alca-panela',[cx+direction*d*.25,.55,cz],[d*.14,.06,d*.13],dark)
   add(o,'base-fogao',[cx,.46,cz],[d*.62,.035,d*.62],stone,'prism',8)
   for direction in (-1,1):
    add(o,'apoio-fogao',[cx,.48,cz+direction*d*.28],[d*.56,.045,d*.07],dark)
  # drawer faces and shelf caps within the same blockage
  if sx>.25:
   add(o,'gaveta',[cx,.26,cz+sz*.39],[sx*.52,.13,sz*.10],lightwood)
   add(o,'puxador',[cx,.27,cz+sz*.445],[sx*.19,.035,sz*.07],gold)
 for i,s in enumerate(an['assentos']):
  x,_,z=s['pos'];add(o,'assento',[x,.23,z],[.15,.106,.15],lightwood)
  add(o,'pe',[x,.1,z],[.085,.20,.085],wood)
  add(o,'travessa',[x,.13,z],[.12,.04,.04],dark)
 # no new floor or walls: existing native shell/doors remain; candidate only interior.

 return o
if __name__=='__main__':
 an=json.loads(Path(sys.argv[1]).read_text(encoding='utf-8-sig'))
 Path(sys.argv[2]).write_text(json.dumps(generate(an),ensure_ascii=False),encoding='utf8')
