"""Compose only authorial proposals into QA21 flattened model; no game asset imports.
Usage: compose.py old_unflattened old_flattened stove_proposal cabinets_proposal authorized_room_config output proof
"""
import json,hashlib,sys,copy,math
from pathlib import Path
def sha(p):return hashlib.sha256(Path(p).read_bytes()).hexdigest()
def read(p):return json.loads(Path(p).read_text(encoding='utf-8-sig'))
def flatten(m,node):
 assert node['r']==[0,0,0,1] and node['pai']==0
 q=copy.deepcopy(m['malhas'][node['malha']][0]);q['v']=[v*node['s'][i%3]+node['t'][i%3] for i,v in enumerate(q['v'])];return q
def bound(pp):
 a=[p for q in pp for p in zip(*[iter(q['v'])]*3)];return [min(p[k] for p in a) for k in range(3)],[max(p[k] for p in a) for k in range(3)]
def within(a,b,eps=1e-8):
 alo,ahi=bound(a);blo,bhi=bound(b);return all(alo[k]>=blo[k]-eps and ahi[k]<=bhi[k]+eps for k in range(3))
def compose(original,flat,stove,cabs,rooms):
 nodes=original['nos'][1:]; old=flat['malhas'][0]
 assert len(nodes)==len(old)==74 and flat['nos']==[{'nome':'cenario','pai':-1,'malha':0,'t':[0,0,0],'r':[0,0,0,1],'s':[1,1,1]}]
 assert [flatten(original,n) for n in nodes]==old and original['mats']==flat['mats']
 assert len(flat['mats'])==74 and [q['mat'] for q in old]==list(range(74))
 cabgroups=[]
 for i,n in enumerate(nodes):
  if n['nome']=='balcao':cabgroups.append([i])
  elif n['nome'] in ('tampo','gaveta','puxador'):cabgroups[-1].append(i)
 assert len(cabgroups)==6 and sum(map(len,cabgroups))==22
 stovegroup=list(range(2,12));assert [nodes[i]['nome'] for i in stovegroup]==['fogao','panela','aro-panela','tampa-panela','puxador-panela','alca-panela','alca-panela','base-fogao','apoio-fogao','apoio-fogao']
 # Replace only first measured stove and all six facades.
 removed=set(stovegroup)|set(i for g in cabgroups for i in g);assert len(removed)==32
 mat_slots=list(sorted(removed));mats=copy.deepcopy(flat['mats']);mapped={}
 def incoming(model,nn,offset=(0,0,0)):
  q=flatten(model,nn);q['v']=[v+offset[i%3] for i,v in enumerate(q['v'])]
  mat=copy.deepcopy(model['mats'][q['mat']]);assert mat['tex'] is None
  # Preserve material category for existing pixel shader. Does not establish Unity appearance.
  if 'corpo-madeira' in mat['nome'] or 'porta-' in mat['nome'] or mat['nome']=='cabo-colher':mat['nome']='balcao-'+mat['nome']
  idx=mat_slots.pop(0) if mat_slots else len(mats)
  if idx==len(mats):mats.append(mat)
  else:mats[idx]=mat
  q['mat']=idx;return q
 groups=[]
 for i,g in enumerate(cabgroups):
  nn=cabs['nos'][1+6*i:1+6*(i+1)]
  new=[incoming(cabs,n) for n in nn]
  assert within(new,[old[x] for x in g]);assert abs(bound(new)[1][1]-bound([old[x] for x in g])[1][1])<1e-8
  mapped[g[0]]=new;groups.append(('cabinet',g,new))
 slo,shi=bound([old[x] for x in stovegroup]);offset=((slo[0]+shi[0])/2,slo[1],(slo[2]+shi[2])/2)
 new=[incoming(stove,n,offset) for n in stove['nos'][1:]]
 assert within(new,[old[x] for x in stovegroup]);mapped[stovegroup[0]]=new;groups.append(('stove',stovegroup,new))
 pp=[];untouched=[]
 for i,q in enumerate(old):
  if i in mapped:pp+=mapped[i]
  if i not in removed:untouched.append((i,len(pp)));pp.append(copy.deepcopy(q))
 assert len(pp)==89 and sum(len(q['i'])//3 for q in pp)==1616 and len(mats)==89 and len(untouched)==42
 assert all(pp[b]==old[a] and mats[old[a]['mat']]==flat['mats'][old[a]['mat']] for a,b in untouched)
 assert len(set(q['mat'] for q in pp))==89
 # Existing room blocker bounds are source anatomy normalized positions, not world physical collision.
 checked=[]
 for room in rooms:
  if room['id'] not in (910005,910006):continue
  an=room['anatomia'];w,d=an['tam'];blockers=[(x*w,z*d,(x+s)*w,(z+t)*d) for x,z,s,t in an['bloqueios']]
  for kind,g,new in groups:
   lo,hi=bound(new)
   assert any(lo[0]>=x-1e-8 and hi[0]<=X+1e-8 and lo[2]>=z-1e-8 and hi[2]<=Z+1e-8 for x,z,X,Z in blockers),(room['id'],kind,g)
  checked.append({'id':room['id'],'blockers':len(blockers),'seats':len(an['assentos']),'all_7_groups_in_existing_blockers':True})
 assert len(checked)==2
 result=copy.deepcopy(flat);result['nome']='player-autoral-qa25-kitchen';result['origem']='PLAYER QA25 authorial integrated candidate, no Unity runtime';result['malhas']=[pp];result['mats']=mats
 proof={'schema':'player.qa25.compose-proof/1','before_parts':74,'before_triangles':1048,'after_parts':89,'after_triangles':1616,'untouched_primitives':42,'untouched_material_indices_and_bytes':True,'untouched_order':True,'same_identity_root':True,'new_geometry_within_previous_envelopes':True,'top_height_preserved_all_cabinets':True,'room_blocker_checks':checked,'new_functional_objects':0,'scope':'authorial proposal, no collision/runtime validation'}
 return result,proof
if __name__=='__main__':
 src,flat,stove,cabs,rooms,out,proof=sys.argv[1:]
 result,data=compose(*map(read,(src,flat,stove,cabs,rooms)))
 Path(out).write_text(json.dumps(result,separators=(',',':'),ensure_ascii=False),encoding='utf8')
 data['pins']={k:sha(v) for k,v in [('original',src),('flat',flat),('stove',stove),('cabinets',cabs),('result',out)]}
 Path(proof).write_text(json.dumps(data,indent=2),encoding='utf8');print(json.dumps(data))
