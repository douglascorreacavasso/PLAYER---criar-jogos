import json, os,sys,tempfile,threading,subprocess,hashlib
from pathlib import Path
from urllib.request import Request,urlopen
from urllib.error import HTTPError
from copy import deepcopy
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
data=tempfile.TemporaryDirectory()
os.environ['PLAYER_DATA_DIR']=data.name
os.environ['PLAYER_STRUCTURAL_PLANNER']='1'
import servidor as server
from structural_planner import digest,rect,legal
server.garantir(); h=server.ThreadingHTTPServer(('127.0.0.1',0),server.Tratador); thread=threading.Thread(target=h.serve_forever,daemon=True);thread.start()
base='http://127.0.0.1:'+str(h.server_port)
proof=[]
def verify(name,x):
    proof.append({'test':name,'pass':bool(x)})
    if not x:raise AssertionError(name)
def post(route,b,status=200,origin=True):
    headers={'Content-Type':'application/json'}
    if origin:headers['Origin']=base
    try:
        with urlopen(Request(base+'/api/player/structural/'+route,json.dumps(b).encode(),headers),timeout=10) as f:j=json.load(f);code=f.status
    except HTTPError as e:j=json.load(e);code=e.code
    verify(route+' HTTP '+str(status),code==status)
    return j
def en(i,x,z,w,d,solid=False):return {'id':i,'name':i,'parent':None,'transform':{'position':[x+w/2,0,z+d/2],'rotation':[0,0,0,1],'size':[w,1,d],'pivot':'base'},'components':{'structuralSolid':solid},'assetRefs':[]}
def doc(i,w,d,target,edit,anchor=(0,0,4,8),extra=(),maxsize=None,stages=2,risk=False,consent=False):
    entities=[en('map',0,0,w,d),en('target',*target)]
    if anchor:entities.append(en('anchor',*anchor,True))
    entities.extend(en('obs'+str(k),*q,True) for k,q in enumerate(extra))
    return {'schema':'player.project/2','id':i,'name':i,'revision':0,'entryScene':'scene-1','activeScene':'scene-1','assets':[],'scenes':[{'id':'scene-1','name':'scene','dimension':'3D','units':'meter','axis':'Y-up','tickHz':60,'entities':entities,'extensions':{'structural':{'map':'map','target':'target','anchor':'anchor' if anchor else None,'editable':edit,'max':maxsize or [w*4,d*4],'maxStages':stages,'researchCost':12,'saveRisk':risk,'scaleConsent':consent,'connectorWidth':2}}}],'extensions':{}}
def apply(d,p,kind=None):
    j=post('apply',{'document':d,'scene':'scene-1','planDigest':p['planDigest'],'strategy':kind or p['recommended'],'copyOnly':True})
    verify('digest original '+d['id'],digest(d)==j['sourceDigest'])
    candidate=j['document'];verify('assets preserved '+d['id'],candidate['assets']==d['assets'])
    # Use actual PLAYER canonical validator on the output, not a replacement validator.
    root=Path(__file__).resolve().parents[1]
    js="const fs=require('fs'),C=require('./web/engines/canonical_project.js');C.validate(JSON.parse(fs.readFileSync(0,'utf8')));"
    result=subprocess.run(['node','-e',js],input=json.dumps(candidate),text=True,cwd=root,capture_output=True)
    verify('native PLAYER canonical validator '+d['id'],result.returncode==0)
    return j
