"""Archive-only regression: eight verified wood/stone files, no new download. Original strict 13-file import remains separate; metal procedural fallback."""
from pathlib import Path
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from threading import Thread
from playwright.sync_api import sync_playwright
import functools,json,hashlib,base64
root=Path(__file__).resolve().parents[1];out=root/'evidence';out.mkdir(exist_ok=True)
manifest=json.loads((root/'web/assets/pbr-cc0-reference/MANIFEST.json').read_text())
files=[]
assert len(manifest['maps'])==8 and len(manifest['held'])==5
for m in manifest['maps']:
 f=root/'web/assets/pbr-cc0-reference'/m['file'];raw=f.read_bytes();assert len(raw)==m['size'] and hashlib.sha256(raw).hexdigest()==m['sha256'] and hashlib.md5(raw).hexdigest()==m['md5'];files.append(str(f))
class H(SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
server=ThreadingHTTPServer(('127.0.0.1',0),functools.partial(H,directory=str(root/'web')));Thread(target=server.serve_forever,daemon=True).start();origin=f'http://127.0.0.1:{server.server_address[1]}'
results=[]
try:
 with sync_playwright() as pw:
  b=pw.chromium.launch(args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']);c=b.new_context(viewport={'width':1366,'height':920},has_touch=True);p=c.new_page();errors=[];p.on('pageerror',lambda e:errors.append(str(e)));c.route('**/*',lambda r:r.continue_() if r.request.url.startswith(origin+'/') or r.request.url.startswith('data:') or r.request.url.startswith('blob:') else r.abort())
  for id in ['cozinha','torre']:
   p.goto(origin+'/oficina.html');assert '126 fichas' in p.locator('#summary').inner_text();p.locator(f'a[href="atlas_interacoes_3d_r11.html#{id}"]').click();p.locator('#status[data-status]').wait_for();p.locator('#maps').set_input_files(files);p.locator('#load-maps').click();p.wait_for_function("document.getElementById('map-status').textContent.includes('HOLD')");assert p.evaluate('PlayerInteracoesQA.pbrReceipt()') is None;p.locator('#load-archive').click();p.wait_for_function("PlayerInteracoesQA.pbrReceipt()?.length===2",timeout=120000);assert 'metal procedural' in p.locator('#map-status').inner_text()
   result=p.evaluate("""()=>{const Q=PlayerInteracoesQA,set=(on)=>{let e=document.getElementById('cc0');e.checked=on;e.dispatchEvent(new Event('change'))},eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);set(false);const a=Q.frame();set(true);const b=Q.frame();if(!eq(a.geometry,b.geometry)||!eq(a.pose,b.pose)||!eq(a.camera,b.camera)||!eq(a.light,b.light))throw Error('Input changed');let n=0,s=0;for(let i=0;i<a.pixels.length;i+=4){let d=0;for(let k=0;k<3;k++)d+=Math.abs(a.pixels[i+k]-b.pixels[i+k]);if(d)n++;s+=d}if(n<100)throw Error('PBR without pixel impact');const active=b.audit.materials.filter(x=>x.id.startsWith('CustomR9CC0'));if(active.length<1||!active.every(x=>x.source==='imported-session'&&x.ready&&x.activeChannels.length===5))throw Error('PBR audit '+JSON.stringify(active));if(Q.pbrReceipt().length!==2||!Q.pbrReceipt().every(x=>x.sourceScope==='local-archive-8')||Q.pbrReceipt().some(x=>x.role==='detalhe'))throw Error('Archive scope');return {changed:n,meanAbs:s/(a.pixels.length/4*3),materials:active,pbr:Q.pbrReceipt(),before:a.png,after:b.png};}""")
   for k in ['before','after']:
    f=out/f'R11-archive-{id}-cc0-{k}.png';f.write_bytes(base64.b64decode(result.pop(k).split(',')[1]));result[k+'SHA']=hashlib.sha256(f.read_bytes()).hexdigest()
   result['id']=id
   plans=json.loads((root/'tests/atlas_interacoes_3d_r11_plans.json').read_text())
   p.locator('#reset').click()
   first=plans[id][0];p.locator('#scene').focus();p.keyboard.press('ArrowLeft' if first=='west' else 'l')
   before=p.evaluate('PlayerInteracoesQA.status()');p.reload();after=p.evaluate('PlayerInteracoesQA.status()');assert before==after,(id,before,after)
   assert p.evaluate('PlayerInteracoesQA.status().id')==id
   # Reload intentionally discards imported maps. Re-import exact licensed files, preserving state.
   p.locator('#load-archive').click();p.wait_for_function("PlayerInteracoesQA.pbrReceipt()?.length===2",timeout=120000);assert 'metal procedural' in p.locator('#map-status').inner_text()
   for a in plans[id][1:]:p.locator(f'[data-action="{a}"]').tap()
   assert p.locator('#status').get_attribute('data-status')=='won',p.evaluate('PlayerInteracoesQA.status()')
   f=out/f'R11-archive-{id}-won.png';p.screenshot(path=str(f));result['victorySHA']=hashlib.sha256(f.read_bytes()).hexdigest()
   p.locator('#reset').click()
   loss=(plans['cozinha'][:20]+['idle']*20) if id=='cozinha' else ['east']*2+['north']*6+['idle']*100
   for a in loss:
    if p.locator('#status').get_attribute('data-status')!='playing':break
    p.locator(f'[data-action="{a}"]').tap()
   assert p.locator('#status').get_attribute('data-status')=='lost',p.evaluate('PlayerInteracoesQA.status()')
   result['loss']=p.evaluate('PlayerInteracoesQA.status().msg');p.reload();assert p.locator('#status').get_attribute('data-status')=='lost';p.locator('#reset').click()
   p.set_viewport_size({'width':390,'height':844});assert p.evaluate('document.documentElement.scrollWidth<=innerWidth+1'),id;p.set_viewport_size({'width':1366,'height':920})
   results.append(result)
  assert not errors,errors;b.close()
finally:server.shutdown();server.server_close()
(out/'atlas-r11-archive-cc0.json').write_text(json.dumps(results,indent=2));print(json.dumps(results))
