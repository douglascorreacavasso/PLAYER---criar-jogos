import sys,os,tempfile,threading,json
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
root=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(root));tmp=tempfile.TemporaryDirectory(dir=root.parent)
os.environ['PLAYER_DATA_DIR']=str(Path(tmp.name)/'data');os.environ['PLAYER_STRUCTURAL_PLANNER']='1'
import servidor as server
server.garantir();h=server.ThreadingHTTPServer(('127.0.0.1',0),server.Tratador);t=threading.Thread(target=h.serve_forever,daemon=True);t.start();base='http://127.0.0.1:'+str(h.server_port)
checks=[];errors=[];external=[]
def ok(name,x):
    assert x,name
    checks.append(name);print('PASS',name)
try:
    with sync_playwright() as p:
        b=p.chromium.launch(executable_path=r'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe',headless=True,args=['--disable-extensions','--disable-sync','--disable-background-networking','--disable-component-update','--no-first-run','--disable-default-apps','--renderer-process-limit=2','--disable-gpu'])
        c=b.new_context(viewport={'width':1200,'height':900},accept_downloads=True)
        c.route('**/*',lambda route:route.continue_() if route.request.url.startswith(base+'/') else (external.append(route.request.url.split('/')[2] if '://' in route.request.url else 'other'),route.abort()))
        page=c.new_page();page.on('pageerror',lambda e:errors.append(str(e)))
        page.goto(base+'/canonical_workbench.html',wait_until='domcontentloaded')
        page.get_by_text('Adaptacao estrutural (candidata)',exact=True).click();page.wait_for_url('**/structural-planner/index.html')
        ok('linked from canonical workbench',page.title().startswith('PLAYER'))
        page.locator('#example').click();page.locator('#setup').click()
        ok('typed input form',page.locator('#settings').is_visible() and page.locator('#map').input_value()=='map')
        page.locator('#setcontract').click();page.locator('#analyze').click();expect(page.locator("#result")).to_contain_text("expand",timeout=10000)
        ok('automatic structural expansion recommendation','expand' in page.locator('#result').text_content())
        page.locator('#explore').click();expect(page.locator("#result")).to_contain_text("syntheticOnly",timeout=10000)
        hyp=json.loads(page.locator('#result').text_content());ok('hypothetical no save or promotion',hyp['state']=='exploratory' and not hyp['saved'] and not hyp['promotionApproved'])
        ok('diff operations visible','invalidateNavigation' in page.locator('#options').text_content())
        page.locator('#apply').click();expect(page.locator("#result")).to_contain_text("Autorize",timeout=10000)
        ok('no apply before consent','Autorize' in page.locator('#result').text_content())
        page.locator('#consent').check();page.locator('#apply').click();expect(page.locator("#result")).to_contain_text("candidateDigest",timeout=10000)
        a=json.loads(page.locator('#result').text_content());ok('canonical candidate output',a['document']['schema']=='player.project/2' and a['nativeReviewRequired'])
        with page.expect_download() as result:page.locator('#download').click()
        ok('download candidate',result.value.suggested_filename.startswith('structural-'))
        page.locator('#up').click();expect(page.locator("#result")).to_contain_text("feedback",timeout=10000)
        ok('feedback persisted',json.loads(page.locator('#result').text_content())['feedback']['scores']['expand']==1)
        page.locator('#rollback').click();expect(page.locator("#result")).to_contain_text("restoredDigest",timeout=10000)
        ok('exact rollback',json.loads(page.locator('#result').text_content())['restoredDigest']==a['sourceDigest'])
        page.set_viewport_size({'width':390,'height':844});ok('mobile layout no horizontal overflow',page.locator('html').evaluate('(el)=>el.scrollWidth<=window.innerWidth'))
        ok('no JS page errors',not errors)
        c.close();b.close()
    (root.parent/'proof-edge.json').write_text(json.dumps({'checks':checks,'errors':errors,'externalBlockedCount':len(external),'count':len(checks),'pass':len(checks),'browser':'Edge headless; no screenshots'},indent=2),encoding='utf8')
finally:
    h.shutdown();h.server_close();t.join(2);tmp.cleanup()
