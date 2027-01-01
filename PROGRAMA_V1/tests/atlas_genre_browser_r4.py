"""Real isolated Chromium QA for Atlas R4: 9 playable variants, native Office routing."""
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
civ_plans=json.loads(r'''[[{"type":"claim","i":11},{"type":"claim","i":17},{"type":"claim","i":7},{"type":"turn"},{"type":"claim","i":13},{"type":"explore","i":2},{"type":"explore","i":1},{"type":"turn"},{"type":"research","tech":"survey"},{"type":"explore","i":0},{"type":"turn"},{"type":"turn"},{"type":"research","tech":"irrigation"}],[{"type":"claim","i":7},{"type":"claim","i":13},{"type":"claim","i":17},{"type":"turn"},{"type":"research","tech":"survey"},{"type":"claim","i":11},{"type":"explore","i":2},{"type":"turn"},{"type":"explore","i":1},{"type":"explore","i":0},{"type":"explore","i":14},{"type":"turn"},{"type":"research","tech":"diplomacy"},{"type":"treaty","i":0},{"type":"claim","i":14},{"type":"turn"},{"type":"research","tech":"irrigation"},{"type":"explore","i":3},{"type":"explore","i":4}],[{"type":"claim","i":13},{"type":"claim","i":17},{"type":"claim","i":7},{"type":"turn"},{"type":"research","tech":"survey"},{"type":"claim","i":11},{"type":"explore","i":2},{"type":"turn"},{"type":"research","tech":"diplomacy"},{"type":"explore","i":1},{"type":"explore","i":0},{"type":"turn"},{"type":"research","tech":"irrigation"},{"type":"treaty","i":0},{"type":"explore","i":14},{"type":"turn"},{"type":"research","tech":"navigation"},{"type":"claim","i":2},{"type":"claim","i":1},{"type":"turn"},{"type":"explore","i":19},{"type":"explore","i":24},{"type":"treaty","i":24},{"type":"turn"},{"type":"explore","i":3},{"type":"explore","i":4},{"type":"explore","i":5},{"type":"turn"},{"type":"explore","i":6}]]''')
defense_plans=json.loads(r'''[[{"type":"build","slot":0,"filter":"pulse"},{"type":"build","slot":2,"filter":"pulse"},{"type":"start"},{"type":"run"},{"type":"build","slot":1,"filter":"ring"},{"type":"start"},{"type":"run"},{"type":"build","slot":3,"filter":"pulse"},{"type":"upgrade","slot":0},{"type":"start"},{"type":"run"}],[{"type":"build","slot":0,"filter":"pulse"},{"type":"build","slot":1,"filter":"moss"},{"type":"start"},{"type":"run"},{"type":"build","slot":2,"filter":"ring"},{"type":"start"},{"type":"run"},{"type":"build","slot":3,"filter":"pulse"},{"type":"upgrade","slot":0},{"type":"start"},{"type":"run"},{"type":"upgrade","slot":2},{"type":"start"},{"type":"run"}],[{"type":"build","slot":0,"filter":"ring"},{"type":"build","slot":1,"filter":"moss"},{"type":"start"},{"type":"run"},{"type":"build","slot":2,"filter":"ring"},{"type":"start"},{"type":"run"},{"type":"build","slot":3,"filter":"pulse"},{"type":"start"},{"type":"run"},{"type":"upgrade","slot":0},{"type":"start"},{"type":"run"},{"type":"upgrade","slot":2},{"type":"upgrade","slot":1},{"type":"start"},{"type":"run"}]]''')
deck_plans=json.loads(r'''[[{"type":"play","id":7},{"type":"play","id":3},{"type":"end"},{"type":"play","id":1},{"type":"choose","card":"relay"},{"type":"play","id":9},{"type":"play","id":1},{"type":"play","id":8},{"type":"end"},{"type":"play","id":4},{"type":"play","id":6},{"type":"play","id":3},{"type":"end"},{"type":"play","id":9}],[{"type":"play","id":7},{"type":"play","id":1},{"type":"end"},{"type":"play","id":4},{"type":"play","id":8},{"type":"play","id":1},{"type":"end"},{"type":"play","id":6},{"type":"choose","card":"relay"},{"type":"play","id":4},{"type":"play","id":1},{"type":"play","id":8},{"type":"end"},{"type":"play","id":7},{"type":"play","id":3},{"type":"end"},{"type":"play","id":1},{"type":"choose","card":"relay"},{"type":"play","id":4},{"type":"play","id":3},{"type":"play","id":6},{"type":"end"},{"type":"play","id":2},{"type":"play","id":9},{"type":"play","id":1},{"type":"end"},{"type":"play","id":7}],[{"type":"play","id":1},{"type":"play","id":3},{"type":"play","id":8},{"type":"end"},{"type":"play","id":1},{"type":"play","id":6},{"type":"play","id":2},{"type":"end"},{"type":"play","id":7},{"type":"choose","card":"relay"},{"type":"play","id":4},{"type":"play","id":9},{"type":"play","id":6},{"type":"end"},{"type":"play","id":7},{"type":"play","id":3},{"type":"choose","card":"relay"},{"type":"play","id":4},{"type":"play","id":6},{"type":"play","id":8},{"type":"end"},{"type":"play","id":7},{"type":"play","id":1},{"type":"end"},{"type":"play","id":4},{"type":"play","id":2},{"type":"play","id":10},{"type":"end"},{"type":"play","id":7}]]''')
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
    assert page.evaluate('!!window.PlayerGenreRulesR4'),"engine not loaded"
    assert page.evaluate('!!window.PlayerGenreRulesR3'),"R3 lost"
    assert page.evaluate('!!window.PlayerGenreRulesR2'),"R2 lost"
    assert page.evaluate('!!window.PlayerGenreRules'),"R1 lost"
    total=page.evaluate("Object.values(window.ATLAS_INDEX).filter(x=>x.prototipos.length).length")
    assert str(total)+" fichas" in page.locator("#summary").inner_text()
    assert page.locator('main article a[href="atlas_genre_rules_r1.html#WEB-014/0"]').count()==1
    assert page.locator('main article a[href="atlas_genre_rules_r2.html#WEB-015/0"]').count()==1
    assert page.locator('main article a[href="atlas_genre_rules_r3.html#WEB-021/0"]').count()==1
    if page.evaluate("!!window.ATLAS_INDEX['WEB-010'].prototipos.length"):
        assert page.locator('main article a[href="vigilia.html#WEB-010/0"]').count()==1
    assert page.locator('main article a[href="inspirados.html#rosacea"]').count()==1
    page.locator("header input").fill(id) if page.locator("header input").count() else page.locator("input").fill(id)
    if id in ("WEB-011","WEB-012"):
        expected="estuario.html" if id=="WEB-011" else "facho.html"
        assert page.locator('main article a[href="'+expected+'#'+id+'/'+str(variant)+'"]').count()==1
        assert page.locator('main article a[href="atlas_genre_rules_r4.html#'+id+'/'+str(variant)+'"]').count()==0
        page.goto(origin+"/atlas_genre_rules_r4.html#"+id+"/"+str(variant))
    else:
        page.locator('main article a[href="atlas_genre_rules_r4.html#'+id+'/'+str(variant)+'"]').click()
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
    for id in ["WEB-011","WEB-012","WEB-030"]:
      for v in range(3):
        route(page,id,v)
        if id=="WEB-011":
            for a in civ_plans[v]:
                if "i" in a:page.locator('button[data-cell="'+str(a["i"])+'"]').click()
                click(page,a)
        elif id=="WEB-012":
            for a in defense_plans[v]:click(page,a)
        else:
            for a in deck_plans[v]:click(page,a)
        status=page.locator("#board").get_attribute("data-status")
        assert status=="won",(id,v,status,page.locator("#status").inner_text())
        result["cases"].append({"id":id,"variant":v,"status":status,"metrics":page.locator("#metrics").inner_text(),"message":page.locator("#status").inner_text()})
        if v==0:snap(page,"PLAYER-R4-"+id+"-real")
    page.set_viewport_size({"width":390,"height":844})
    route(page,"WEB-030",2)
    sizes=page.evaluate("({viewport:innerWidth,document:document.documentElement.scrollWidth})")
    assert sizes["document"]<=sizes["viewport"]+1,sizes
    result["mobile"]=sizes;snap(page,"PLAYER-R4-mobile-real")
    assert not result["exceptions"] and not result["external"],result
    result["result"]="PASS";result["old_routes_preserved"]=True
    browser.close()
finally:
 server.shutdown();server.server_close()
 (evidence/"r4-browser-real.json").write_text(json.dumps(result,indent=2,ensure_ascii=False),encoding="utf-8")
print(json.dumps({k:v for k,v in result.items() if k!="asset_warnings"},ensure_ascii=False,indent=2))
