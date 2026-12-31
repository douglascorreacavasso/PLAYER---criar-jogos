"""Native host fixture; no profile/logical game execution, no external requests."""
from pathlib import Path
import json,hashlib,threading,mimetypes,urllib.parse,base64,io
from http.server import BaseHTTPRequestHandler,ThreadingHTTPServer
from playwright.sync_api import sync_playwright
from PIL import Image
D=Path(__file__).resolve().parents[1];WEB=D/'web';P=Path('evidencias/player-ideias/pixel');P.mkdir(parents=True,exist_ok=True)
index=(WEB/'index.html').read_text(encoding='utf8')
pins={k:hashlib.sha256((WEB/k).read_bytes()).hexdigest() for k in ('index.html','mesas_editar.js','gif.js','engines/pixel_doc.js')}
assert index.count('<script src="engines/pixel_doc.js"></script>')==1
changes={}
states={};exports={};saved=[];errors=[]
class H(BaseHTTPRequestHandler):
 def log_message(self,*a):pass
 def send(self,n,b,t):
  self.send_response(n);self.send_header('Content-Type',t);self.send_header('Content-Length',str(len(b)));self.send_header('Cache-Control','no-store');self.end_headers();self.wfile.write(b)
 def j(self,n,obj):self.send(n,json.dumps(obj).encode(),'application/json')
 def do_GET(self):
  path=urllib.parse.urlsplit(self.path).path
  if path in ('/','/index.html'):return self.send(200,index.encode(),'text/html; charset=utf-8')
  if path in changes:return self.send(200,changes[path],'text/javascript; charset=utf-8')
  if path=='/P09-PIXEL-FIXTURE.html':return self.send(200,(D/'tests/ideas-fixtures/P09-PIXEL-FIXTURE.html').read_bytes(),'text/html; charset=utf-8')
  f=(WEB/path.lstrip('/')).resolve()
  if not f.is_relative_to(WEB.resolve()) or not f.is_file():return self.send(404,b'','text/plain')
  return self.send(200,f.read_bytes(),mimetypes.guess_type(f)[0] or 'application/octet-stream')
 def do_POST(self):
  n=int(self.headers.get('Content-Length','0'))
  if not 0<n<=6_000_000:return self.j(413,{})
  q=json.loads(self.rfile.read(n))
  if self.path=='/api/estado/ler':return self.j(200,{'estado':{'gep':False,'autosalvar':False,'pesquisaOnline':False,'som':False,'pixelTamanho':16,'gifEscala':1} if q.get('slot')=='config' else states.get(q.get('slot'))})
  if self.path=='/api/estado/gravar':states[q['slot']]=q['estado'];return self.j(200,{'ok':True})
  if self.path=='/api/player/projeto/salvar':p=q['projeto'];saved.append(p);return self.j(200,{'id':p['id'],'rev':p.get('_rev',0)+1,'salvo_em':'fixture'})
  if self.path=='/api/exportar':exports[q['caminho']]=q;return self.j(200,{'salvo':q['caminho']})
  if self.path=='/api/player/projetos':return self.j(200,{'projetos':[]})
  return self.j(200,{})