def getplan(d):return post('plan',{'document':d,'scene':'scene-1'})['plan']
try:
    nav=['map','anchor','connector','module','navigation']
    cases=[
      (doc('assembly-31',20,20,(4,0,31,15),nav),'expand',1),
      (doc('rail-64',22,18,(4,0,64,13),nav),'expand',2),
      (doc('fixed-module',20,20,(4,0,24,4),['anchor','module']),'modular',None),
      (doc('fixed-denied',20,20,(4,0,24,4),['anchor']),'none',None),
      (doc('no-consent',20,20,(4,0,24,4),['anchor','scale','navigation']),'none',None),
      (doc('scaled',20,20,(0,0,25,5),['anchor','scale','navigation'],anchor=None,consent=True),'resize',None),
      (doc('locked-position',20,20,(10,10,22,4),['map','navigation']),'none',None),
      (doc('unsafe-save',24,20,(4,0,35,5),nav,risk=True),'expand',1),
      (doc('legal',20,20,(4,0,8,6),nav),'keep',None),
      (doc('relocate',24,20,(4,1,6,6),nav,extra=[(4,1,6,6)]),'anchor',None),
      (doc('connector',26,16,(4,0,8,6),['anchor','connector','navigation'],anchor=(0,0,4,4),extra=[(4,2,8,8),(0,4,4,8)]),'connector',None),
      (doc('nav-locked',20,20,(4,0,25,6),['map','anchor']),'none',None),
      (doc('max-limit',18,16,(4,0,45,4),nav,maxsize=[36,32],stages=1),'modular',None),
      (doc('far-lab',27,17,(4,0,41,14),nav),'expand',1),
    ]
    # Frozen holdout: new dimensions, not QA44. No feedback before evaluation.
    outcomes=[]
    for d,want,stages in cases:
        pp=getplan(d);kind=pp['recommended'] or 'none'
        verify('strategy '+d['id']+' expected '+want,kind==want)
        alt=next((a for a in pp['alternatives'] if a['kind']==kind),None)
        if stages is not None:verify('number stages '+d['id'],alt['operations'][0]['stages']==stages)
        if d['id'] in ('unsafe-save','fixed-module','max-limit'):verify('blocked apply '+d['id'],not alt['canApply'])
        if d['id']=='unsafe-save':
            rootdir=Path(data.name)/'structural-candidates'
            before=set(rootdir.glob('*.json'))
            hyp=post('explore',{'document':d,'scene':'scene-1','planDigest':pp['planDigest'],'strategy':'expand'})
            verify('risky hypothesis no writes',hyp['state']=='exploratory' and hyp['syntheticOnly'] and not hyp['promotionApproved'] and not hyp['saved'] and before==set(rootdir.glob('*.json')) and hyp['sourceDigest']==digest(d))
            post('apply',{'document':d,'scene':'scene-1','planDigest':pp['planDigest'],'strategy':'expand','copyOnly':True},409)
        if alt and alt['canApply']:
            j=apply(d,pp);candidate=j['document']
            before=d['scenes'][0]['entities'];after=candidate['scenes'][0]['entities'];verify('protected entities unchanged '+d['id'],before[2:]==after[2:len(before)])
            if kind!='resize':verify('scale preserved '+d['id'],before[1]['transform']['size']==after[1]['transform']['size'])
            restored=post('rollback',{'id':j['id'],'candidateDigest':j['candidateDigest']});verify('rollback exact '+d['id'],restored['restoredDigest']==digest(d))
        # baseline only keep valid or resize (requires explicit consent, no structural adaptation)
        baseline_success=(want=='keep' or want=='resize') and not d['scenes'][0]['extensions']['structural']['saveRisk']
        outcomes.append({'id':d['id'],'expected':want,'actual':kind,'plannerApplied':bool(alt and alt['canApply']),'baselineKeepOrResize':baseline_success,'preservesScale':kind!='resize'})
    d=doc('feedback-case',19,19,(4,0,29,10),nav);pp=getplan(d);j=apply(d,pp)
    m=post('feedback',{'id':j['id'],'rating':1});verify('feedback stored',m['feedback']['scores']['expand']==1)
    post('feedback',{'id':j['id'],'rating':1},409)
    d2=doc('feedback-new',21,17,(4,0,29,10),nav);p2=getplan(d2);verify('feedback bounded influence',p2['alternatives'][0]['breakdown']['feedback']==1)
    post('apply',{'document':d2,'scene':'scene-1','planDigest':p2['planDigest'],'strategy':'expand','copyOnly':False},403)
    stale=deepcopy(d2);stale['name']='Changed';post('apply',{'document':stale,'scene':'scene-1','planDigest':p2['planDigest'],'strategy':'expand','copyOnly':True},409)
    post('apply',{'document':d2,'scene':'scene-1','planDigest':p2['planDigest'],'strategy':'eval','copyOnly':True},409)
    post('rollback',{'id':'../anything','candidateDigest':j['candidateDigest']},400)
    post('rollback',{'id':j['id'],'candidateDigest':'wrong'},409)
    post('plan',{'document':{},'scene':'scene-1'},400)
    malformed=deepcopy(d2);del malformed['scenes'][0]['entities'][0]['transform'];post('plan',{'document':malformed,'scene':'scene-1'},400)
    hidden=deepcopy(d2);hidden['scenes'][0]['entities'][1]['parent']='anchor';post('plan',{'document':hidden,'scene':'scene-1'},400)
    broken=deepcopy(d2);broken['scenes'][0]['entities'][1]['assetRefs']=['missing'];post('plan',{'document':broken,'scene':'scene-1'},400)
    reserved=deepcopy(d2);reserved['extensions']['__proto__']={};post('plan',{'document':reserved,'scene':'scene-1'},400)
    post('plan',{'document':d2,'scene':'scene-1'},403,origin=False)
    os.environ['PLAYER_STRUCTURAL_PLANNER']='0';post('plan',{'document':d2,'scene':'scene-1'},503);os.environ['PLAYER_STRUCTURAL_PLANNER']='1'
    with urlopen(base+'/structural-planner/index.html',timeout=5) as x:verify('actual HTTP linked UI',b'Adaptacao estrutural' in x.read())
    with urlopen(base+'/canonical_workbench.html',timeout=5) as x:verify('actual canonical UI link',b'structural-planner/' in x.read())
    # Existing native PLAYER NPC grid path used as an independent connectivity check in supported 128-square range.
    root=Path(__file__).resolve().parents[1]
    js="const N=require('./web/engines/npc_navigation.js');const g=Array(40).fill('.'.repeat(40));if(!N.path(g,{x:3,y:3},{x:30,y:30}))process.exit(1);try{N.path(Array(129).fill('.'.repeat(129)),{x:3,y:3},{x:30,y:30});process.exit(2)}catch(e){}"
    check=subprocess.run(['node','-e',js],cwd=root,capture_output=True);verify('existing NPC navigation capability and 128 limit',check.returncode==0)
    # No writes outside dedicated structural-candidates; source inputs never written.
    verify('isolated output only',all(x.name in ('projetos','structural-candidates') for x in Path(data.name).iterdir()))
    report={'schema':'player.structural.proof/1','checks':proof,'holdout':outcomes,'pass':sum(x['pass'] for x in proof),'count':len(proof),'plannerApplied':sum(x['plannerApplied'] for x in outcomes),'baselineApplied':sum(x['baselineKeepOrResize'] for x in outcomes),'qa44Excluded':True,'nativeUnity':False,'note':'HTTP handler native PLAYER; new logical geometry; no runtime export.'}
    (root.parent/'proof.json').write_text(json.dumps(report,indent=2),encoding='utf8')
    print('PASS',report['pass'],'/',report['count'],'holdout planner/baseline',report['plannerApplied'],report['baselineApplied'])
finally:
    h.shutdown();h.server_close();thread.join(3);data.cleanup()
