"""Actual PLAYER server, real WebGL and player input on 06.14/0. No simulated state injection."""
import os,sys,tempfile,pathlib,threading,json,hashlib,statistics,time
from PIL import Image,ImageChops,ImageStat
from playwright.sync_api import sync_playwright
ROOT=pathlib.Path(__file__).resolve().parents[1]
out=pathlib.Path('evidencias/player-n10-game');out.mkdir(parents=True,exist_ok=True)
tmp=tempfile.TemporaryDirectory(prefix='player-n10-game-')
os.environ['PLAYER_DATA_DIR']=tmp.name;sys.path.insert(0,str(ROOT))
import servidor
server=servidor.ThreadingHTTPServer(('127.0.0.1',0),servidor.Tratador)
threading.Thread(target=server.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{server.server_port}/retorno.html#06.14/0'
errors=[]
def stats(page):
    return json.loads(page.locator('#view').get_attribute('data-visual'))
def wait(page,expr,arg=None,timeout=60000):
    page.wait_for_function("(arg)=>{const e=document.querySelector('#view');if(!e.dataset.visual)return false;const v=JSON.parse(e.dataset.visual);return ("+expr+")}",arg=arg,timeout=timeout)
    return stats(page)
def select(page,mode,state=None):
    page.select_option('#visual-quality',mode)
    return wait(page,"v.mode===arg[0]&&(!arg[1]||v.n10Status===arg[1])",[mode,state])
def screenshot(page,name):
    page.locator('#stage').screenshot(path=str(out/(name+'.png')),timeout=90000)
def delta(a,b):
    a=Image.open(out/(a+'.png')).convert('RGB');b=Image.open(out/(b+'.png')).convert('RGB');assert a.size==b.size,(a.size,b.size)
    return sum(ImageStat.Stat(ImageChops.difference(a,b)).mean)/3
def open_page(browser,mobile=False):
    kw={'viewport':{'width':390,'height':844},'device_scale_factor':2,'is_mobile':True,'has_touch':True} if mobile else {'viewport':{'width':1440,'height':1000},'device_scale_factor':1}
    page=browser.new_page(**kw);page.set_default_timeout(90000)
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('console',lambda e:errors.append(e.text[:1000]) if e.type=='error' and ('THREE.WebGL' in e.text or 'Shader Error' in e.text) else None)
    return page
def init(page):
    page.goto(url,wait_until='domcontentloaded')
    wait(page,"v.mode==='balanced'")
def move(page,key,expression):
    page.keyboard.down(key)
    try:return wait(page,expression,timeout=90000)
    finally:page.keyboard.up(key)
def idle_benchmark(page):
    page.click('#start');previous=stats(page)['paintNumber'];samples=[]
    for _ in range(12):
        v=wait(page,"v.playing&&v.paintNumber>arg",previous);previous=v['paintNumber'];samples.append(v)
    page.keyboard.press('p');wait(page,'!v.playing');page.click('#reset');wait(page,'!v.playing&&Math.abs(v.camera[2]-16)<.001')
    return {'samples':len(samples),'medianCpuSubmitMs':statistics.median(x['cpuSubmitMs'] for x in samples),'medianFrameIntervalMs':statistics.median(x['frameIntervalMs'] for x in samples),'worldDrawCalls':samples[-1]['worldDrawCalls'],'worldTriangles':samples[-1]['worldTriangles'],'allocatedTextures':samples[-1]['allocatedTextures'],'scope':'Chromium SwiftShader CPU submission and RAF interval; not physical GPU/FPS'}
try:
 with sync_playwright() as pw:
    browser=pw.chromium.launch(headless=True,args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox'])
    page=open_page(browser);init(page)
    original=select(page,'cinema');screenshot(page,'galpao-cinema')
    beforePerf=idle_benchmark(page);print('PERF_CINEMA',json.dumps(beforePerf),flush=True)
    original=select(page,'cinema')
    baseHud=page.locator('#hud').inner_text()
    n10select=select(page,'n10','active')
    assert n10select['n10AssetCount']==7 and n10select['n10TextureSize']==2048 and n10select['n10Bindings']>0 and n10select['n10Instances']>50 and n10select['n10Compiled']>=2 and n10select['n10Glass'],n10select
    assert n10select['camera']==original['camera'] and n10select['yaw']==original['yaw'] and n10select['pixelRatio']==original['pixelRatio']==1,(n10select,original)
    assert page.locator('#hud').inner_text()==baseHud
    screenshot(page,'galpao-n10')
    change=delta('galpao-cinema','galpao-n10');assert change>3,change
    afterPerf=idle_benchmark(page);print('PERF_N10',json.dumps(afterPerf),flush=True)
    # Mode restoration and actual camera movement. No map modifies the collision model.
    select(page,'cinema');screenshot(page,'galpao-cinema-restaurado')
    restore=delta('galpao-cinema','galpao-cinema-restaurado');assert restore<.2,restore
    select(page,'n10','active');page.click('#start')
    move(page,'w','v.camera[2]<=12.85')
    turned=move(page,'ArrowLeft','v.yaw<=-1.25')
    screenshot(page,'galpao-n10-em-jogo')
    page.keyboard.press('p');closeN10=wait(page,'!v.playing');screenshot(page,'galpao-detalhe-n10')
    closeOld=select(page,'cinema');screenshot(page,'galpao-detalhe-cinema')
    assert closeOld['camera']==closeN10['camera'] and closeOld['yaw']==closeN10['yaw'] and closeN10['pixelRatio']==closeOld['pixelRatio'],(closeN10,closeOld)
    closeChange=delta('galpao-detalhe-cinema','galpao-detalhe-n10');assert closeChange>2,closeChange
    # Actual route via native UI keyboard: collect both boxes and return, no aiming/firing and no state injection.
    select(page,'n10','active');page.click('#reset')
    wait(page,'!v.playing&&Math.abs(v.camera[2]-16)<.001&&Math.abs(v.yaw)<.001')
    page.click('#start');wait(page,'v.playing')
    move(page,'w','v.camera[2]<=8.5');page.keyboard.press('e')
    page.wait_for_function("document.querySelector('#hud').textContent.includes('1/2')",timeout=15000);screenshot(page,'galpao-coleta-n10')
    move(page,'w','v.camera[2]<=-15.5');move(page,'a','v.camera[0]<=-7.1');page.keyboard.press('e')
    page.wait_for_function("document.querySelector('#hud').textContent.includes('2/2')",timeout=15000)
    move(page,'d','v.camera[0]>=-.25');move(page,'s','v.camera[2]>=15')
    returned=stats(page);print('RETURNED',json.dumps({'camera':returned['camera'],'hud':page.locator('#hud').inner_text(),'target':page.locator('#target').inner_text(),'playing':returned['playing']}),flush=True)
    from math import hypot
    assert hypot(returned['camera'][0],returned['camera'][2]-16)<2.1,(returned['camera'],page.locator('#hud').inner_text())
    screenshot(page,'galpao-retorno-n10')
    # On software WebGL each frame can take longer than a second; 2s simulation hold requires ~14 frames at the native dt cap. The actual extraction criterion is unchanged.
    try:page.wait_for_function("document.querySelector('#end').textContent.includes('Extração concluída')&&!document.querySelector('#end').hidden",timeout=120000)
    except Exception:
        print('EXTRACTION_DIAGNOSTIC',json.dumps({'stats':stats(page),'hud':page.locator('#hud').inner_text(),'target':page.locator('#target').inner_text(),'end':page.locator('#end').inner_text()}),flush=True);screenshot(page,'galpao-extracao-bloqueada');raise
    screenshot(page,'galpao-extracao-n10')
    routeHud=page.locator('#hud').inner_text();routeCredits=page.evaluate("Number(localStorage.getItem('r7.resgate.06.14-0'))")
    assert routeCredits==200,(routeCredits,routeHud)
    assert page.locator('#end').inner_text().endswith('+200')
    route={'state':'extração','credits':routeCredits,'hud':routeHud,'inputs':'W/E/W/A/E/D/S, no combat','finalCamera':stats(page)['camera'],'nativeUI':True}
    page.close()
    # Rejected pack: same Cinema fallback, not a fabricated N10.
    bad=open_page(browser);bad.route('**/n10/assets/metal_nor.jpg',lambda r:r.fulfill(status=404,body=''));init(bad)
    select(bad,'cinema');screenshot(bad,'fallback-cinema')
    failed=select(bad,'n10','fallback');screenshot(bad,'fallback-n10')
    fallbackDiff=delta('fallback-cinema','fallback-n10');assert failed['n10AssetCount']==0 and failed['n10Bindings']==0 and fallbackDiff<.2,(failed,fallbackDiff)
    bad.close()
    # Mobile layout and real movement control; no claim of physical device performance.
    mobile=open_page(browser,True);init(mobile)
    mobileN=select(mobile,'n10','active');assert mobileN['n10Compiled']>=2 and mobile.locator('#move').is_visible()
    assert mobile.evaluate('document.documentElement.scrollWidth<=innerWidth')
    screenshot(mobile,'galpao-n10-mobile')
    mobile.locator('#start').tap();wait(mobile,'v.playing')
    rect=mobile.locator('[data-key="KeyW"]').bounding_box();mobile.mouse.move(rect['x']+rect['width']/2,rect['y']+rect['height']/2);mobile.mouse.down()
    try:mobileMoved=wait(mobile,'v.camera[2]<15.5',timeout=45000)
    finally:mobile.mouse.up()
    mobile.keyboard.press('p');wait(mobile,'!v.playing')
    mobile.goto(f'http://127.0.0.1:{server.server_port}/retorno.html#06.03/0')
    wait(mobile,"v.mode==='balanced' || v.mode==='n10'")
    unsupported=select(mobile,'n10','unsupported');assert unsupported['n10AssetCount']==0
    assert not errors,errors
    report={'scope':'PLAYER native WebGL gameplay, N10 candidate only 06.14; SwiftShader software browser, no real GPU or GI claim','sameStartCamera':n10select['camera'],'sameStartDpr':n10select['pixelRatio'],'n10':n10select,'closeCamera':closeN10['camera'],'closeYaw':closeN10['yaw'],'closeupDifference':closeChange,'firstViewMeanDifference':change,'restorationDifference':restore,'fallbackDifference':fallbackDiff,'missingAssetRefused':True,'unsupportedThemeFallback':True,'route':route,'performanceCinema':beforePerf,'performanceN10':afterPerf,'mobile':mobileN,'mobileMoved':mobileMoved['camera'],'images':{f.name:hashlib.sha256(f.read_bytes()).hexdigest() for f in out.glob('*.png')}}
    (out/'report.json').write_text(json.dumps(report,indent=2));print(json.dumps(report),flush=True);browser.close()
finally:server.shutdown();server.server_close();tmp.cleanup()
