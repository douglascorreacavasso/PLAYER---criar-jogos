"""Verified CC0 sources already admitted by PLAYER PR24 and same native material import.
CI-only download; no persistent assets on user PC. Tests real WebGL readback and game geometry/pose unchanged."""
from pathlib import Path
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from threading import Thread
from playwright.sync_api import sync_playwright
import urllib.request,functools,json,hashlib,tempfile,concurrent.futures,base64
root=Path(__file__).resolve().parents[1];out=root/'evidence';out.mkdir(exist_ok=True)
manifest=json.loads((root/'web/data/fotriz-pbr-sources.json').read_text())
class H(SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
server=ThreadingHTTPServer(('127.0.0.1',0),functools.partial(H,directory=str(root/'web')));Thread(target=server.serve_forever,daemon=True).start();origin=f'http://127.0.0.1:{server.server_address[1]}'
results=[]
try:
 with tempfile.TemporaryDirectory(prefix='player-r9-cc0-ci-') as td:
  def download(m):
   req=urllib.request.Request(m['url'],headers={'User-Agent':'PLAYER-material-validation/1.0'})
   with urllib.request.urlopen(req,timeout=90) as r: raw=r.read(m['size']+1)
   assert len(raw)==m['size'] and hashlib.sha256(raw).hexdigest()==m['sha256'] and hashlib.md5(raw).hexdigest()==m['md5']
   f=Path(td)/m['file'];f.write_bytes(raw);return str(f)
  with concurrent.futures.ThreadPoolExecutor(max_workers=3) as pool:files=list(pool.map(download,manifest['maps']))
  with sync_playwright() as pw:
   b=pw.chromium.launch(args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']);c=b.new_context(viewport={'width':1366,'height':920});p=c.new_page();errors=[];p.on('pageerror',lambda e:errors.append(str(e)));c.route('**/*',lambda r:r.continue_() if r.request.url.startswith(origin+'/') or r.request.url.startswith('data:') or r.request.url.startswith('blob:') else r.abort())
   for id in ['farol','pista']:
    p.goto(origin+'/atlas_rotas_3d_r9.html?cc0='+id+'#'+id);p.locator('#status[data-status]').wait_for();p.locator('#maps').set_input_files(files);p.locator('#load-maps').click();p.wait_for_function("PlayerRotasQA.pbrReceipt()?.length===3",timeout=120000)
    result=p.evaluate("""()=>{const Q=PlayerRotasQA,set=(on)=>{let e=document.getElementById('cc0');e.checked=on;e.dispatchEvent(new Event('change'))},eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);set(false);const a=Q.frame();set(true);const b=Q.frame();if(!eq(a.geometry,b.geometry)||!eq(a.pose,b.pose)||!eq(a.camera,b.camera)||!eq(a.light,b.light))throw Error('Input changed');let n=0,s=0;for(let i=0;i<a.pixels.length;i+=4){let d=0;for(let k=0;k<3;k++)d+=Math.abs(a.pixels[i+k]-b.pixels[i+k]);if(d)n++;s+=d}if(n<100)throw Error('PBR without pixel impact');const active=b.audit.materials.filter(x=>x.id.startsWith('CustomR9CC0'));if(active.length<2||!active.every(x=>x.source==='imported-session'&&x.ready&&x.activeChannels.length===5))throw Error('PBR audit '+JSON.stringify(active));return {changed:n,meanAbs:s/(a.pixels.length/4*3),materials:active,pbr:Q.pbrReceipt(),before:a.png,after:b.png};}""")
    for k in ['before','after']:
     f=out/f'R9-{id}-cc0-{k}.png';f.write_bytes(base64.b64decode(result.pop(k).split(',')[1]));result[k+'SHA']=hashlib.sha256(f.read_bytes()).hexdigest()
    result['id']=id;results.append(result)
   assert not errors,errors;b.close()
finally:server.shutdown();server.server_close()
(out/'atlas-r9-cc0.json').write_text(json.dumps(results,indent=2));print(json.dumps(results))
