import json,os,sys,time,subprocess,hashlib,uuid
from pathlib import Path
import psutil
from playwright.sync_api import sync_playwright,expect
r=Path(__file__).resolve().parents[2];sys.path.insert(0,str(r/'PROGRAMA_V1'));from player_version import TAG
exe=r/'dist/PLAYER/PLAYER.exe';qa=r/('EXE-UI-QA-'+uuid.uuid4().hex[:8]);qa.mkdir()
profile=qa/'data';profile.mkdir();ready=profile/'ready.json';stop=profile/'stop.flag';edge=r'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe'
checks=[];errors=[];external=[];proc=None
assert psutil.virtual_memory().available/2**30>=10 and not any((x.info.get('name') or '').lower() in ['dungeontycoon.exe','opera.exe'] for x in psutil.process_iter(['name']))
cpu=psutil.Process().cpu_affinity();psutil.Process().cpu_affinity(cpu[:1])
def check(n,x):
 assert x,n
 checks.append(n);print('PASS',n,flush=True)
def start(flag='1'):
 global proc,base
 env={**os.environ,'PLAYER_DATA_DIR':str(profile),'PLAYER_RECIPE_GRAPH':flag,'PLAYER_RECIPE_TEST_SERVER':'1'}
 proc=subprocess.Popen([str(exe),'--serve-test',str(ready)],env=env,creationflags=getattr(subprocess,'CREATE_NO_WINDOW',0));psutil.Process(proc.pid).cpu_affinity(cpu[:1])
 for _ in range(100):
  if ready.exists():break
  if proc.poll()!=None:raise RuntimeError('QA server exited')
  time.sleep(.1)
 j=json.loads(ready.read_text());assert j['frozen'] and j['version']==TAG and j['pid']==proc.pid and j['url'].startswith('http://127.0.0.1:');base=j['url']
def close_server():
 global proc
 if proc:
  stop.write_text('QA complete');proc.wait(timeout=15);proc=None
def reopen():
 ready.rename(profile/'ready-first.json');stop.rename(profile/'stop-first.flag');start()
def page_setup(browser):
 p=browser.new_page(viewport={'width':1280,'height':840});p.on('pageerror',lambda x:errors.append(str(x)))
 p.route('**/*',lambda route:route.continue_() if route.request.url.startswith(base+'/') else (external.append(route.request.url.split('/')[2] if '://' in route.request.url else 'other'),route.abort()))
 p.goto(base+'/index.html',wait_until='domcontentloaded')
 check('existing PLAYER index has Grafo link',p.locator('a[href="development_graph.html"]').count()==1)
 p.goto(base+'/development_graph.html',wait_until='domcontentloaded')
 p.locator('#recipe-lab > summary').click();return p
def read_result(p):
 p.wait_for_function('()=>{let el=document.getElementById("recipeOutput");try{return !!JSON.parse(el.textContent).ok}catch(e){return false}}',timeout=15000)
 return json.loads(p.locator('#recipeOutput').text_content())
start()
try:
 with sync_playwright() as play:
  browser=play.chromium.launch(executable_path=edge,headless=True,args=['--disable-gpu','--disable-extensions','--disable-background-networking','--disable-sync','--disable-component-update','--no-first-run','--renderer-process-limit=1'])
  try:
   page=page_setup(browser)
   check('learn opt-in unchecked by default',not page.locator('#recipeLearn').is_checked())
   page.locator('#recipeRun').click();j=read_result(page);check('actual UI run headless Hay PASS, no memory promotion',j['report']['outcome']=='PASSED_MICROTEST' and j['cacheCount']==0 and not j['report']['nativeValidated'])
   page.locator('#recipeLearn').check();page.locator('#recipeBatch').click();j=read_result(page);check('actual UI 11 batch pass, internal Train uses shared routes',len(j['reports'])==11 and all(x['outcome']=='PASSED_MICROTEST' for x in j['reports']) and j['cacheCount']==11 and 'reused=2' in ' '.join(j['reports'][1]['checks']))
   page.locator('#recipeStatus').click();j=read_result(page);check('UI status exposes 11 contracts, 8 recipe edges, 3 internal grid segments',j['cacheCount']==11 and len(j['edges'])==8 and len(j['recipes'])==11 and len(j['gridSegments'])==3)
   check('visible compact cards and internal route labels',page.locator('#recipe-summary .card').count()==3 and page.locator('#recipe-routes span').count()==3 and not page.locator('#recipeOutput').is_visible())
   page.screenshot(path=str(qa/'grafo-desktop.png'),full_page=False)
   check('desktop no horizontal overflow',page.locator('html').evaluate('(el)=>el.scrollWidth<=window.innerWidth'))
   page.close();close_server();reopen()
   page=page_setup(browser);page.locator('#recipeStatus').click();j=read_result(page);check('packaged restart persists real status',j['cacheCount']==11 and len(j['gridSegments'])==3)
   page.set_viewport_size({'width':1024,'height':768});check('1024 layout no horizontal overflow',page.locator('html').evaluate('(el)=>el.scrollWidth<=window.innerWidth'));page.screenshot(path=str(qa/'grafo-1024.png'),full_page=False)
   page.close();close_server()
   ready.rename(profile/'ready-second.json');stop.rename(profile/'stop-second.flag');start('0')
   page=page_setup(browser);page.locator('#recipeStatus').click();expect(page.locator('#recipe-message')).to_contain_text('Erro:',timeout=10000);check('disabled feature shows understandable error', 'desativado' in page.locator('#recipeOutput').text_content());page.close()
   check('no page errors',not errors)
  finally:browser.close()
finally:close_server()
proof={'checks':checks,'externalBlockedCount':len(external),'errors':errors,'path':str(qa),'exe_sha':hashlib.sha256(exe.read_bytes()).hexdigest(),'scope':'packaged EXE explicit QA server, actual existing Grafo panel in isolated controlled Edge software; no default browser, game or installation','screenshots':['grafo-desktop.png','grafo-1024.png']}
(qa/'ui-proof.json').write_text(json.dumps(proof,indent=2));print(json.dumps(proof,indent=2))

