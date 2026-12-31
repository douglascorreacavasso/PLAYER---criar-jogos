"""P10 native host UI fixture, no player runtime process or real data."""
import pathlib,json,hashlib,threading,mimetypes,urllib.parse,base64,io,os,re
from http.server import BaseHTTPRequestHandler,ThreadingHTTPServer
from playwright.sync_api import sync_playwright
from PIL import Image
D=pathlib.Path(__file__).resolve().parents[1];WEB=D/'web';P=pathlib.Path('evidencias/player-ideias/decal');P.mkdir(parents=True,exist_ok=True)
original=(WEB/'index.html').read_bytes();new=original.decode('utf8')
assert new.count('<script src="engines/decal_uv.js"></script>')==1
events=[];states={};exports={};snapshots=[]
class H(BaseHTTPRequestHandler):
 def log_message(self,*a):pass
 def send(self,n,b,t):
  self.send_response(n);self.send_header('Content-Type',t);self.send_header('Content-Length',str(len(b)));self.send_header('Cache-Control','no-store');self.end_headers();self.wfile.write(b)
 def j(self,n,obj):self.send(n,json.dumps(obj).encode(),'application/json')
 def do_GET(self):
  path=urllib.parse.urlsplit(self.path).path
  if path in ('/','/index.html'):return self.send(200,new.encode(),'text/html; charset=utf-8')
  if path in ('/engines/decal_uv.js','/decal_uv_mesa.js'):return self.send(200,(WEB/path[1:]).read_bytes(),'text/javascript; charset=utf-8')
  f=(WEB/path.lstrip('/')).resolve()
  if not f.is_relative_to(WEB.resolve()) or not f.is_file():return self.send(404,b'','text/plain')
  return self.send(200,f.read_bytes(),mimetypes.guess_type(f)[0] or 'application/octet-stream')
 def do_POST(self):
  n=int(self.headers.get('Content-Length','0'))
  if not 0<n<=2_000_000:return self.j(413,{})
  q=json.loads(self.rfile.read(n));events.append(self.path)
  if self.path=='/api/estado/ler':return self.j(200,{'estado':{'gep':False,'autosalvar':False,'pesquisaOnline':False,'som':False} if q.get('slot')=='config' else states.get(q.get('slot'))})
  if self.path=='/api/estado/gravar':states[q['slot']]=q['estado'];return self.j(200,{'ok':True})
  if self.path=='/api/player/projeto/salvar':p=q['projeto'];snapshots.append(p);return self.j(200,{'id':p['id'],'rev':p.get('_rev',0)+1,'salvo_em':'fixture'})
  if self.path=='/api/exportar':exports[q['caminho']]=q;return self.j(200,{'salvo':q['caminho']})
  if self.path=='/api/player/projetos':return self.j(200,{'projetos':[]})
  return self.j(200,{})
ThreadingHTTPServer.request_queue_size=64;server=ThreadingHTTPServer(('127.0.0.1',0),H);t=threading.Thread(target=server.serve_forever,daemon=True);t.start();url=f'http://127.0.0.1:{server.server_port}';checks=[];errors=[]
try:
 with sync_playwright() as pw:
  b=pw.chromium.launch(headless=True,args=['--disable-background-networking']);ctx=b.new_context(viewport={'width':1680,'height':1050});ctx.route('**/*',lambda r:r.continue_() if r.request.url.startswith(url+'/') else r.abort());pg=ctx.new_page();pg.on('pageerror',lambda e:errors.append(str(e)));pg.on('dialog',lambda d:d.accept())
  pg.goto(url,wait_until='load');pg.wait_for_function("window.App&&App.mesas.texturestudio&&document.querySelector('#bt-texturestudio')",timeout=30000)
  pg.evaluate("App.abrirProjeto({id:'fixture-T04',nome:'PLAYER - Materiais e texturas',genero:'plataforma',dimensao:'2d',_rev:0,textureStudio:{draft:PlayerTexture.preset('stone',5,123)}},'texturestudio')")
  pg.locator('#decal-uv-panel summary').click()
  prior=pg.evaluate("JSON.stringify(App.p.textureStudio)")
  p=pg.locator('#decal-uv-panel')
  p.locator('[data-decal=demo]').click();pg.wait_for_function("document.querySelector('[data-decal=source]').textContent.includes('Amostra')")
  p.locator('[data-decal=preview]').click();pg.wait_for_function("document.querySelector('[data-decal=face]').dataset.painted==='2'")
  assert p.locator('[data-decal=status]').inner_text().find('validação true')>=0
  checks.append('native UV face projection and map validation')
  p.locator('[data-decal=preview]').click();pg.wait_for_function("document.querySelector('[data-decal=status]').textContent.includes('cache 1 hits')")
  checks.append('content-addressed cache')
  p.locator('[data-decal=export]').click();pg.wait_for_timeout(350)
  p.locator('[data-decal=png]').click();pg.wait_for_timeout(350)
  data=json.loads(exports['decal-player.json']['texto']);raw=base64.b64decode(exports['decal-albedo.png']['base64'].split(',')[1]);im=Image.open(io.BytesIO(raw)).convert('RGBA')
  assert hashlib.sha256(im.tobytes()).hexdigest()==data['receipt']['albedo_sha']
  assert data['runtimeApplied'] is False and data['receipt']['changed']>0
  (P/'decal-albedo.png').write_bytes(raw);(P/'decal-player.json').write_text(json.dumps(data,indent=2),encoding='utf8')
  checks.append('native App export and source/PNG hashes')
  p.locator('[data-decal=file]').set_input_files({'name':'own.json','mimeType':'application/json','buffer':json.dumps(data).encode()})
  pg.wait_for_function("document.querySelector('[data-decal=status]').textContent.includes('Confirme')")
  p.locator('[data-decal=auth]').check()
  p.locator('[data-decal=file]').set_input_files({'name':'own2.json','mimeType':'application/json','buffer':json.dumps(data).encode()})
  pg.wait_for_function("document.querySelector('[data-decal=source]').textContent.includes('autorizada')")
  assert 'validação true' in p.locator('[data-decal=status]').inner_text()
  checks.append('editable replay and consent')
  p.locator('[data-decal=ladder]').click();pg.wait_for_function("document.querySelector('[data-decal=ladderRows]').textContent.includes('N10')",timeout=60000)
  p.locator('[data-decal=receipt]').click();pg.wait_for_timeout(400)
  rows=json.loads(exports['decal-niveis.json']['texto']);assert len(rows)==10 and all(not r['certified'] for r in rows)
  assert all(m['original_sha']==m['candidate_sha'] for r in rows for m in r['maps'] if m['map']!='albedo')
  (P/'decal-niveis.json').write_text(json.dumps(rows,indent=2),encoding='utf8')
  checks.append('10 native levels and physical maps unchanged')
  assert prior==pg.evaluate("JSON.stringify(App.p.textureStudio)")
  assert not snapshots
  checks.append('original project unchanged')
  p.screenshot(path=str(P/'native-decal-panel.png'))
  assert not errors,errors
  report={'checks':checks,'errors':errors,'maps':sum(len(r['maps']) for r in rows),'events':events,'changed':data['receipt']['changed'],'scope':'actual PLAYER host, fixture API and self-created synthetic PNG; installed files unchanged'}
  (P/'ui-report.json').write_text(json.dumps(report,indent=2),encoding='utf8');print(json.dumps(report));b.close()
finally:server.shutdown();server.server_close();t.join(3)