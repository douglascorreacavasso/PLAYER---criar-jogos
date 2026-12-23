"""Real Chromium test, static server bound only to localhost. No APK execution."""
import argparse, functools, http.server,json, tempfile, threading, time, zipfile,re
from urllib.parse import urlsplit
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
parser=argparse.ArgumentParser();parser.add_argument("web",type=Path);parser.add_argument("out",type=Path);parser.add_argument("--chromium",default="/usr/bin/chromium");args=parser.parse_args()
args.out.mkdir(parents=True,exist_ok=True)
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
srv=http.server.ThreadingHTTPServer(("127.0.0.1",0),functools.partial(Quiet,directory=str(args.web.resolve())))
threading.Thread(target=srv.serve_forever,daemon=True).start()
checks=[];errors=[];remote=[]
def check(name,condition):
    checks.append({"name":name,"ok":bool(condition)})
    if not condition:raise AssertionError(name)
url=f"http://127.0.0.1:{srv.server_port}"
try:
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=args.chromium,headless=True,args=["--disable-gpu"])
        context=browser.new_context(viewport={"width":1380,"height":920},has_touch=True,accept_downloads=True)
        page=context.new_page();page.on("pageerror",lambda e:errors.append(str(e)));page.on("request",lambda r:remote.append(r.url) if not r.url.startswith(url) and not r.url.startswith(("data:","blob:","file:")) else None)
        page.goto(url+"/player-rip42/index.html#39");page.locator(".screen-39").wait_for()
        for i in range(1,43):
            page.evaluate("(i)=>location.hash='#'+i",i);page.locator(f".screen-{i}").wait_for()
        check("42/42 rotas legadas",True)
        page.evaluate("location.hash='#39'");page.locator(".screen-39").wait_for()
        page.get_by_role("button",name="Operar",exact=True).click()
        page.get_by_role("link",name="Abrir bancada Celular 3D").click()
        page.wait_for_url("**/mobile-lab/index.html")
        check("link #39 transfere rascunho real","Rascunho do PLAYER carregado" in page.locator("#status").inner_text())
        check("perfil selecionável",page.locator("#preset option").count()==5)
        page.locator("#side").click();check("rotação lateral 90",page.locator("#device").evaluate("(el)=>el.style.transform").endswith("rotateY(90deg)"))
        page.locator("#back").click();check("rotação traseira 180",page.locator("#device").evaluate("(el)=>el.style.transform").endswith("rotateY(180deg)"))
        page.locator("#front").click()
        page.locator("#preset").select_option("4");page.wait_for_timeout(150)
        check("perfil tablet", "1600 × 2560" in page.locator("#metrics").inner_text())
        page.locator("#orient").click();page.wait_for_timeout(100)
        check("paisagem troca eixos","2560 × 1600" in page.locator("#metrics").inner_text())
        page.locator("#preset").select_option("0");page.wait_for_timeout(100)
        page.locator("#p-dpi").fill("0");page.locator("#apply").click();check("rejeita DPI inválido","DPI" in page.locator("#error").inner_text());page.locator("#p-dpi").fill("420");page.locator("#apply").click()
        page.locator("#power").click();page.locator("#start").click();check("não inicia desligado","Ligue a tela" in page.locator("#error").inner_text());page.locator("#power").click()
        page.locator("#sensor-x").fill("20");page.locator("#lux").fill("470");check("sensores virtuais","20° X" in page.locator("#sensor-readout").inner_text() and "470 lux" in page.locator("#sensor-readout").inner_text())
        page.locator("#start").click();check("motor nativo ativo","Jogando no motor oficial" in page.locator("#status").inner_text());page.wait_for_timeout(300)
        shot=args.out/"mobile-lab-jogando.png";page.screenshot(path=str(shot),full_page=True)
        # CDP touch press maintained on control until native win; no injection of game states.
        b=page.locator("#touch [data-key=dir]").bounding_box();sess=context.new_cdp_session(page)
        sess.send("Input.dispatchTouchEvent",{"type":"touchStart","touchPoints":[{"x":b["x"]+b["width"]/2,"y":b["y"]+b["height"]/2}]})
        try:expect(page.locator("#status")).to_have_text(re.compile("^Vitória"),timeout=15000)
        finally:sess.send("Input.dispatchTouchEvent",{"type":"touchEnd","touchPoints":[]})
        check("touch real vence fixture",page.locator("#status").inner_text().startswith("Vitória"))
        page.wait_for_timeout(1100);check("RAF navegador observado","fps" in page.locator("#metrics").inner_text())
        page.locator("#stop").click()
        with page.expect_download() as d:page.locator("#export").click()
        exp=args.out/"fixture-export.html";d.value.save_as(str(exp));check("export standalone real",exp.stat().st_size>10000)
        exported=context.new_page();exported.on("pageerror",lambda e:errors.append(str(e)));exported.goto(exp.resolve().as_uri())
        exported.locator("#play-start").click();exported.keyboard.down("ArrowRight")
        try:expect(exported.locator("#play-status")).to_have_text(re.compile("^Vitória"),timeout=15000)
        finally:exported.keyboard.up("ArrowRight")
        check("HTML exportado vence offline",exported.locator("#play-status").inner_text().startswith("Vitória"));exported.close()
        # Synthetic ZIP container only; not executable Android package.
        with tempfile.TemporaryDirectory() as d:
            fake=Path(d)/"fixture-indicativa.apk"
            with zipfile.ZipFile(fake, "w") as z:z.writestr("AndroidManifest.xml","not a binary Android manifest");z.writestr("classes.dex",b"not executable")
            page.locator("#apk-file").set_input_files(str(fake));expect(page.locator("#apk-status")).to_have_text(re.compile("Estrutura ZIP indicativa"))
            check("APK inspeção sem execução",page.locator("#apk-plan").is_enabled() and "Não valida" in page.locator("#apk-status").inner_text())
            with page.expect_download() as dl: page.locator("#apk-plan").click()
            path=args.out/"plan-indicativo.json";dl.value.save_as(str(path));j=json.loads(path.read_text());check("plano nunca alega execução",j["executed"] is False and j["apk"]["executed"] is False)
        with page.expect_download() as dl:page.locator("#report").click()
        path=args.out/"web-report.json";dl.value.save_as(str(path));j=json.loads(path.read_text());check("telemetria distingue Android",j["androidExecuted"] is False and j["observed"]["touchPresses"]>=1)
        page.goto(url+"/player-rip42/index.html#29");page.locator(".screen-29").wait_for();page.get_by_role("button",name="Operar",exact=True).click()
        check("entrada alternativa mesa 29",page.get_by_role("link",name="Abrir bancada Celular 3D").is_visible())
        check("nenhuma exceção de página",errors==[])
        check("zero requests externos",remote==[])
        browser.close()
finally:
    srv.shutdown();srv.server_close()
    result={"checks":checks,"passed":sum(x["ok"] for x in checks),"total":len(checks),"errors":errors,"remoteRequests":len(remote),"externalOrigins":sorted(set(urlsplit(u).hostname or "other" for u in remote)),"androidExecuted":False}
    (args.out/"browser-result.json").write_text(json.dumps(result,ensure_ascii=False,indent=2))
    print(json.dumps(result,ensure_ascii=False))
