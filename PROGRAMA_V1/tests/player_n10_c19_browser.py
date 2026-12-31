"""Actual PLAYER runtime, matched C18 vs C19. Purely cosmetic proof; no physical GPU claims."""
import os,sys,tempfile,pathlib,threading,json,hashlib,statistics,argparse
from PIL import Image,ImageChops,ImageStat,ImageDraw
from playwright.sync_api import sync_playwright
route_only='--route' in sys.argv
ROOT=pathlib.Path(__file__).resolve().parents[1]
out=pathlib.Path('evidencias/player-n10-c19-route' if route_only else 'evidencias/player-n10-c19')
out.mkdir(parents=True,exist_ok=True)
tmp=tempfile.TemporaryDirectory(prefix='player-n10-c19-');os.environ['PLAYER_DATA_DIR']=tmp.name;sys.path.insert(0,str(ROOT))
import servidor
server=servidor.ThreadingHTTPServer(('127.0.0.1',0),servidor.Tratador);threading.Thread(target=server.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{server.server_port}/retorno.html#06.14/0'
errors=[]
def stat(p):return json.loads(p.locator('#view').get_attribute('data-visual'))
def wait(p,expr,arg=None,timeout=120000):
    p.wait_for_function("(arg)=>{const e=document.querySelector('#view');if(!e.dataset.visual)return false;const v=JSON.parse(e.dataset.visual);return ("+expr+")}",arg=arg,timeout=timeout)
    return stat(p)
def mode(p,m,detail='active',scan_status='active'):
    p.select_option('#visual-quality',m)
    return wait(p,"v.mode===arg[0]&&v.n10Status==='active'&&v.detailState===arg[1]&&(arg[0]!=='n10-photographic'||v.scanState===arg[2])",[m,detail,scan_status])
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
    p.click('#start');last=stat(p)['paintNumber'];vals=[]
    for _ in range(8):
        v=wait(p,'v.playing&&v.paintNumber>arg',last);last=v['paintNumber'];vals.append(v)
    p.keyboard.press('p');wait(p,'!v.playing');p.click('#reset');wait(p,'!v.playing&&Math.abs(v.camera[2]-16)<.001&&Math.abs(v.yaw)<.001')
    return {'samples':len(vals),'cpuSubmitMedianMs':statistics.median(x['cpuSubmitMs'] for x in vals),'rafMedianMs':statistics.median(x['frameIntervalMs'] for x in vals),'worldDrawCalls':vals[-1]['worldDrawCalls'],'worldTriangles':vals[-1]['worldTriangles'],'scope':'SwiftShader software CPU/RAF, not physical GPU FPS'}
try:
 with sync_playwright() as pw:
    b=pw.chromium.launch(headless=True,args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox'])
    p=open_page(b)
    if route_only:
        after=mode(p,'n10-photographic');assert after['scanActive'] and after['scanCompiled']>=6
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
        before=mode(p,'n10-weathered');assert before['markedActive'] and before['weatheredActive'] and not before['scanActive'];shot(p,'galpao-c18')
        after=mode(p,'n10-photographic');shot(p,'galpao-c19')
        assert after['scanActive'] and after['scanCompiled']>=9 and not after['weatheredActive'] and after['weatheredBackingCount']==after['markedRoleCounts']['orange-band'] and after['detailResolution']==4096 and after['detailAssetCount']==8 and after['scanAssetCount']==7 and after['scanPropCompiled']==2,after
        assert all(after['markedRoleCounts'].get(k,0)>0 for k in ('orange-band','orange-ladder','orange-ring','orange-crate','roof-beam','roof-brace','roof-sheet','ladder-rail','fastener')),after
        assert after['markedWasherCount']==after['markedRoleCounts']['fastener'],after
        assert after['worldTriangles'] < 110000 and after['allocatedTextures']<=43,after
        assert after['camera']==before['camera'] and after['yaw']==before['yaw'] and after['pixelRatio']==before['pixelRatio']==1
        regions={'teto':(.27,.035,.68,.31),'faixas':(.025,.24,.40,.40),'escada':(.655,.11,.88,.66),'distancia':(.405,.30,.65,.58),'fixadores':(.10,.70,.25,.96),'adereco':(.57,.55,.995,.995)}
        differences={k:compare('galpao-c18','galpao-c19',box,k) for k,box in regions.items()}
        print('PROOF_INITIAL',json.dumps({'before':before,'after':after,'regionsMeanDifference':differences}),flush=True)
        assert differences['faixas']>.6 and differences['teto']>.4 and differences['escada']>.5 and differences['adereco']>1 and differences['distancia']>.2,differences
        restored=mode(p,'n10-weathered');shot(p,'galpao-c18-restaurado')
        restoration=compare('galpao-c18','galpao-c18-restaurado');assert restoration<.25,restoration
        # Same software environment, native render while stationary.
        perf17a=benchmark(p);mode(p,'n10-photographic');perf18=benchmark(p)
        # At a closer real camera position, pause and compare both modes without moving the world.
        p.click('#start');wait(p,'v.playing');move(p,'w','v.camera[2]<=9.5');p.keyboard.press('p');wait(p,'!v.playing')
        near19=stat(p);shot(p,'perto-c19');near18=mode(p,'n10-weathered');shot(p,'perto-c18')
        assert near18['camera']==near19['camera'] and near18['yaw']==near19['yaw'],(near18,near19)
        nearDiff=compare('perto-c18','perto-c19')
        assert nearDiff>.15,nearDiff
        def pair(prefix):
            a=Image.open(out/(prefix+'-c18.png')).convert('RGB');b=Image.open(out/(prefix+'-c19.png')).convert('RGB')
            w,h=a.size;canvas=Image.new('RGB',(2*w+16,h+40),'#111827');d=ImageDraw.Draw(canvas);d.text((8,10),'C18 - antes',fill='white');d.text((w+24,10),'C19 - materiais independentes',fill='white');canvas.paste(a,(0,40));canvas.paste(b,(w+16,40));canvas.save(out/(prefix+'-AB.png'))
        for name in ['galpao','teto','faixas','escada','distancia','fixadores','adereco','perto']:pair(name)
        p.close()
        m=open_page(b,True);mobile=mode(m,'n10-photographic');shot(m,'mobile-c19');assert mobile['detailResolution']==2048 and mobile['scanActive'] and mobile['scanAssetCount']==7 and mobile['detailAssetCount']==6,mobile
        assert m.locator('#move').is_visible() and m.evaluate('document.documentElement.scrollWidth<=innerWidth');m.close()
        f=open_page(b);f.route('**/n10/c19/assets/paint_nor_gl_4k.jpg',lambda r:r.fulfill(status=404,body=''))
        mode(f,'n10-weathered');shot(f,'fallback-base')
        fallback=mode(f,'n10-photographic',scan_status='fallback');shot(f,'fallback-c19')
        fallbackDiff=compare('fallback-base','fallback-c19');assert not fallback['scanActive'] and fallback['weatheredActive'] and fallback['markedActive'] and fallbackDiff<.25,(fallback,fallbackDiff)
        report={'scope':'native matched WebGL, separately admitted photographic maps and authored brushed PBR, no photorealism approval; software timing','before':before,'after':after,'regionsMeanDifference':differences,'restorationDifference':restoration,'mobile':mobile,'fallbackDifference':fallbackDiff,'performanceC18':perf17a,'performanceC19':perf18,'nearCamera':near19['camera'],'nearDifference':nearDiff}
    assert not errors,errors
    report['images']={x.name:hashlib.sha256(x.read_bytes()).hexdigest() for x in out.glob('*.png')}
    (out/'report.json').write_text(json.dumps(report,indent=2));print(json.dumps(report),flush=True);b.close()
finally:server.shutdown();server.server_close();tmp.cleanup()