server=ThreadingHTTPServer(('127.0.0.1',0),H);thr=threading.Thread(target=server.serve_forever,daemon=True);thr.start();url=f'http://127.0.0.1:{server.server_port}'
checks=[]
try:
 with sync_playwright() as pw:
  b=pw.chromium.launch(headless=True,args=['--disable-background-networking'])
  ctx=b.new_context(viewport={'width':1680,'height':1050});ctx.route('**/*',lambda r:r.continue_() if r.request.url.startswith(url+'/') else r.abort())
  old=ctx.new_page();old.goto(url+'/P09-PIXEL-FIXTURE.html');old.wait_for_function("document.title.startsWith('PASS')||document.title.startsWith('FAIL')")
  previous=json.loads(old.locator('#proof').inner_text());assert previous['ok'],previous;old.close()
  pg=ctx.new_page();pg.on('pageerror',lambda e:errors.append(str(e)));pg.on('dialog',lambda d:d.accept())
  pg.goto(url,wait_until='load');pg.wait_for_function("window.App&&App.mesas.pixel&&document.querySelector('#bt-pixel')",timeout=30000)
  fixture={'id':'fixture-p09-r2','nome':'PLAYER • Sprite sintético','genero':'plataforma','dimensao':'pixel','_rev':0,'sprites':{'jogador':{'quadros':{'parado':['data:image/png;base64,OLD_FIXTURE']}}}}
  pg.evaluate("(p)=>App.abrirProjeto(p,'pixel')",fixture);pg.locator('#px-canvas').wait_for()
  pg.select_option('#px-tam','16')
  def paint(x,y,color):
   pg.locator('#px-cor').evaluate("(e,c)=>e.value=c",color);z=pg.locator('#px-canvas').bounding_box();pg.mouse.click(z['x']+(x+.5)*z['width']/16,z['y']+(y+.5)*z['height']/16)
  for y in range(4,12):
   for x in range(4,12):paint(x,y,'#368b9c')
  pg.get_by_role('button',name='+ camada',exact=True).click();paint(6,6,'#fa12a7');paint(9,6,'#fa12a7')
  pg.locator('#px-novo-q').click();paint(6,6,'#fe0105');pg.locator('#px-fps').evaluate("(e)=>{e.value=13;e.dispatchEvent(new Event('change'))}")
  before=pg.evaluate('App.p.pixelEditor');assert len(before['layers'])==2 and len(before['frames'])==2 and before['fps']==13
  checks.append('native pointer/layers/frames/fps')
  with pg.expect_response(lambda r:r.url.endswith('/api/exportar') and r.ok):pg.locator('#px-sheet').click()
  sheet=next(v for k,v in reversed(list(exports.items())) if k.endswith('.png'));raw=base64.b64decode(sheet['base64'].split(',')[-1]);im=Image.open(io.BytesIO(raw)).convert('RGBA');assert im.size==(32,16)
  with pg.expect_response(lambda r:r.url.endswith('/api/exportar') and r.ok):pg.locator('#px-gif').click()
  g=next(v for k,v in reversed(list(exports.items())) if k.endswith('.gif'));gif=base64.b64decode(g['base64'].split(',')[-1]);gi=Image.open(io.BytesIO(gif));assert gi.n_frames==2
  for i in range(2):
   gi.seek(i);assert gi.convert('RGBA').tobytes()==im.crop((i*16,0,(i+1)*16,16)).tobytes() and gi.info['duration']==80
  checks.append('native GIF decode exact palette/frame transparency and delay')
  pg.locator('#px-sheet-import').set_input_files({'name':'own.png','mimeType':'image/png','buffer':raw})
  pg.wait_for_function("App.p.pixelEditor.layers.length===1")
  flat=pg.evaluate('App.p.pixelEditor');assert flat['fps']==13 and len(flat['frames'])==2
  with pg.expect_response(lambda r:r.url.endswith('/api/exportar') and r.ok):pg.locator('#px-sheet').click()
  after=next(v for k,v in reversed(list(exports.items())) if k.endswith('.png'));assert Image.open(io.BytesIO(base64.b64decode(after['base64'].split(',')[-1]))).convert('RGBA').tobytes()==im.tobytes()
  checks.append('native sheet flat import/export same RGBA')
  pg.locator('#px-desfazer').click();assert pg.evaluate('App.p.pixelEditor')==before
  pg.locator('#px-refazer').click();assert pg.evaluate('App.p.pixelEditor')==flat
  pg.locator('#px-desfazer').click();checks.append('native exact undo layered original redo flat')
  bad=im.copy();bad.putpixel((0,0),(90,70,50,128));buf=io.BytesIO();bad.save(buf,format='PNG')
  pg.locator('#px-sheet-import').set_input_files({'name':'partial.png','mimeType':'image/png','buffer':buf.getvalue()})
  pg.get_by_text('Alpha fracionário não suportado; origem preservada').wait_for()
  assert pg.evaluate('App.p.pixelEditor')==before;checks.append('partial alpha refused unchanged')
  # Animated PNG must not be treated as one static spritesheet.
  apng=io.BytesIO();im.save(apng,format='PNG',save_all=True,append_images=[bad],duration=[100,100],loop=0)
  pg.locator('#px-sheet-import').set_input_files({'name':'animated.png','mimeType':'image/png','buffer':apng.getvalue()})
  pg.get_by_text('PNG animado não é spritesheet estático').wait_for()
  assert pg.evaluate('App.p.pixelEditor')==before;checks.append('APNG rejected unchanged')
  with pg.expect_response(lambda r:r.url.endswith('/api/exportar') and r.ok):pg.locator('#px-doc').click()
  editable=next(v for k,v in reversed(list(exports.items())) if k.endswith('.json'));assert json.loads(editable['texto'])==before
  checks.append('editable JSON export canonical layer state')
  pg.locator('#mesa-pixel h2').scroll_into_view_if_needed();pg.screenshot(path=str(P/'P09-R2-NATIVE.png'),full_page=True)
  pg.locator('#px-usar').click();pg.wait_for_function("App.p.sprites.jogador.quadros.parado.length===2")
  assert pg.evaluate("App.p.sprites.jogador.quadros.parado.every(x=>x.startsWith('data:image/png;base64,'))")
  checks.append('native canonical project sprite fields explicit handoff')
  assert not errors,errors
  (P/'NATIVE-QA.json').write_text(json.dumps({'checks':checks,'old_fixture':previous,'host_pins':pins,'errors':errors,'scope':'native UI source fixture, no runtime/production data','gif_delay_ms':80,'spritesheet_rgba_exact':True},indent=2),encoding='utf8')
  (P/'own-sheet.png').write_bytes(raw);(P/'own-animation.gif').write_bytes(gif)
  print(json.dumps({'native_ui_checks':checks,'legacy_fixture_checks':previous['checks'],'errors':errors}));b.close()
finally: server.shutdown();server.server_close();thr.join(3)
