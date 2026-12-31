"""P10 native host UI fixture, no player runtime process or real data."""
import pathlib,json,hashlib,threading,mimetypes,urllib.parse,base64,io,os,re
from http.server import BaseHTTPRequestHandler,ThreadingHTTPServer
from playwright.sync_api import sync_playwright
from PIL import Image
D=pathlib.Path(__file__).resolve().parents[1];WEB=D/'web';P=pathlib.Path('evidencias/player-ideias/vector');P.mkdir(parents=True,exist_ok=True)
original=(WEB/'index.html').read_bytes();new=original.decode('utf8')
assert new.count('<script src="engines/vector2d_core.js"></script>')==1 and new.count('<script src="vector2d_mesa.js"></script>')==1
events=[];states={};exports={};snapshots=[]
class H(BaseHTTPRequestHandler):
 def log_message(self,*a):pass
 def send(self,n,b,t):
  self.send_response(n);self.send_header('Content-Type',t);self.send_header('Content-Length',str(len(b)));self.send_header('Cache-Control','no-store');self.end_headers();self.wfile.write(b)
 def j(self,n,obj):self.send(n,json.dumps(obj).encode(),'application/json')
 def do_GET(self):
  path=urllib.parse.urlsplit(self.path).path
  if path in ('/','/index.html'):return self.send(200,new.encode(),'text/html; charset=utf-8')
  if path in ('/engines/vector2d_core.js','/vector2d_mesa.js'):return self.send(200,(WEB/path[1:]).read_bytes(),'text/javascript; charset=utf-8')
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
server=ThreadingHTTPServer(('127.0.0.1',0),H);t=threading.Thread(target=server.serve_forever,daemon=True);t.start();url=f'http://127.0.0.1:{server.server_port}';checks=[];errors=[]
try:
 with sync_playwright() as pw:
  b=pw.chromium.launch(headless=True,args=['--disable-background-networking']);ctx=b.new_context(viewport={'width':1680,'height':1050});ctx.route('**/*',lambda r:r.continue_() if r.request.url.startswith(url+'/') else r.abort());pg=ctx.new_page();pg.on('pageerror',lambda e:errors.append(str(e)));pg.on('dialog',lambda d:d.accept())
  pg.goto(url,wait_until='load');pg.wait_for_function("window.App&&App.mesas.vector2d&&document.querySelector('#bt-vector2d')",timeout=30000)
  fixture={'id':'fixture-P10','nome':'PLAYER · Estudo vetorial','genero':'plataforma','dimensao':'2d','_rev':0,'sprites':{'jogador':{'quadros':{'parado':['data:image/png;base64,OLD_FIXTURE']}}}}
  pg.evaluate("(p)=>App.abrirProjeto(p,'vector2d')",fixture);pg.get_by_role('heading',name='Mesa Vetorial 2D').wait_for(timeout=10000)
  # Native registration and actual interactive creation.
  assert pg.evaluate("App.mesaAtual==='vector2d' && App.mesas.vector2d.grupo==='Construir'")
  # Actual pointer gestures in native candidate: two overlapping rectangles and exact union.
  pg.get_by_role('button',name='Retângulo',exact=True).click()
  def drag(a,b):
   z=pg.locator('.v2-surface svg').bounding_box();pg.mouse.move(z['x']+a[0],z['y']+a[1]);pg.mouse.down();pg.mouse.move(z['x']+b[0],z['y']+b[1],steps=6);pg.mouse.up()
  drag((70,70),(200,180));drag((140,115),(260,235));assert pg.locator('.v2-surface [data-vector-id]').count()==2
  pg.get_by_role('button',name='Selecionar',exact=True).click();checks0=pg.locator('.v2-panel input[type=checkbox]').filter(has_not_text='');objs=pg.locator('.v2-root > section').first.locator('input[type=checkbox]');assert objs.count()==2
  for i in range(2):
   if not objs.nth(i).is_checked():objs.nth(i).check()
  pg.get_by_role('button',name='União',exact=True).click();assert pg.locator('.v2-surface [data-vector-id]').count()==3;checks.append('real pointer shapes and exact union')
  pg.get_by_role('button',name='Desfazer',exact=True).click();assert pg.locator('.v2-surface [data-vector-id]').count()==2
  pg.get_by_role('button',name='Caneta Bézier',exact=True).click();z=pg.locator('.v2-surface svg').bounding_box();pg.mouse.click(z['x']+320,z['y']+100);drag((400,185),(440,220));pg.get_by_role('button',name='Fechar curva',exact=True).click();assert pg.locator('.v2-surface path').first.get_attribute('d').find('C ')>=0;checks.append('pointer Bézier anchor and cubic tangent')
  pg.screenshot(path=str(P/'boolean-and-pen.png'))
  pg.get_by_role('button',name='Exemplo autoral',exact=True).click();pg.locator('.v2-surface svg path').wait_for();assert pg.locator('.v2-surface [data-vector-id]').count()==4;checks.append('actual native App.mesa opens editable example')
  pg.screenshot(path=str(P/'mesa-nativa.png'))
  gem=pg.locator('.v2-surface [data-vector-id="gem"]');bounds=gem.bounding_box();pg.get_by_role('button',name='Espelhar X',exact=True).click();mirrored=gem.bounding_box();assert all(abs(bounds[k]-mirrored[k])<1 for k in ('x','y','width','height')),(bounds,mirrored);pg.get_by_role('button',name='Desfazer',exact=True).click();checks.append('native SVG mirror around actual path bounding center')

  # Real node edit via property field and undo; compare path before/after.
  before=pg.locator('.v2-surface path').first.get_attribute('d');node=pg.locator('.v2-inspector input[type=number]').last;node.fill('79');node.press('Tab')
  after=pg.locator('.v2-surface path').first.get_attribute('d');assert before!=after,(before,after);pg.get_by_role('button',name='Desfazer',exact=True).click();assert pg.locator('.v2-surface path').first.get_attribute('d')==before;checks.append('Bezier node editing and undo render')
  # Real form endpoints via actual App.salvarArquivo and App.Bau (simulated backend scoped to fixture).
  pg.get_by_role('button',name='Exportar JSON editável').click();pg.wait_for_function("document.querySelector('#toasts')?.textContent.includes('Salvo em')")
  pg.get_by_role('button',name='Exportar SVG',exact=True).click();pg.get_by_role('button',name='Exportar PNG',exact=True).click()
  with pg.expect_response(lambda r:r.url.endswith('/api/estado/gravar') and r.ok):pg.get_by_role('button',name='Guardar no Baú',exact=True).click()
  pg.wait_for_function("App.Bau.itens.some(x=>x.tipo==='Vector2D')")
  assert len(states.get('bau',{}).get('itens',[]))>=1
  js=next(v for k,v in exports.items() if k.endswith('.vector.json'));sv=next(v for k,v in exports.items() if k.endswith('.svg'));pn=next(v for k,v in exports.items() if k.endswith('.png'))
  data=json.loads(js['texto']);assert data['schema']=='player.vector2d/1' and len(data['objects'])==4
  assert '<linearGradient' in sv['texto'] and 'C 330 130' in sv['texto']
  raw=base64.b64decode(pn['base64'].split(',')[1]);im=Image.open(io.BytesIO(raw));assert im.size==(512,512) and im.mode=='RGBA'
  (P/'vector-example.png').write_bytes(raw);(P/'vector-example.svg').write_text(sv['texto'],encoding='utf8');(P/'vector-example.vector.json').write_text(js['texto'],encoding='utf8')
  assert states['bau']['itens'][-1]['dados']['vector']==data;checks.append('native App.Bau and JSON/SVG/PNG export fixture actual calls')
  pg.get_by_role('button',name='Abrir do Baú',exact=True).click();pg.get_by_text('Documento do Baú aberto como cópia.').wait_for();assert pg.locator('.v2-surface [data-vector-id]').count()==4;checks.append('editable source reloads from actual native Baú')
  # SVG own exported file reopened through real file chooser; no input markup rendered.
  own_svg=sv['texto'];before_svg=pg.locator('.v2-surface svg').inner_html()
  pg.get_by_role('button',name='Nova cópia vazia',exact=True).click()
  assert pg.locator('.v2-surface [data-vector-id]').count()==0
  pg.locator('input[accept=".svg"]').set_input_files({'name':'own.svg','mimeType':'image/svg+xml','buffer':own_svg.encode()})
  pg.get_by_text('SVG próprio reaberto como vetor editável.').wait_for()
  assert pg.locator('.v2-surface [data-vector-id]').count()==4
  assert pg.locator('.v2-surface svg').inner_html()==before_svg
  pg.get_by_role('button',name='Desfazer',exact=True).click();assert pg.locator('.v2-surface [data-vector-id]').count()==0
  pg.get_by_role('button',name='Refazer',exact=True).click();assert pg.locator('.v2-surface [data-vector-id]').count()==4
  with pg.expect_response(lambda r:r.url.endswith('/api/exportar') and r.ok):pg.get_by_role('button',name='Exportar PNG',exact=True).click()
  after_png=next(v for k,v in reversed(list(exports.items())) if k.endswith('.png'))
  assert base64.b64decode(after_png['base64'].split(',')[1])==raw
  checks.append('SVG reimport raster PNG byte-identical')
  checks.append('own SVG import geometry equality undo redo')
  pg.screenshot(path=str(P/'svg-roundtrip-ui.png'))
  pg.locator('input[accept=".svg"]').set_input_files({'name':'changed.svg','mimeType':'image/svg+xml','buffer':(own_svg+'<script>throw 1</script>').encode()})
  pg.get_by_text('SVG diverge dos metadados editáveis; nada importado').wait_for()
  assert pg.locator('.v2-surface svg').inner_html()==before_svg
  checks.append('tampered SVG refused without document mutation')
  # Delay the file-read in a controlled fixture and change the same document.
  pg.evaluate("""svg=>{const original=File.prototype.text;File.prototype.text=function(){if(this.name!=='delay.svg')return original.call(this);return new Promise(ok=>{window.finishFile=()=>ok(svg)})}}""",own_svg)
  pg.locator('input[accept=".svg"]').set_input_files({'name':'delay.svg','mimeType':'image/svg+xml','buffer':own_svg.encode()})
  pg.wait_for_function("typeof window.finishFile==='function'")
  pg.get_by_role('button',name='Nova cópia vazia',exact=True).click(); assert pg.locator('.v2-surface [data-vector-id]').count()==0
  pg.evaluate("window.finishFile()")
  pg.get_by_text('Projeto ou documento mudou durante importação').wait_for()
  assert pg.locator('.v2-surface [data-vector-id]').count()==0
  pg.get_by_role('button',name='Desfazer',exact=True).click();assert pg.locator('.v2-surface [data-vector-id]').count()==4
  checks.append('asynchronous stale SVG rejected after same-project edit')
  # existing pose cannot be overwritten without explicit consent
  pg.get_by_role('button',name='Aplicar PNG ao jogo 2D').click();pg.get_by_text('Pose existente: autorize substituição explicitamente').wait_for();assert pg.evaluate("App.p.sprites.jogador.quadros.parado[0]")==fixture['sprites']['jogador']['quadros']['parado'][0]
  pg.get_by_label('Autorizar substituição da pose',exact=True).check();pg.get_by_role('button',name='Aplicar PNG ao jogo 2D').click();pg.get_by_text('Sprite raster aplicado explicitamente; vetor preservado no Baú.').wait_for()
  assert pg.evaluate("App.p.sprites.jogador.quadros.parado[0].startsWith('data:image/png;base64,')&&App.p.sprites.jogador.quadros.parado[0]!=='data:image/png;base64,OLD_FIXTURE'")
  assert pg.evaluate("App.Bau.itens.some(x=>x.dados.vector?.schema==='player.vector2d/1')");assert pg.evaluate("App.p.id==='fixture-P10'");checks.append('native animation assign protects existing pose and stores editable origin')
  # Raster-to-vector exact pixel-grid import and re-export: 16x16 own transparent image.
  pic=Image.new('RGBA',(16,16),(0,0,0,0))
  for yy in range(3,10):
   for xx in range(2,9):pic.putpixel((xx,yy),(22,144,211,255))
  buf=io.BytesIO();pic.save(buf,format='PNG')
  pg.locator('input[accept="image/png"]').set_input_files({'name':'own-grid.png','mimeType':'image/png','buffer':buf.getvalue()})
  pg.get_by_text(re.compile('Raster convertido em regiões')).wait_for(timeout=20000)
  with pg.expect_response(lambda r:r.url.endswith('/api/exportar') and r.ok):pg.get_by_role('button',name='Exportar PNG',exact=True).click()
  actual=next(v for k,v in reversed(list(exports.items())) if k.endswith('.png'));raw=base64.b64decode(actual['base64'].split(',')[1]);grid=Image.open(io.BytesIO(raw)).convert('RGBA');assert grid.size==pic.size and grid.tobytes()==pic.tobytes()
  (P/'grid-roundtrip.png').write_bytes(raw);checks.append('exact opaque RGBA grid roundtrip via native SVG rasterizer')
  assert pg.evaluate("App.config.gep===false");assert '/api/gep' not in events;checks.append('no learning or real persistence')
  # Only actual candidate errors count; native host optional fixture APIs may be unavailable.
  assert not errors,errors
  report={'checks':checks,'events':events,'exports':{k:hashlib.sha256((v.get('texto') or v.get('base64')).encode()).hexdigest() for k,v in exports.items()},'installed_index_sha':hashlib.sha256(original).hexdigest(),'candidate_index_sha':hashlib.sha256(new.encode()).hexdigest(),'scope':'actual host App.js and native animation_assembly with fixture HTTP API, no installed runtime or production files'}
  (P/'ui-report.json').write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding='utf8');print(json.dumps({'passed':len(checks),'checks':checks,'errors':errors},ensure_ascii=False));b.close()
finally:server.shutdown();server.server_close();t.join(3)

