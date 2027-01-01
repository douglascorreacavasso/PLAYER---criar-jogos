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
  b=pw.chromium.launch(args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']);c=b.new_context(viewport={'width':1366,'height':920});p=c.new_page();errors=[];p.on('pageerror',lambda e:errors.append(str(e)));c.route('**/*',lambda r:r.continue_() if r.request.url.startswith(origin+'/') or r.request.url.startswith('data:') or r.request.url.startswith('blob:') else r.abort())
  for id in ['farol','pista']:
   p.goto(origin+'/atlas_rotas_3d_r9.html?cc0='+id+'#'+id);p.locator('#status[data-status]').wait_for();p.locator('#maps').set_input_files(files);p.locator('#load-maps').click();p.wait_for_function("document.getElementById('map-status').textContent.includes('HOLD')");assert p.evaluate('PlayerRotasQA.pbrReceipt()') is None;p.locator('#load-archive').click();p.wait_for_function("PlayerRotasQA.pbrReceipt()?.length===2",timeout=120000);assert 'metal procedural' in p.locator('#map-status').inner_text()
   result=p.evaluate("""()=>{const Q=PlayerRotasQA,set=(on)=>{let e=document.getElementById('cc0');e.checked=on;e.dispatchEvent(new Event('change'))},eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);set(false);const a=Q.frame();set(true);const b=Q.frame();if(!eq(a.geometry,b.geometry)||!eq(a.pose,b.pose)||!eq(a.camera,b.camera)||!eq(a.light,b.light))throw Error('Input changed');let n=0,s=0;for(let i=0;i<a.pixels.length;i+=4){let d=0;for(let k=0;k<3;k++)d+=Math.abs(a.pixels[i+k]-b.pixels[i+k]);if(d)n++;s+=d}if(n<100)throw Error('PBR without pixel impact');const active=b.audit.materials.filter(x=>x.id.startsWith('CustomR9CC0'));if(active.length<1||!active.every(x=>x.source==='imported-session'&&x.ready&&x.activeChannels.length===5))throw Error('PBR audit '+JSON.stringify(active));if(Q.pbrReceipt().length!==2||!Q.pbrReceipt().every(x=>x.sourceScope==='local-archive-8')||Q.pbrReceipt().some(x=>x.role==='detalhe'))throw Error('Archive scope');return {changed:n,meanAbs:s/(a.pixels.length/4*3),materials:active,pbr:Q.pbrReceipt(),before:a.png,after:b.png};}""")
   for k in ['before','after']:
    f=out/f'R9-archive-{id}-cc0-{k}.png';f.write_bytes(base64.b64decode(result.pop(k).split(',')[1]));result[k+'SHA']=hashlib.sha256(f.read_bytes()).hexdigest()
   result['id']=id;results.append(result)
  assert not errors,errors;b.close()
finally:server.shutdown();server.server_close()
(out/'atlas-r9-archive-cc0.json').write_text(json.dumps(results,indent=2));print(json.dumps(results))
