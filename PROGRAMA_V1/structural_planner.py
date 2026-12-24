"""PLAYER structural adaptation pilot: typed geometry on isolated canonical copies.
No generated code, game saves, native runtime calls or unbounded execution."""
from copy import deepcopy
from hashlib import sha256
from pathlib import Path
import json, math, os, re
from project_store import StoreError, atomic_bytes, encode, LOCK
from canonical_store import check_document

VERSION='player.structural/1'
STRATEGIES=('expand','anchor','connector','modular','resize','keep')
ID=re.compile(r'^[A-Za-z0-9_-]{1,80}$')
EXPERIENCE={"id":"QA44","source":"real Unity receipts: 103/103","lessons":["dimensions do not prove legal placement","preserve scale; try expandable terrain and legal connectors","rebuild native navigation before gameplay","copy, backup and rollback"],"role":"prior design knowledge; excluded from holdout scoring"}
def need(ok,msg,status=400):
    if not ok: raise StoreError(msg,status)
def digest(x): return sha256(json.dumps(x,sort_keys=True,ensure_ascii=False,allow_nan=False,separators=(',',':')).encode()).hexdigest()
def safe_id(x): return isinstance(x,str) and ID.fullmatch(x) is not None
def intv(x,lo,hi): return type(x) is int and lo<=x<=hi
def fields(x,required,optional=()):
    need(type(x) is dict and set(required)<=set(x)<=set(required)|set(optional),'Contrato estrutural invalido')
def rect(e):
    t=e['transform'];p=t['position'];s=t['size']
    need(type(p) is list and len(p)==3 and type(s) is list and len(s)==3 and all(type(v) in (int,float) and math.isfinite(v) for v in p+s),'Transform invalido')
    need(t['rotation']==[0,0,0,1] and t['pivot'] in ('base','center'),'Apenas retangulos sem rotacao; importar medida validada')
    x,z=p[0]-s[0]/2,p[2]-s[2]/2
    need(all(int(v)==v for v in (x,z,s[0],s[2])) and s[1]>0 and s[0]>0 and s[2]>0,'Medidas inteiras em metros exigidas')
    return (int(x),int(z),int(s[0]),int(s[2]))
def inside(r,w,d):return r[0]>=0 and r[1]>=0 and r[0]+r[2]<=w and r[1]+r[3]<=d
def overlap(a,b):return a[0]<b[0]+b[2] and b[0]<a[0]+a[2] and a[1]<b[1]+b[3] and b[1]<a[1]+a[3]
def adjacent(a,b):return ((a[0]+a[2]==b[0] or b[0]+b[2]==a[0]) and min(a[1]+a[3],b[1]+b[3])-max(a[1],b[1])>=2) or ((a[1]+a[3]==b[1] or b[1]+b[3]==a[1]) and min(a[0]+a[2],b[0]+b[2])-max(a[0],b[0])>=2)
def canonical_guard(doc):
    check_document(doc)
    need(len(encode(doc))<=2_000_000 and len(doc['scenes'])<=64 and len(doc['assets'])<=10000,'Documento acima do limite',413)
    stack=[(doc,0)];count=0
    while stack:
        x,depth=stack.pop();count+=1
        need(count<=100000 and depth<=60,'Limite estrutural')
        if type(x) is dict:
            need(not set(x)&{'__proto__','constructor','prototype'},'Chave reservada')
            stack.extend((v,depth+1) for v in x.values())
        elif type(x) is list:stack.extend((v,depth+1) for v in x)
        elif type(x) is float:need(math.isfinite(x),'Valor nao finito')
    assets=set()
    for a in doc['assets']:
        need(type(a) is dict and safe_id(a.get('id')) and a['id'] not in assets and isinstance(a.get('sha256'),str) and re.fullmatch('[a-f0-9]{64}',a['sha256']) and isinstance(a.get('license'),str) and a['license'].strip(),'Asset invalido')
        assets.add(a['id'])
    ids=set()
    for sc in doc['scenes']:
        need(safe_id(sc.get('id')) and sc['id'] not in ids and type(sc.get('entities')) is list and len(sc['entities'])<=2000,'Cena invalida')
        ids.add(sc['id']);es={}
        for e in sc['entities']:
            need(safe_id(e.get('id')) and e['id'] not in es and type(e.get('components')) is dict and type(e.get('assetRefs')) is list and all(x in assets for x in e['assetRefs']),'Entidade ou asset invalido')
            es[e['id']]=e
        for e in es.values():
            parent=e.get('parent');seen={e['id']}
            while parent is not None:
                need(parent in es and parent not in seen,'Hierarquia invalida')
                seen.add(parent);parent=es[parent].get('parent')
    need(doc.get('entryScene') in ids and doc.get('activeScene') in ids,'Cena inicial/ativa invalida')
