"""Actual entry point and ProjectStore, isolated temporary synthetic project."""
from pathlib import Path
import os,sys,tempfile,threading,json,urllib.request
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1];out=Path("evidencias/player-ideias/integrated");out.mkdir(parents=True,exist_ok=True)
tmp=tempfile.TemporaryDirectory(prefix="player-integrated-ideas-")
os.environ["PLAYER_DATA_DIR"]=tmp.name;sys.path.insert(0,str(ROOT))
import servidor
servidor.garantir()
server=servidor.ThreadingHTTPServer(("127.0.0.1",0),servidor.Tratador);threading.Thread(target=server.serve_forever,daemon=True).start()
url=f"http://127.0.0.1:{server.server_port}"
def post(route,data):
 req=urllib.request.Request(url+route,json.dumps(data).encode(),headers={"Content-Type":"application/json"})
 with urllib.request.urlopen(req,timeout=15) as res:return json.load(res)
post("/api/estado/gravar",{"slot":"config","estado":{"gep":False,"autosalvar":False,"som":False,"pesquisaOnline":False,"pixelTamanho":16,"gifEscala":1}})
errors=[];external=[];checks=[]
try:
 with sync_playwright() as pw:
  browser=pw.chromium.launch(headless=True,args=["--disable-background-networking","--no-sandbox"])
  p=browser.new_page(viewport={"width":1440,"height":900})
  p.on("pageerror",lambda e:errors.append(str(e)))
  def route(r):
   if r.request.url.startswith(url+"/"):r.continue_()
   else:external.append(r.request.url.split("://")[0]);r.abort()
  p.route("**/*",route);p.on("dialog",lambda d:d.accept())
  p.goto(url+"/",wait_until="load");p.wait_for_function("window.App&&['pixel','vector2d','parallel_jobs','texturestudio'].every(k=>App.mesas[k]&&document.getElementById('bt-'+k))")
  fixture={"id":"integrated-pixel-fixture","nome":"Fixture integrada","genero":"plataforma","dimensao":"pixel","_rev":0}
  assert p.evaluate("(f)=>App.abrirProjeto(f,'pixel')",fixture)
  p.locator("#px-canvas").wait_for();p.select_option("#px-tam","16")
  p.locator("#px-cor").evaluate("(e)=>e.value='#3ac19b'")
  z=p.locator("#px-canvas").bounding_box();p.mouse.click(z["x"]+z["width"]*5.5/16,z["y"]+z["height"]*5.5/16)
  p.get_by_role("button",name="+ camada",exact=True).click()
  p.locator("#px-cor").evaluate("(e)=>e.value='#fa12a7'")
  p.mouse.click(z["x"]+z["width"]*6.5/16,z["y"]+z["height"]*6.5/16)
  assert p.evaluate("App.p.pixelEditor.layers.length===2")
  assert p.evaluate("App.salvar(true)")
  original=p.evaluate("App.p.pixelEditor")
  saved=post("/api/player/projeto/ler",{"id":fixture["id"]})["projeto"]
  assert saved["pixelEditor"]==original and saved["_rev"]>=1
  p.screenshot(path=str(out/"01-pixel-native.png"))
  checks.append("P09 real UI and real ProjectStore roundtrip")
  p.evaluate("App.ir('vector2d')");p.locator("#mesa-vector2d").wait_for()
  assert p.locator("#mesa-vector2d").get_by_text("Entrega e interoperabilidade",exact=True).is_visible()
  p.screenshot(path=str(out/"02-vector-native.png"));checks.append("P10 native registered mesa and export controls")
  p.evaluate("App.ir('parallel_jobs')")
  p.get_by_text("Checkpoint por projeto carregado.",exact=False).wait_for()
  p.get_by_role("button",name="Adicionar lote sintético").click()
  p.get_by_role("button",name="Executar filas").click()
  p.wait_for_function("document.querySelectorAll('#mesa-parallel_jobs article.cartao').length===3&&[...document.querySelectorAll('#mesa-parallel_jobs article.cartao')].every(c=>c.textContent.includes('Candidato para revisão'))",timeout=120000)
  p.screenshot(path=str(out/"03-parallel-native.png"));checks.append("P19 native three workers, real local checkpoint, no auto approval")
  p.evaluate("App.ir('texturestudio')")
  p.locator("#decal-uv-panel summary").click();prior=p.evaluate("JSON.stringify(App.p.textureStudio)")
  p.locator("[data-decal=demo]").click();p.wait_for_function("document.querySelector('[data-decal=source]').textContent.includes('Amostra')")
  p.locator("[data-decal=preview]").click();p.wait_for_function("document.querySelector('[data-decal=face]').dataset.painted==='2'")
  assert p.evaluate("JSON.stringify(App.p.textureStudio)")==prior
  p.screenshot(path=str(out/"04-decal-native.png"));checks.append("T04 actual texture studio native preview, project unchanged")
  assert not errors,errors
  assert not Path(servidor.GEP).exists()
  saved2=post("/api/player/projeto/ler",{"id":fixture["id"]})["projeto"]
  assert saved2["pixelEditor"]==original
  report={"nativeServer":True,"syntheticProject":True,"checks":checks,"actualProjectStore":True,"externalBlocked":len(external),"pageErrors":errors,"autoLearning":False,"noPrivateInput":True}
  (out/"report.json").write_text(json.dumps(report,indent=2));print(json.dumps(report));browser.close()
finally:server.shutdown();server.server_close();tmp.cleanup()
