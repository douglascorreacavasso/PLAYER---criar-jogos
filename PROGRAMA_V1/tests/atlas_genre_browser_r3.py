"""Real isolated Chromium QA for Atlas R3: 9 playable variants, native Office routing."""
from pathlib import Path, PurePosixPath
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from threading import Thread
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright
import functools,json,os,re,hashlib

root=Path(__file__).resolve().parents[1]
web=root/'web'
evidence=root/'evidence';evidence.mkdir(exist_ok=True)
legacy=Path(os.environ.get("PLAYER_ATLAS_LEGACY_WEB",str(web))).resolve()
match_plans=json.loads(r'''[[{"type":"swap","i":0,"j":6},{"type":"swap","i":2,"j":8},{"type":"swap","i":20,"j":21},{"type":"swap","i":14,"j":20},{"type":"swap","i":0,"j":6},{"type":"swap","i":9,"j":15},{"type":"swap","i":1,"j":2},{"type":"swap","i":7,"j":8},{"type":"swap","i":15,"j":21},{"type":"swap","i":2,"j":3}],[{"type":"swap","i":1,"j":7},{"type":"swap","i":4,"j":10},{"type":"swap","i":8,"j":9},{"type":"swap","i":13,"j":14},{"type":"swap","i":26,"j":32},{"type":"swap","i":16,"j":22},{"type":"swap","i":2,"j":3},{"type":"swap","i":0,"j":1}],[{"type":"swap","i":16,"j":17},{"type":"swap","i":8,"j":9},{"type":"swap","i":25,"j":31},{"type":"swap","i":12,"j":13},{"type":"swap","i":32,"j":33},{"type":"swap","i":8,"j":9},{"type":"swap","i":6,"j":7},{"type":"swap","i":15,"j":16},{"type":"swap","i":1,"j":2}]]''')
idle_plans=json.loads(r'''[[{"type":"pulse"},{"type":"buy","device":"painel"},{"type":"pulse"},{"type":"pulse"},{"type":"pulse"},{"type":"pulse"},{"type":"pulse"},{"type":"buy","device":"painel"},{"type":"tick","seconds":5},{"type":"tick","seconds":5}],[{"type":"pulse"},{"type":"buy","device":"painel"},{"type":"pulse"},{"type":"pulse"},{"type":"pulse"},{"type":"pulse"},{"type":"buy","device":"painel"},{"type":"tick","seconds":5},{"type":"buy","device":"reserva"},{"type":"tick","seconds":5},{"type":"upgrade"},{"type":"tick","seconds":5},{"type":"buy","device":"turbina"},{"type":"tick","seconds":5}],[{"type":"buy","device":"painel"},{"type":"pulse"},{"type":"pulse"},{"type":"pulse"},{"type":"pulse"},{"type":"pulse"},{"type":"buy","device":"painel"},{"type":"tick","seconds":5},{"type":"buy","device":"reserva"},{"type":"tick","seconds":5},{"type":"buy","device":"reserva"},{"type":"buy","device":"painel"},{"type":"tick","seconds":5},{"type":"upgrade"},{"type":"tick","seconds":5},{"type":"buy","device":"turbina"},{"type":"tick","seconds":5}]]''')
solutions=json.loads(r'''[{"Lia":{"room":"Arquivo","item":"Selo","time":"10"},"Rui":{"room":"Pátio","item":"Mapa","time":"09"},"Nara":{"room":"Sala","item":"Fita","time":"11"}},{"Ciro":{"room":"Cúpula","item":"Lente","time":"10"},"Bia":{"room":"Jardim","item":"Chave","time":"08"},"Helena":{"room":"Bancada","item":"Carta","time":"11"},"Ivo":{"room":"Depósito","item":"Bússola","time":"09"}},{"Eva":{"room":"Varanda","item":"Cordão","time":"15"},"Omar":{"room":"Estufa","item":"Placa","time":"13"},"Sol":{"room":"Galpão","item":"Caderno","time":"16"},"Teo":{"room":"Sala","item":"Amostra","time":"14"}}]''')
class Handler(SimpleHTTPRequestHandler):
    def translate_path(self,path):
        rel=urlsplit(path).path.lstrip("/")
        pp=PurePosixPath(rel)
        if ".." in pp.parts or "\\" in rel:return str(web/"__invalid__")
        local=(web/rel).resolve()
        if not local.is_relative_to(web.resolve()):return str(web/"__invalid__")
        if local.is_file():return str(local)
        if rel=="atlas_local/lote/status.js" or re.fullmatch(r"atlas_local/lote/[A-Za-z0-9.\-]+-0\.jpg",rel):
            fallback=(legacy/rel).resolve()
            if fallback.is_relative_to(legacy):return str(fallback)
        return str(local)
    def do_GET(self):
        if self.path=="/favicon.ico":
            self.send_response(204);self.end_headers();return
        super().do_GET()
    def log_message(self,fmt,*args):pass
