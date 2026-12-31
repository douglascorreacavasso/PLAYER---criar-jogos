"""Fast visual proof independent of full route: real PLAYER WebGL N10 vs detail at matched camera."""
import os,sys,tempfile,pathlib,threading,json,hashlib
from PIL import Image,ImageChops,ImageStat
from playwright.sync_api import sync_playwright
ROOT=pathlib.Path(__file__).resolve().parents[1];out=pathlib.Path('evidencias/player-n10-detail');out.mkdir(parents=True,exist_ok=True)
tmp=tempfile.TemporaryDirectory(prefix='player-n10-detail-');os.environ['PLAYER_DATA_DIR']=tmp.name;sys.path.insert(0,str(ROOT))
import servidor
server=servidor.ThreadingHTTPServer(('127.0.0.1',0),servidor.Tratador);threading.Thread(target=server.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{server.server_port}/retorno.html#06.14/0'
errors=[]
def stat(p):return json.loads(p.locator('#view').get_attribute('data-visual'))
def wait(p,expr,arg=None,timeout=120000):
    p.wait_for_function("(arg)=>{const e=document.querySelector('#view');if(!e.dataset.visual)return false;const v=JSON.parse(e.dataset.visual);return ("+expr+")}",arg=arg,timeout=timeout)
    return stat(p)
def mode(p,m,detail=None):
    p.select_option('#visual-quality',m);return wait(p,"v.mode===arg[0]&&v.n10Status==='active'&&(!arg[1]||v.detailState===arg[1])",[m,detail])
def open_page(b,mobile=False):
    kw={'viewport':{'width':390,'height':844},'device_scale_factor':2,'is_mobile':True,'has_touch':True} if mobile else {'viewport':{'width':1440,'height':1000},'device_scale_factor':1}
    p=b.new_page(**kw);p.set_default_timeout(120000);p.on('pageerror',lambda e:errors.append(str(e)))
    p.on('console',lambda e:errors.append(e.text[:1000]) if e.type=='error' and ('THREE.WebGL' in e.text or 'Shader Error' in e.text) else None)
    return p
def init(p):p.goto(url,wait_until='domcontentloaded');wait(p,"v.mode==='balanced'")
def shot(p,name):p.locator('#stage').screenshot(path=str(out/(name+'.png')),timeout=120000)
def compare(a,b,crop=None,prefix=None):
    a=Image.open(out/(a+'.png')).convert('RGB');b=Image.open(out/(b+'.png')).convert('RGB');assert a.size==b.size
    if crop:
        w,h=a.size;box=tuple(int(v*(w if i%2==0 else h)) for i,v in enumerate(crop));a=a.crop(box);b=b.crop(box)
        a.save(out/(prefix+'-antes.png'));b.save(out/(prefix+'-depois.png'))
    return sum(ImageStat.Stat(ImageChops.difference(a,b)).mean)/3
def movement(p,key,expr):
    p.keyboard.down(key)
    try:return wait(p,expr)
    finally:p.keyboard.up(key)
try:
 with sync_playwright() as pw:
    b=pw.chromium.launch(headless=True,args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox'])
    p=open_page(b);init(p)
    before=mode(p,'n10');shot(p,'galpao-n10-anterior')
    after=mode(p,'n10-detail','active');shot(p,'galpao-n10-detalhe')
    assert after['detailResolution']==4096 and after['detailParts']>=12 and after['detailAssetCount']==8 and after['detailBeveled']>0 and after['detailTexelsPerMeter']['piso']==2048,after
    assert after['camera']==before['camera'] and after['yaw']==before['yaw'] and before['pixelRatio']==after['pixelRatio']==1
    sceneDelta=compare('galpao-n10-anterior','galpao-n10-detalhe')
    propDelta=compare('galpao-n10-anterior','galpao-n10-detalhe',(.57,.5,.995,.995),'adereco')
    floorDelta=compare('galpao-n10-anterior','galpao-n10-detalhe',(.29,.60,.52,.95),'piso')
    assert sceneDelta>2 and propDelta>3 and floorDelta>.1,(sceneDelta,propDelta,floorDelta)
    print('PROOF_INITIAL',json.dumps({'before':before,'after':after,'sceneDelta':sceneDelta,'propDelta':propDelta,'floorDelta':floorDelta}),flush=True)
    # Real player movement and turn toward the left warehouse wall, no gameplay state injection.
    p.click('#start');movement(p,'w','v.camera[2]<13.05');movement(p,'ArrowLeft','v.yaw<=-1.25');shot(p,'detalhe-em-jogo')
    p.keyboard.press('p');closeNew=wait(p,'!v.playing');shot(p,'parede-detalhe')
    closeOld=mode(p,'n10');shot(p,'parede-anterior')
    assert closeOld['camera']==closeNew['camera'] and closeOld['yaw']==closeNew['yaw'] and closeOld['pixelRatio']==closeNew['pixelRatio']
    wallDelta=compare('parede-anterior','parede-detalhe',(.05,.06,.54,.36),'placa')
    assert wallDelta>1,wallDelta
    p.close()
    m=open_page(b,True);init(m);mobile=mode(m,'n10-detail','active');shot(m,'detalhe-mobile')
    assert mobile['detailResolution']==2048 and mobile['detailAssetCount']==6 and mobile['detailParts']>=12 and m.locator('#move').is_visible(),mobile
    m.close()
    f=open_page(b);f.route('**/n10/detail/assets/blue_nor_4k.jpg',lambda r:r.fulfill(status=404,body=''));init(f)
    base=mode(f,'n10');shot(f,'fallback-base')
    failed=mode(f,'n10-detail','fallback');shot(f,'fallback-detail')
    fallbackDiff=compare('fallback-base','fallback-detail');assert failed['detailResolution']==0 and failed['n10AssetCount']==7 and fallbackDiff<.2,(failed,fallbackDiff)
    assert not errors,errors
    report={'scope':'Real PLAYER game cosmetic surface/prop proof, not weapon specification, AI image, physical GPU benchmark or Cycles','sameCamera':after['camera'],'sameDpr':after['pixelRatio'],'baseN10':before,'detailN10':after,'sceneMeanDifference':sceneDelta,'propMeanDifference':propDelta,'floorMeanDifference':floorDelta,'wallMeanDifference':wallDelta,'gameplayTurn':closeNew['camera'],'yaw':closeNew['yaw'],'mobile':mobile,'fallbackDetailMissing':True,'fallbackMeanDifference':fallbackDiff,'images':{x.name:hashlib.sha256(x.read_bytes()).hexdigest() for x in out.glob('*.png')}}
    (out/'report.json').write_text(json.dumps(report,indent=2));print(json.dumps(report),flush=True);b.close()
finally:server.shutdown();server.server_close();tmp.cleanup()
