from pathlib import Path
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from threading import Thread
from functools import partial
from playwright.sync_api import sync_playwright
import json,subprocess,tempfile,hashlib
ROOT=Path(__file__).resolve().parents[1];out=ROOT/'evidence/web032-heldout-controls';out.mkdir(parents=True,exist_ok=True)
pins={'baseline':'de298fa4631275ee791a99cd081e1395c192fe10','selected':'7e789e613ca50bc7226e5529247a0c3f0f905652'}
# Frozen paths: G from (2,2): N to (2,1), SW to (1,2), W blocked.
# H fresh (2,2): E to (3,2), NE to (4,1), N blocked.
# Forced rest equivalent baseline ordinary rest only in safe context; preserve input provenance.
cases={'g':[('g.rest','rest',1),('g.north','ArrowUp',1),('g.sw','b',1),('g.wall','ArrowLeft',1),('g.invalid','Tab',1)],'h':[('h.rest3','rest',3),('h.east','ArrowRight',1),('h.ne','u',1),('h.wall','ArrowUp',1),('h.invalid','Tab',1)]}
paths=['atlas_expedicoes_r20.html','atlas_expedicoes_r20_ui.js','engines/atlas_expedicoes_r20.js']
class H(SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
def serve(root):
 s=ThreadingHTTPServer(('127.0.0.1',0),partial(H,directory=str(root)));Thread(target=s.serve_forever,daemon=True).start();return s
def snap(p):
 s=p.evaluate('PlayerR20QA.state()');return {'turn':s['turn'],'x':s['p']['x'],'y':s['p']['y'],'hp':s['p']['hp'],'bag':s['bag'],'depth':s['depth']}
result={'schema':'player.mechanics.heldout.native/1','reference':'WEB032','plan_revision':'c12165e026da5f8080f046e7649e7dd4a732d7e9','selection_revision':'f7be84ec','runs':{},'reserved_threat_pair_status':'missing source; excluded; no synthetic substitution','method':'pinned native Chromium game, two fresh routes, no state injection, baseline safe wait vs candidate force wait equivalent output'}
with tempfile.TemporaryDirectory() as d:
 with sync_playwright() as pw:
  b=pw.chromium.launch();p=b.new_page();err=[];p.on('pageerror',lambda e:err.append(str(e)))
  for name,rev in pins.items():
   path=Path(d)/name;manifest={}
   for f in paths:
    target=path/f;target.parent.mkdir(parents=True,exist_ok=True);raw=subprocess.check_output(['git','show',rev+':PROGRAMA_V1/web/'+f],cwd=ROOT.parent);target.write_bytes(raw);manifest[f]=hashlib.sha256(raw).hexdigest()
   s=serve(path);rows=[]
   try:
    for context,steps in cases.items():
     p.goto(f'http://127.0.0.1:{s.server_port}/atlas_expedicoes_r20.html#cavern')
     for ident,action,n in steps:
      before=snap(p);actual=('m' if name=='selected' else '.') if action=='rest' else action
      for i in range(n):p.keyboard.press(actual)
      after=snap(p);dx=after['x']-before['x'];dy=after['y']-before['y'];dt=after['turn']-before['turn'];value=max(abs(dx),abs(dy)) if ident.split('.')[-1] in ('north','sw','east','ne') else dt
      rows.append({'id':ident,'value':value,'raw':{'dx':dx,'dy':dy,'dt':dt,'before':before,'after':after,'input':actual,'repeats':n},'context':context})
   finally:s.shutdown();s.server_close()
   result['runs'][name]={'revision':rev,'files':manifest,'rows':rows}
  assert not err,err;b.close()
(out/'reserved-controls.json').write_text(json.dumps(result,indent=2));print(json.dumps(result,indent=2))
