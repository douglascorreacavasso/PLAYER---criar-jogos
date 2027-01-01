"""Real installed-source UI preview and native canvases, no physical device or exterior URL."""
import sys,os,tempfile,threading,json,pathlib
from playwright.sync_api import sync_playwright
P=pathlib.Path(__file__).resolve().parents[1];sys.path.insert(0,str(P))
out=P.parent/"factory-gui-evidence";out.mkdir(exist_ok=True)
with tempfile.TemporaryDirectory(prefix="player_factory_gui_") as td:
 os.environ["PLAYER_DATA_DIR"]=td
 import servidor
 servidor.garantir();s=servidor.ThreadingHTTPServer(("127.0.0.1",0),servidor.Tratador);t=threading.Thread(target=s.serve_forever,daemon=True);t.start()
 url=f"http://127.0.0.1:{s.server_port}"
 try:
  with sync_playwright() as pw:
   browser=pw.chromium.launch(args=["--no-sandbox","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"])
   ctx=browser.new_context(viewport={"width":1440,"height":1050})
   ctx.route("**/*",lambda rt:rt.continue_() if rt.request.url.startswith(url+"/") else rt.abort())
   page=ctx.new_page();errors=[];page.on("pageerror",lambda e:errors.append(str(e)))
   page.goto(url+"/index.html");page.locator("#bt-texturestudio").click(timeout=30000)
   page.locator("[data-t-vpalette]").fill("#152D25,#49846A,#EAD5A1")
   before=page.evaluate("JSON.stringify(App.p.textureStudio||null)")
   page.get_by_role("button",name="Gerar minifábrica FOTRIZ").click()
   page.locator("[data-t-fpreview] canvas").first.wait_for(timeout=30000)
   assert page.locator("[data-t-fpreview] canvas").count()==6
   assert page.evaluate("JSON.stringify(App.p.textureStudio||null)")==before
   assert page.evaluate("Array.from(document.querySelectorAll('[data-t-fpreview] canvas')).every(c=>new Set(c.getContext('2d').getImageData(0,0,c.width,c.height).data).size>8)")
   page.locator("[data-t-fpreview]").screenshot(path=str(out/"trio-native-preview.png"))
   page.locator("[data-t-fuse='piso']").click()
   assert page.evaluate("App.p.textureStudio.draft.visualMotriz.mode")== "madeira"
   page.get_by_role("button",name="Desfazer",exact=True).click()
   assert page.evaluate("!(App.p.textureStudio.draft.visualMotriz)")
   page.get_by_role("button",name="Gerar minifábrica FOTRIZ").click()
   page.locator("[data-t-fpreview] canvas").first.wait_for(timeout=30000)
   page.locator("[data-t-ffinish='piso']").select_option("fosco")
   assert page.locator("[data-t-fpack]").is_disabled()
   page.get_by_role("button",name="Gerar minifábrica FOTRIZ").click()
   page.locator("[data-t-fpreview] canvas").first.wait_for(timeout=30000)
   n=page.evaluate("App.p.textureStudio.library.length")
   page.get_by_role("button",name="Guardar trio na biblioteca").click()
   assert page.evaluate("App.p.textureStudio.library.length")==n+3
   assert page.locator("[data-t-fsave]").is_disabled()
   assert not errors,errors
   (out/"report.json").write_text(json.dumps({"status":"PASS","nativeCanvases":6,"previewNoMutation":True,"applyUndo":True,"staleFinishInvalidated":True,"libraryExplicitOnly":True,"errors":errors},indent=2))
   browser.close()
 finally:s.shutdown();s.server_close();t.join(5)