server=ThreadingHTTPServer(("127.0.0.1",0),functools.partial(Handler,directory=str(web)))
Thread(target=server.serve_forever,daemon=True).start()
origin=f"http://127.0.0.1:{server.server_address[1]}"
result={"result":"FAIL","cases":[],"external":[],"exceptions":[],"asset_warnings":[],"screens":[]}
def sha(path):return hashlib.sha256(path.read_bytes()).hexdigest()
def click(page,a):
    selector='button[data-action="'+a["type"]+'"]'+''.join('[data-'+k+'="'+str(v)+'"]' for k,v in a.items() if k!="type")
    loc=page.locator(selector)
    assert loc.count()==1,(a,loc.count())
    assert loc.is_enabled(),("disabled",a,page.locator("#status").inner_text())
    loc.click()
def route(page,id,variant):
    page.goto(origin+"/oficina.html")
    page.locator("main article").first.wait_for()
    assert page.evaluate('!!window.PlayerGenreRulesR3'),"engine not loaded"
    assert page.evaluate('!!window.PlayerGenreRulesR2'),"R2 lost"
    assert page.evaluate('!!window.PlayerGenreRules'),"R1 lost"
    total=page.evaluate("Object.values(window.ATLAS_INDEX).filter(x=>x.prototipos.length).length")
    assert str(total)+" fichas" in page.locator("#summary").inner_text()
    assert page.locator('main article a[href="atlas_genre_rules_r1.html#WEB-014/0"]').count()==1
    assert page.locator('main article a[href="atlas_genre_rules_r2.html#WEB-015/0"]').count()==1
    if page.evaluate("!!window.ATLAS_INDEX['WEB-010'].prototipos.length"):
        assert page.locator('main article a[href="vigilia.html#WEB-010/0"]').count()==1
    assert page.locator('main article a[href="inspirados.html#rosacea"]').count()==1
    page.locator("header input").fill(id) if page.locator("header input").count() else page.locator("input").fill(id)
    page.locator('main article a[href="atlas_genre_rules_r3.html#'+id+'/'+str(variant)+'"]').click()
    page.locator("#board[data-status]").wait_for()
def snap(page,name):
    f=evidence/(name+".png");page.screenshot(path=str(f),full_page=True);result["screens"].append({"name":f.name,"sha256":sha(f)})
try:
 with sync_playwright() as pw:
    binary=os.getenv("PLAYER_CHROMIUM")
    browser=pw.chromium.launch(headless=True,args=["--no-proxy-server","--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost, EXCLUDE 127.0.0.1","--disable-background-networking","--disable-extensions"],**({"executable_path":binary} if binary else {}))
    context=browser.new_context(viewport={"width":1280,"height":900})
    page=context.new_page()
    def route_guard(route):
        u=route.request.url
        if u.startswith(origin+"/") or u.startswith("data:"):route.continue_()
        else:result["external"].append(u);route.abort()
    context.route("**/*",route_guard)
    page.on("pageerror",lambda e:result["exceptions"].append(str(e)))
    def response(r):
        if r.status>=400:
            if "/atlas_local/" in r.url:result["asset_warnings"].append(r.url.split("/atlas_local/")[-1])
            else:result["exceptions"].append(str(r.status)+" "+r.url)
    page.on("response",response)
    for id in ["WEB-021","WEB-035","WEB-040"]:
      for v in range(3):
        route(page,id,v)
        if id=="WEB-021":
            for a in match_plans[v]:
                page.locator('button[data-index="'+str(a["i"])+'"]').click()
                page.locator('button[data-index="'+str(a["j"])+'"]').click()
        elif id=="WEB-035":
            for a in idle_plans[v]:click(page,a)
        else:
            while page.locator('button[data-action="read"]').count():
                page.locator('button[data-action="read"]').first.click()
            for person,fields in solutions[v].items():
                for field,value in fields.items():
                    page.locator('select[data-person="'+person+'"][data-field="'+field+'"]').select_option(value)
            click(page,{"type":"submit"})
        status=page.locator("#board").get_attribute("data-status")
        assert status=="won",(id,v,status,page.locator("#status").inner_text())
        result["cases"].append({"id":id,"variant":v,"status":status,"metrics":page.locator("#metrics").inner_text(),"message":page.locator("#status").inner_text()})
        if v==0:snap(page,"PLAYER-R3-"+id+"-real")
    route(page,"WEB-035",0)
    page.locator("#auto-tick").check()
    page.wait_for_function("document.querySelector('#metrics').innerText.includes('1/40')",timeout=5000)
    page.locator("#auto-tick").uncheck()
    result["real_clock"]="PASS"
    page.set_viewport_size({"width":390,"height":844})
    route(page,"WEB-040",2)
    sizes=page.evaluate("({viewport:innerWidth,document:document.documentElement.scrollWidth})")
    assert sizes["document"]<=sizes["viewport"]+1,sizes
    result["mobile"]=sizes;snap(page,"PLAYER-R3-mobile-real")
    assert not result["exceptions"] and not result["external"],result
    result["result"]="PASS";result["old_routes_preserved"]=True
    browser.close()
finally:
 server.shutdown();server.server_close()
 (evidence/"r3-browser-real.json").write_text(json.dumps(result,indent=2,ensure_ascii=False),encoding="utf-8")
print(json.dumps({k:v for k,v in result.items() if k!="asset_warnings"},ensure_ascii=False,indent=2))