def shape_doc(doc,scene_id):
    canonical_guard(doc);need(safe_id(doc.get('id')) and safe_id(scene_id),'ID invalido')
    scene=next((s for s in doc['scenes'] if s.get('id')==scene_id),None);need(scene is not None and scene.get('dimension')=='3D' and scene.get('units')=='meter','Cena 3D metrica necessaria')
    rules=scene.get('extensions',{}).get('structural')
    fields(rules,('map','target','anchor','editable','max','maxStages','researchCost','saveRisk','scaleConsent'),('connectorWidth','modules'))
    need(type(rules['editable']) is list and all(type(x) is str for x in rules['editable']) and len(set(rules['editable']))==len(rules['editable']) and set(rules['editable'])<=set(('map','anchor','connector','module','scale','navigation')),'Permissoes invalidas')
    need(intv(rules.get('connectorWidth',2),2,8),'Largura de corredor invalida')
    need(type(rules['saveRisk']) is bool and type(rules['scaleConsent']) is bool and intv(rules['maxStages'],0,2) and intv(rules['researchCost'],1,100),'Politica invalida')
    need(type(rules['max']) is list and len(rules['max'])==2 and all(intv(x,1,512) for x in rules['max']),'Limite invalido')
    need(type(scene.get('entities')) is list and 2<=len(scene['entities'])<=100,'Quantidade de entidades')
    entities={e.get('id'):e for e in scene['entities']};need(len(entities)==len(scene['entities']) and all(safe_id(i) for i in entities),'IDs duplicados')
    mapid,targetid,anchorid=rules['map'],rules['target'],rules['anchor']
    need(mapid in entities and targetid in entities and mapid!=targetid and (anchorid is None or anchorid in entities and anchorid not in (mapid,targetid)),'Entidades alvo invalidas')
    need(entities[mapid].get('parent') is None and entities[targetid].get('parent') is None,'Mapa/alvo hierarquico exige transform mundial verificado')
    need(all(e.get('parent') is None for i,e in entities.items() if i not in (mapid,targetid) and e.get('components',{}).get('structuralSolid') is not False),'Solido hierarquico exige transform mundial verificado')
    bounds=rect(entities[mapid]);need(bounds[:2]==(0,0),'Origem do mapa necessita 0,0')
    w,d=bounds[2:];need(w<=rules['max'][0] and d<=rules['max'][1],'Limite abaixo do mapa atual')
    obstacles={i:rect(e) for i,e in entities.items() if i not in (mapid,targetid) and e.get('components',{}).get('structuralSolid') is not False}
    need(anchorid is None or anchorid in obstacles and entities[anchorid].get('components',{}).get('structuralSolid') is True,'Ancora sem solidez declarada')
    need(all(inside(q,w,d) for q in obstacles.values()),'Solido original fora do mapa; revisao obrigatoria')
    targ=rect(entities[targetid]);need(targ[2]<=512 and targ[3]<=512,'Alvo grande demais')
    return scene,rules,entities,(w,d),obstacles,targ
def legal(r,w,d,obs,anchor=None):
    return inside(r,w,d) and not any(overlap(r,b) for b in obs) and (anchor is None or adjacent(r,anchor))
def placement(w,d,t,obs,anchor):
    if t[2]>w or t[3]>d:return None
    # Candidate positions include exact pose, obstacle edges and a bounded full integer perimeter search.
    if legal(t,w,d,obs,anchor):return t
    xs={0,w-t[2],t[0]};zs={0,d-t[3],t[1]}
    for a in obs:
        xs.update((a[0],a[0]+a[2],a[0]-t[2],a[0]+a[2]-t[2]))
        zs.update((a[1],a[1]+a[3],a[1]-t[3],a[1]+a[3]-t[3]))
    if anchor:
        a=anchor
        ps=[(x,z,t[2],t[3]) for x in (a[0]-t[2],a[0]+a[2]) for z in range(max(0,a[1]-t[3]+2),min(d-t[3],a[1]+a[3]-2)+1)]
        ps += [(x,z,t[2],t[3]) for z in (a[1]-t[3],a[1]+a[3]) for x in range(max(0,a[0]-t[2]+2),min(w-t[2],a[0]+a[2]-2)+1)]
    else:ps=[(x,z,t[2],t[3]) for x in xs for z in zs]
    ps.sort(key=lambda r:(abs(r[0]-t[0])+abs(r[1]-t[1]),r[0],r[1]))
    return next((r for r in ps if legal(r,w,d,obs,anchor)),None)
