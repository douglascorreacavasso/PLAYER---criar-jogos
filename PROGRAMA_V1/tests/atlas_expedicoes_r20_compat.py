import json,hashlib,subprocess,tempfile
from pathlib import Path
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from threading import Thread
from functools import partial
from playwright.sync_api import sync_playwright,expect
ROOT=Path(__file__).resolve().parents[1];out=ROOT/'evidence/atlas-expedicoes-compat-r20';out.mkdir(parents=True,exist_ok=True)
old='de298fa4631275ee791a99cd081e1395c192fe10'
paths=['atlas_expedicoes_r20.html','atlas_expedicoes_r20_ui.js','engines/atlas_expedicoes_r20.js']
plan=json.loads((ROOT/'tests/atlas_expedicoes_r20_near.json').read_text())
class H(SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
def serve(root):
 s=ThreadingHTTPServer(('127.0.0.1',0),partial(H,directory=str(root)));Thread(target=s.serve_forever,daemon=True).start();return s
def read(p):return p.evaluate('PlayerR20QA.state()')
def snap(s):return {k:s[k] for k in ['turn','depth','status']}|{'x':s['p']['x'],'y':s['p']['y'],'hp':s['p']['hp'],'hunger':s['p']['hunger']}
def action(p,a):
 km={'north':'ArrowUp','south':'ArrowDown','west':'ArrowLeft','east':'ArrowRight','nw':'y','ne':'u','sw':'b','se':'n'}
 if a['kind']=='move':p.keyboard.press(km[a['dir']])
 else:p.locator('#'+a['kind']).click()
def run(p,url,candidate):
 p.goto(url+'/atlas_expedicoes_r20.html#cavern');records=[]
 b=read(p);p.keyboard.press('i');opened=p.locator('#inventoryDialog[open]').count()==1
 if opened:p.keyboard.press('Escape')
 a=read(p);records.append({'id':'inventory_toggle','opened':opened,'delta_turn':a['turn']-b['turn'],'delta_x':a['p']['x']-b['p']['x'],'delta_y':a['p']['y']-b['p']['y']})
 for name,k in [('rest1','.'),('rest2','.'),('east','ArrowRight'),('west','ArrowLeft')]:
  b=read(p);p.keyboard.press(k);a=read(p);records.append({'id':name,'delta_turn':a['turn']-b['turn'],'delta_x':a['p']['x']-b['p']['x'],'delta_y':a['p']['y']-b['p']['y'],'delta_hp':a['p']['hp']-b['p']['hp']})
 p.locator('#new').click()
 for x in plan:action(p,x)
 b=read(p);p.keyboard.press('.');prompt=p.locator('#restDialog[open]').count()==1;a=read(p)
 records.append({'id':'adjacent_wait','prompt':prompt,'delta_turn':a['turn']-b['turn'],'state_before':snap(b),'state_after':snap(a)})
 if candidate:
  assert prompt and a==b;p.locator('#cancelRest').click();assert read(p)==b
  p.keyboard.press('.');p.locator('#confirmRest').click();assert read(p)['turn']==b['turn']+1
  p.keyboard.press('m');assert read(p)['turn']==b['turn']+2
 return records
with tempfile.TemporaryDirectory() as d:
 t=Path(d)
 for x in paths:
  p=t/x;p.parent.mkdir(parents=True,exist_ok=True);p.write_bytes(subprocess.check_output(['git','show',old+':PROGRAMA_V1/web/'+x],cwd=ROOT.parent))
 s0=serve(t);s1=serve(ROOT/'web')
 try:
  with sync_playwright() as pw:
   b=pw.chromium.launch();p=b.new_page();errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
   baseline=run(p,f'http://127.0.0.1:{s0.server_port}',False);candidate=run(p,f'http://127.0.0.1:{s1.server_port}',True)
   assert baseline[0]['opened']==False and candidate[0]['opened']==True and candidate[0]['delta_turn']==0
   assert baseline[-1]['prompt']==False and baseline[-1]['delta_turn']==1
   assert [x['delta_turn'] for x in baseline[1:5]]==[1,1,1,1] and [x['delta_turn'] for x in candidate[1:5]]==[1,1,1,1]
   assert [x['delta_x'] for x in candidate[1:5]]==[0,0,1,-1];assert not errors,errors;b.close()
 finally:
  for s in [s0,s1]:s.shutdown();s.server_close()
result={'schema':'player.mechanics.observation/1','reference':'WEB032','baseline_commit':old,'candidate_commit':subprocess.check_output(['git','rev-parse','HEAD'],cwd=ROOT.parent,text=True).strip(),'method':'Chromium keyboard/click, real native UI state, seed1, no original reexecution','baseline':baseline,'candidate':candidate,'claim':'paired candidate observations, original benchmark independent; no heldout/gain claim'}
(out/'native-comparison.json').write_text(json.dumps(result,indent=2));print(json.dumps(result))
