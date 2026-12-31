"""Actual PLAYER runtime, matched C18 vs C19. Purely cosmetic proof; no physical GPU claims."""
import os,sys,tempfile,pathlib,threading,json,hashlib,statistics,argparse
from PIL import Image,ImageChops,ImageStat,ImageDraw
from playwright.sync_api import sync_playwright
route_only='--route' in sys.argv
ROOT=pathlib.Path(__file__).resolve().parents[1]
out=pathlib.Path('evidencias/player-n10-c19-perf-route' if route_only else 'evidencias/player-n10-c19-perf')
out.mkdir(parents=True,exist_ok=True)
tmp=tempfile.TemporaryDirectory(prefix='player-n10-c19-perf-');os.environ['PLAYER_DATA_DIR']=tmp.name;sys.path.insert(0,str(ROOT))
import servidor
server=servidor.ThreadingHTTPServer(('127.0.0.1',0),servidor.Tratador);threading.Thread(target=server.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{server.server_port}/retorno.html#06.14/0'
errors=[]
def stat(p):return json.loads(p.locator('#view').get_attribute('data-visual'))
def wait(p,expr,arg=None,timeout=120000):
    p.wait_for_function("(arg)=>{const e=document.querySelector('#view');if(!e.dataset.visual)return false;const v=JSON.parse(e.dataset.visual);return ("+expr+")}",arg=arg,timeout=timeout)
    return stat(p)
def mode(p,m):
    p.select_option('#visual-quality',m)
    return wait(p,"v.mode===arg&&v.n10Status==='active'&&v.detailState==='active'&&v.scanState==='active'",m)
def open_page(b,mobile=False):
    kw={'viewport':{'width':390,'height':844},'device_scale_factor':2,'is_mobile':True,'has_touch':True} if mobile else {'viewport':{'width':1440,'height':1000},'device_scale_factor':1}
    p=b.new_page(**kw);p.set_default_timeout(120000)
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.on('console',lambda e:errors.append(e.text[:1000]) if e.type=='error' and ('THREE.WebGL' in e.text or 'Shader Error' in e.text or 'VALIDATE_STATUS' in e.text) else None)
    p.goto(url,wait_until='domcontentloaded');wait(p,"v.mode==='balanced'")
    return p
def shot(p,name):p.locator('#stage').screenshot(path=str(out/(name+'.png')),timeout=120000)
def compare(a,b,crop=None,prefix=None):
    a=Image.open(out/(a+'.png')).convert('RGB');b=Image.open(out/(b+'.png')).convert('RGB');assert a.size==b.size
    if crop:
        w,h=a.size;box=tuple(int(v*(w if i%2==0 else h)) for i,v in enumerate(crop));a=a.crop(box);b=b.crop(box)
        a.save(out/(prefix+'-c18.png'));b.save(out/(prefix+'-c19.png'))
    return sum(ImageStat.Stat(ImageChops.difference(a,b)).mean)/3
def move(p,key,expr):
    p.keyboard.down(key)
    try:return wait(p,expr)
    finally:p.keyboard.up(key)
def benchmark(p):
    # 10 warm-up and 24 measured real paint intervals, same stationary scene.
    p.click('#start');last=stat(p)['paintNumber'];vals=[]
    for i in range(34):
        v=wait(p,'v.playing&&v.paintNumber>arg',last);last=v['paintNumber']
        if i>=10:vals.append(v)
    p.keyboard.press('p');wait(p,'!v.playing');p.click('#reset');wait(p,'!v.playing&&Math.abs(v.camera[2]-16)<.001&&Math.abs(v.yaw)<.001')
    return {'samples':len(vals),'warmup':10,'cpuSubmitMedianMs':statistics.median(x['cpuSubmitMs'] for x in vals),'rafMedianMs':statistics.median(x['frameIntervalMs'] for x in vals),'worldDrawCalls':vals[-1]['worldDrawCalls'],'worldTriangles':vals[-1]['worldTriangles'],'scope':'SwiftShader software CPU/RAF, not physical GPU FPS'}
try:
 with sync_playwright() as pw:
    b=pw.chromium.launch(headless=True,args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox'])
    p=open_page(b)
    if route_only:
        after=mode(p,'n10-photographic-fast');assert after['scanActive'] and after['scanFast'] and after['scanCompiled']>=6
        p.click('#start');wait(p,'v.playing')
        move(p,'w','v.camera[2]<=8.5');p.keyboard.press('e')
        p.wait_for_function("document.querySelector('#hud').textContent.includes('1/2')",timeout=20000)
        move(p,'w','v.camera[2]<=-15.5');move(p,'a','v.camera[0]<=-7.1');p.keyboard.press('e')
        p.wait_for_function("document.querySelector('#hud').textContent.includes('2/2')",timeout=20000)
        move(p,'d','v.camera[0]>=-.25');move(p,'s','v.camera[2]>=15')
        returned=stat(p);from math import hypot
        assert hypot(returned['camera'][0],returned['camera'][2]-16)<2.1,returned
        shot(p,'retorno-c19')
        p.wait_for_function("document.querySelector('#end').textContent.includes('Extração concluída')&&!document.querySelector('#end').hidden",timeout=150000)
        shot(p,'extracao-c19')
        hud=p.locator('#hud').inner_text();credits=p.evaluate("Number(localStorage.getItem('r7.resgate.06.14-0'))")
        assert credits==200 and p.locator('#end').inner_text().endswith('+200'),(credits,hud)
        report={'route':'W/E/W/A/E/D/S, actual inputs; no combat','credits':credits,'hud':hud,'camera':stat(p)['camera'],'markedActive':stat(p)['markedActive']}
    else:
        full=mode(p,'n10-photographic');shot(p,'c19-full');assert full['scanActive'] and not full['scanFast']
        perfFull=benchmark(p);p.close()
        q=open_page(b);fast=mode(q,'n10-photographic-fast');shot(q,'c19-performance')
        assert fast['scanActive'] and fast['scanFast'] and fast['scanCompiled']==full['scanCompiled'] and fast['scanPropCompiled']==2
        assert fast['camera']==full['camera'] and fast['yaw']==full['yaw'] and fast['markedRoleCounts']==full['markedRoleCounts']
        assert fast['scanWidths']['paintColor']==4096 and fast['scanWidths']['paintNormal']==2048 and fast['scanWidths']['paintARM']==2048
        assert fast['scanAssetCount']==full['scanAssetCount']==7 and fast['scanGpuEstimateBytes']<full['scanGpuEstimateBytes']
        assert fast['worldTriangles']==full['worldTriangles'] and fast['worldDrawCalls']==full['worldDrawCalls']
        assert fast['allocatedTextures']<=full['allocatedTextures']
        diff=compare('c19-full','c19-performance');assert diff<3,diff
        perfFast=benchmark(q)
        # Preserve reference in the same page, sharing all matching exact maps.
        restored=mode(q,'n10-photographic');shot(q,'c19-restored');restore=compare('c19-full','c19-restored')
        assert restore<.25,restore
        again=mode(q,'n10-photographic-fast');shot(q,'c19-performance-restored');assert compare('c19-performance','c19-performance-restored')<.25
        a=Image.open(out/'c19-full.png').convert('RGB');c=Image.open(out/'c19-performance.png').convert('RGB')
        w,h=a.size;canvas=Image.new('RGB',(2*w+16,h+40),'#111827');d=ImageDraw.Draw(canvas);d.text((8,10),'C19 pleno',fill='white');d.text((w+24,10),'C19 desempenho',fill='white');canvas.paste(a,(0,40));canvas.paste(c,(w+16,40));canvas.save(out/'c19-perf-AB.png')
        q.close()
        report={'scope':'native C19 full vs performance; fresh contexts; software RAF only; no aesthetic approval','full':full,'fast':fast,'performanceFull':perfFull,'performanceFast':perfFast,'meanPixelDifference':diff,'restorationDifference':restore,'softwareMedianImproved':perfFast['rafMedianMs']<perfFull['rafMedianMs'],'cacheAfterRestorationTextures':again['allocatedTextures']}
    assert not errors,errors
    report['images']={x.name:hashlib.sha256(x.read_bytes()).hexdigest() for x in out.glob('*.png')}
    (out/'report.json').write_text(json.dumps(report,indent=2));print(json.dumps(report),flush=True);b.close()
finally:server.shutdown();server.server_close();tmp.cleanup()