def corridors(w,d,t,obs,anchor,wide):
    # straight connector, exact end contact, no existing object displacement
    if anchor is None:return None
    for length in range(2,min(32,max(w,d))+1):
        a=anchor
        for q in [(a[0]+a[2],a[1],length,wide),(a[0]-length,a[1],length,wide),(a[0],a[1]+a[3],wide,length),(a[0],a[1]-length,wide,length)]:
            if not legal(q,w,d,obs,a):continue
            r=placement(w,d,t,obs+[q],q)
            if r is not None:return q,r
    return None
def plan(doc,scene_id,feedback=None):
    scene,r,e,(w,d),obs,t=shape_doc(doc,scene_id);values=list(obs.values());anchor=obs.get(r['anchor']);edit=set(r['editable'])
    info={'current':[w,d],'target':list(t),'outside':not inside(t,w,d),'collision':any(overlap(t,o) for o in values),'anchorContact':anchor is None or adjacent(t,anchor),'editable':sorted(edit),'fixed':['original IDs','asset hashes','existing transforms','protected obstacles','original document','save integrity'],'saveRisk':r['saveRisk']}
    alternatives=[]
    def add(kind,operations,why,utility,risk,cost,progress,pending=False):
        learned=max(-4,min(4,(feedback or {}).get(kind,0)))
        score=utility-risk-cost-progress+learned
        alternatives.append({'kind':kind,'operations':operations,'reason':why,'score':score,'breakdown':{'functionality':utility,'risk':risk,'cost':cost,'progression':progress,'feedback':learned,'preservesScale':kind!='resize'},'pendingNative':pending,'canExplore':not pending,'canApply':not pending and not r['saveRisk']})
    if legal(t,w,d,values,anchor):add('keep',[],'Posicao atual valida; nenhuma alteracao',100,0,0,0)
    if 'anchor' in edit and 'navigation' in edit:
        q=placement(w,d,t,values,anchor)
        if q and q!=t:add('anchor',[{'op':'place','rect':list(q)},{'op':'invalidateNavigation','reason':'target moved'}],'Encaixe alternativo preserva escala',100,4,2,0)
    if 'map' in edit and 'navigation' in edit:
        for n in range(1,r['maxStages']+1):
            nw,nd=min(r['max'][0],w*(2**n)),min(r['max'][1],d*(2**n))
            if (nw,nd)==(w,d):continue
            q=placement(nw,nd,t,values,anchor) if 'anchor' in edit else (t if legal(t,nw,nd,values,anchor) else None)
            connector=None
            if q is None and 'connector' in edit and 'anchor' in edit:
                result=corridors(nw,nd,t,values,anchor,r.get('connectorWidth',2))
                if result:connector,q=result
            if q:
                ops=[{'op':'expand','size':[nw,nd],'stages':n,'costVisitors':r['researchCost']}]
                if connector:ops.append({'op':'connector','rect':list(connector)})
                if q!=t:ops.append({'op':'place','rect':list(q)})
                ops.append({'op':'invalidateNavigation','reason':'map geometry changed'})
                add('expand',ops,'Expandir terreno por pesquisa preserva arte e regras; revisar navegacao nativa',100,12+4*bool(connector),4*n,3*n)
                break
    if 'connector' in edit and 'anchor' in edit and 'navigation' in edit and intv(r.get('connectorWidth',2),2,8):
        result=corridors(w,d,t,values,anchor,r.get('connectorWidth',2))
        if result:
            co,q=result;add('connector',[{'op':'connector','rect':list(co)},{'op':'place','rect':list(q)},{'op':'invalidateNavigation','reason':'connector geometry changed'}],'Corredor legal dobra a capacidade de ancoragem sem alterar original',100,7,4,0)
    if 'module' in edit and not legal(t,w,d,values,anchor):
        # Only a request to the geometry workshop: no synthetic model assets produced here.
        add('modular',[{'op':'requestModuleReview','footprint':list(t[2:]),'keepScale':True,'maxParts':4}],'Separar em poucas partes; exige corte e aberturas verificados pelo editor de malha',90,15,10,0,True)
    if 'scale' in edit and r['scaleConsent'] and 'anchor' in edit and 'navigation' in edit:
        scale=min(w/t[2],d/t[3],1)
        if scale<1:
            tt=t[:2]+(max(1,int(t[2]*scale)),max(1,int(t[3]*scale)))
            q=placement(w,d,tt,values,anchor)
            if q:add('resize',[{'op':'resizeExplicit','rect':list(q)},{'op':'invalidateNavigation','reason':'explicit scale change'}],'Reduz somente com consentimento expresso',70,18,4,0)
    alternatives.sort(key=lambda a:(-a['score'],a['kind']))
    if r['saveRisk']:
        for a in alternatives:a['canApply']=False
    payload={'schema':VERSION,'sourceDigest':digest(doc),'scene':scene_id,'diagnosis':info,'alternatives':alternatives,'recommended':alternatives[0]['kind'] if alternatives else None,'experience':EXPERIENCE['id'],'reviewRequired':True,'state':'exploratory','promotionApproved':False}
    payload['planDigest']=digest(payload)
    return payload
