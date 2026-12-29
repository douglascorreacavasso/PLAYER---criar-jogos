"""Real headless browser click path, isolated synthetic project, no exterior URL."""
import sys,os,tempfile,threading,json,pathlib,hashlib
from playwright.sync_api import sync_playwright
P=pathlib.Path(__file__).resolve().parents[1]
sys.path.insert(0,str(P))
out=P.parent/"visual-gui-evidence";out.mkdir(exist_ok=True)
with tempfile.TemporaryDirectory(prefix="player_visual_gui_") as td:
    os.environ["PLAYER_DATA_DIR"]=td
    import servidor
    servidor.garantir()
    s=servidor.ThreadingHTTPServer(("127.0.0.1",0),servidor.Tratador)
    t=threading.Thread(target=s.serve_forever,daemon=True);t.start()
    url=f"http://127.0.0.1:{s.server_port}"
    try:
        with sync_playwright() as pw:
            browser=pw.chromium.launch(args=["--no-sandbox","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"])
            context=browser.new_context(viewport={"width":1440,"height":1050})
            context.route("**/*",lambda rt:rt.continue_() if rt.request.url.startswith(url+"/") else rt.abort())
            page=context.new_page();errors=[]
            page.on("pageerror",lambda e:errors.append(str(e)))
            page.goto(url+"/index.html")
            page.locator("#bt-texturestudio").click(timeout=30000)
            page.locator("[data-t-vpalette]").fill("#152D25,#49846A,#EAD5A1")
            before=page.evaluate("JSON.stringify(App.p.textureStudio || null)")
            page.get_by_role("button",name="Gerar prévia MOTRIZ").click()
            page.locator("[data-t-vpreview] canvas").wait_for(timeout=30000)
            apply=page.locator("[data-t-vapply]")
            assert apply.is_enabled()
            assert page.evaluate("JSON.stringify(App.p.textureStudio || null)")==before,"preview changed project"
            page.screenshot(path=str(out/"preview.png"),full_page=True)
            apply.click()
            applied=page.evaluate("App.p.textureStudio.draft")
            assert applied["visualMotriz"]["schema"]=="player.visual.motriz/1"
            page.screenshot(path=str(out/"applied.png"),full_page=True)
            page.get_by_role("button",name="Desfazer",exact=True).click()
            assert page.evaluate("!(App.p.textureStudio.draft.visualMotriz)")
            page.get_by_role("button",name="Gerar prévia MOTRIZ").click()
            page.locator("[data-t-vpreview] canvas").wait_for(timeout=30000)
            page.locator("[data-t-k='seed']").fill("9")
            page.locator("[data-t-k='seed']").press("Tab")
            assert apply.is_disabled()
            assert not errors,errors
            (out/"report.json").write_text(json.dumps({"status":"PASS","previewNoMutation":True,"applied":True,"undo":True,"stalePreviewInvalidated":True,"errors":errors,"albedoSHA256":hashlib.sha256(bytes.fromhex(applied["reference"]["pyramid"]["64"])).hexdigest()},indent=2))
            browser.close()
    finally:s.shutdown();s.server_close();t.join(5)
