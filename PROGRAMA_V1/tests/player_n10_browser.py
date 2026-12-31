"""Real browser and pixels through PLAYER's local static entry. Assets must be provisioned."""
import http.server, pathlib, threading, json, hashlib, os, sys, tempfile
from PIL import Image,ImageChops,ImageStat
from playwright.sync_api import sync_playwright
root=pathlib.Path(__file__).resolve().parents[1]/'web'
out=pathlib.Path('evidencias/player-n10');out.mkdir(parents=True,exist_ok=True)
tmp=tempfile.TemporaryDirectory(prefix='player-n10-')
os.environ['PLAYER_DATA_DIR']=tmp.name
sys.path.insert(0,str(root.parent));import servidor
srv=servidor.ThreadingHTTPServer(('127.0.0.1',0),servidor.Tratador)
thread=threading.Thread(target=srv.serve_forever,daemon=True);thread.start()
try:
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=os.environ.get('PLAYER_CHROMIUM'),headless=True,args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox'])
        page=browser.new_page(viewport={'width':1324,'height':1050},device_scale_factor=1)
        errors=[];page.on('pageerror',lambda exc:errors.append(str(exc)))
        page.on('console',lambda msg:errors.append(msg.text) if msg.type=='error' and ('THREE.WebGL' in msg.text or 'Shader Error' in msg.text) else None)
        page.goto(f'http://127.0.0.1:{srv.server_port}/oficina.html',wait_until='domcontentloaded')
        page.locator('a[href="n10/index.html"]').click()
        page.wait_for_url('**/n10/index.html')
        page.wait_for_function("document.querySelector('#scene').dataset.level==='10' || document.querySelector('#scene').dataset.error",timeout=90000)
        canvas=page.locator('#scene')
        camera=json.loads(canvas.get_attribute('data-camera'));from math import radians,tan
        assert abs(tan(radians(camera['fov'])/2)*camera['aspect']-36/(2*52))<1e-7,camera
        assert not canvas.get_attribute('data-error'),page.locator('#status').inner_text()
        with page.expect_download() as event:
            page.locator('a[download][href="contract.json"]').click()
        contract=pathlib.Path(event.value.path()).read_bytes();assert hashlib.sha256(contract).hexdigest()=='1f990ad819df267494024840c0021523c76c0921715c1f5661938bab9893e4b6'
        stats=json.loads(canvas.get_attribute('data-stats'));assert stats['normal']==2 and stats['arm']==2 and stats['textureSize']==2048 and stats['hdrSize']==[1024,512],stats
        page.locator('#n1').click();assert canvas.get_attribute('data-level')=='1'
        canvas.screenshot(path=str(out/'webgl-n1.png'))
        page.locator('#n10').click();assert canvas.get_attribute('data-level')=='10'
        canvas.screenshot(path=str(out/'webgl-n10.png'))
        x=canvas.bounding_box();page.mouse.move(x['x']+x['width']*.5,x['y']+x['height']*.4);page.mouse.down();page.mouse.move(x['x']+x['width']*.62,x['y']+x['height']*.4,steps=8);page.mouse.up()
        canvas.screenshot(path=str(out/'webgl-n10-orbit.png'))
        page.locator('#reset').click();canvas.screenshot(path=str(out/'webgl-n10-reset.png'))
        assert not errors,errors
        def delta(a,b):
            a=Image.open(out/a).convert('RGB');b=Image.open(out/b).convert('RGB');assert a.size==b.size
            return sum(ImageStat.Stat(ImageChops.difference(a,b)).mean)/3
        changed=delta('webgl-n1.png','webgl-n10.png');orbit=delta('webgl-n10.png','webgl-n10-orbit.png');reset=delta('webgl-n10.png','webgl-n10-reset.png')
        assert changed>3 and orbit>3 and reset<.1,(changed,orbit,reset)
        # Missing/damaged files must never claim N10. Block one request to simulate absent asset.
        absent=browser.new_page(viewport={'width':900,'height':800});absent.route('**/assets/metal_nor.jpg',lambda route:route.fulfill(status=404,body=''))
        absent.goto(f'http://127.0.0.1:{srv.server_port}/n10/index.html');absent.wait_for_function("document.querySelector('#scene').dataset.error",timeout=90000)
        assert absent.locator('#n10').is_disabled() and absent.locator('#scene').get_attribute('data-level')=='1'
        receipt={'scope':'WebGL candidate laboratory, not Cycles/GI or gameplay FPS','stats':stats,'camera':camera,'pixelMeanDifference':changed,'orbitDifference':orbit,'resetDifference':reset,'missingAssetsRefused':True,'images':{f.name:hashlib.sha256(f.read_bytes()).hexdigest() for f in out.glob('webgl*.png')}}
        (out/'webgl-report.json').write_text(json.dumps(receipt,indent=2));print(json.dumps(receipt),flush=True);browser.close()
finally:srv.shutdown();srv.server_close();tmp.cleanup()