def place(e,q):
    x,z,w,d=q;e['transform']['position'][0]=x+w/2;e['transform']['position'][2]=z+d/2;e['transform']['size'][0]=w;e['transform']['size'][2]=d
def apply_copy(doc,scene_id,proposal,chosen):
    need(proposal['sourceDigest']==digest(doc),'Original alterado',409)
    scene,r,entities,_,obstacles,t=shape_doc(doc,scene_id)
    alt=next((a for a in proposal['alternatives'] if a['kind']==chosen),None)
    need(alt is not None and alt['canApply'] and not r['saveRisk'],'Alternativa nao aplicavel; preservado',409)
    new=deepcopy(doc);s,rr,es,(w,d),obs,_=shape_doc(new,scene_id)
    original=deepcopy(entities);anchor=obs.get(r['anchor'])
    navigation='unchanged';connect=[]
    for op in alt['operations']:
        k=op['op']
        if k=='expand':
            w,d=op['size'];place(es[r['map']],(0,0,w,d));s['extensions']['structuralResearch']={'stages':op['stages'],'visitorCost':op['costVisitors'],'status':'editor-preview-not-earned'}
        elif k=='connector':
            q=tuple(op['rect']);need(legal(q,w,d,list(obs.values()),anchor),'Corredor invalido',409)
            ident='structural-corridor-'+proposal['planDigest'][:12];need(ident not in es,'ID colidente',409)
            e={'id':ident,'name':'Corredor proposto','parent':None,'transform':{'position':[0,0,0],'rotation':[0,0,0,1],'size':[1,2,1],'pivot':'base'},'components':{'structuralSolid':True,'geometry':{'shape':'box'},'nativeReview':True},'assetRefs':[]}
            place(e,q);s['entities'].append(e);connect.append(q);anchor=q
        elif k in ('place','resizeExplicit'):
            q=tuple(op['rect']);need(legal(q,w,d,list(obs.values())+connect,anchor),'Colisao/limite/ancora invalida',409)
            need(k=='resizeExplicit' and r['scaleConsent'] or q[2:]==t[2:],'Escala bloqueada',409);place(es[r['target']],q)
        elif k=='invalidateNavigation': navigation='pending-native-rebuild'
        else: raise StoreError('Operacao desconhecida',409)
    final=rect(es[r['target']]);need(legal(final,w,d,list(obs.values())+connect,anchor),'Estado final invalido',409)
    need(all(es[i]==v for i,v in original.items() if i not in (r['map'],r['target'])),'Original protegido alterado',409)
    need(new['assets']==doc['assets'],'Assets alterados',409)
    if navigation!='unchanged':s['extensions']['navigationReview']={'status':navigation,'nativeExportBlocked':True}
    new['id']='structural-'+proposal['planDigest'][:20]+'-'+chosen;new['name']=doc['name']+' [copia estrutural]';new['revision']=doc['revision']+1
    new.setdefault('extensions',{})['structuralProvenance']={'sourceDigest':proposal['sourceDigest'],'planDigest':proposal['planDigest'],'strategy':chosen,'nativeValidated':False}
    return new
class StructuralStore:
    def __init__(self,root):self.root=Path(root).resolve()
    def _file(self,key):
        need(safe_id(key) and key.startswith('structural-'),'ID invalido');return self.root/(key+'.json')
    def feedback(self):
        f=self.root/'feedback.json'
        return json.loads(f.read_text(encoding='utf8')) if f.exists() else {'scores':{},'receipts':[]}
    def dispatch(self,route,b):
        if route=='experience':return {'prior':EXPERIENCE,'feedback':self.feedback()}
        if route=='plan':
            fields(b,('document','scene'));return {'plan':plan(b['document'],b['scene'],self.feedback()['scores'])}
        if route=='explore':
            fields(b,('document','scene','planDigest','strategy'))
            source=b['document'];p=plan(source,b['scene'],self.feedback()['scores'])
            need(b['planDigest']==p['planDigest'],'Plano divergente/revisar',409)
            alt=next((a for a in p['alternatives'] if a['kind']==b['strategy']),None)
            need(alt is not None and alt['canExplore'],'Somente alternativas geometricamente tipadas',409)
            # No I/O: clear save risk only on an in-memory hypothetical copy, never an authorization or real save mutation.
            synthetic=deepcopy(source)
            sc=next(s for s in synthetic['scenes'] if s['id']==b['scene'])
            sc['extensions']['structural']['saveRisk']=False
            synth_plan=plan(synthetic,b['scene'],self.feedback()['scores'])
            out=apply_copy(synthetic,b['scene'],synth_plan,b['strategy'])
            return {'state':'exploratory','promotionApproved':False,'syntheticOnly':True,'saved':False,'sourceDigest':digest(source),'hypotheticalDigest':digest(out),'operations':alt['operations'],'nativeReviewRequired':True}
        if route=='apply':
            fields(b,('document','scene','planDigest','strategy','copyOnly'))
            need(b['copyOnly'] is True,'Aceite explicito de copia necessaria',403)
            p=plan(b['document'],b['scene'],self.feedback()['scores']);need(b['planDigest']==p['planDigest'],'Plano divergente/revisar',409)
            out=apply_copy(b['document'],b['scene'],p,b['strategy']);f=self._file(out['id']);need(not f.exists(),'Copia ja existe',409)
            record={'document':out,'source':b['document'],'sourceDigest':digest(b['document']),'plan':p,'strategy':b['strategy'],'state':'exploratory','promotionApproved':False}
            atomic_bytes(f,encode(record));return {'id':out['id'],'document':out,'sourceDigest':record['sourceDigest'],'candidateDigest':digest(out),'nativeReviewRequired':True,'state':'exploratory','promotionApproved':False}
        if route=='rollback':
            fields(b,('id','candidateDigest'));f=self._file(b['id']);need(f.exists(),'Copia ausente',404);rec=json.loads(f.read_text(encoding='utf8'))
            need(rec['state']=='exploratory' and digest(rec['document'])==b['candidateDigest'],'Revisao alterada',409)
            need(digest(rec['source'])==rec['sourceDigest'],'Backup divergente',409)
            rec['state']='rolledBack';rec['document']=rec['source'];atomic_bytes(f,encode(rec));return {'restoredDigest':digest(rec['document']),'sourceUntouched':True}
        if route=='feedback':
            fields(b,('id','rating'));need(type(b['rating']) is int and b['rating'] in (-1,1),'Avaliacao invalida')
            f=self._file(b['id']);need(f.exists(),'Copia ausente',404);rec=json.loads(f.read_text(encoding='utf8'));m=self.feedback()
            need(rec['state']=='exploratory' and not any(x['id']==b['id'] for x in m['receipts']),'Feedback duplicado ou candidato restaurado',409)
            need(len(m['receipts'])<1000,'Limite de memoria; exportar',409)
            k=rec['strategy'];m['scores'][k]=max(-4,min(4,m['scores'].get(k,0)+b['rating']))
            m['receipts'].append({'id':b['id'],'strategy':k,'rating':b['rating'],'planDigest':rec['plan']['planDigest']});atomic_bytes(self.root/'feedback.json',encode(m));return {'feedback':m}
        raise StoreError('Rota estrutural desconhecida',404)
