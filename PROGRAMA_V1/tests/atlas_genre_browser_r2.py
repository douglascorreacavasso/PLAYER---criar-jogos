"""Real isolated Chromium QA for Atlas R2: 9 playable variants, native Office routing."""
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
farm_plans=json.loads(r'''[[{"type":"plant","plot":0,"crop":"folha"},{"type":"water","plot":0},{"type":"plant","plot":1,"crop":"folha"},{"type":"water","plot":1},{"type":"plant","plot":2,"crop":"folha"},{"type":"water","plot":2},{"type":"day"},{"type":"water","plot":0},{"type":"water","plot":1},{"type":"water","plot":2},{"type":"day"},{"type":"harvest","plot":0},{"type":"harvest","plot":1},{"type":"harvest","plot":2},{"type":"sell","crop":"folha","qty":3},{"type":"plant","plot":0,"crop":"folha"},{"type":"plant","plot":1,"crop":"folha"},{"type":"plant","plot":2,"crop":"folha"},{"type":"day"},{"type":"water","plot":0},{"type":"water","plot":1},{"type":"water","plot":2},{"type":"day"},{"type":"harvest","plot":0},{"type":"harvest","plot":1},{"type":"harvest","plot":2},{"type":"sell","crop":"folha","qty":3}],[{"type":"plant","plot":0,"crop":"raiz"},{"type":"water","plot":0},{"type":"plant","plot":1,"crop":"raiz"},{"type":"water","plot":1},{"type":"plant","plot":2,"crop":"raiz"},{"type":"water","plot":2},{"type":"day"},{"type":"day"},{"type":"water","plot":0},{"type":"water","plot":1},{"type":"water","plot":2},{"type":"day"},{"type":"harvest","plot":0},{"type":"harvest","plot":1},{"type":"harvest","plot":2},{"type":"sell","crop":"raiz","qty":6},{"type":"day"},{"type":"day"},{"type":"day"},{"type":"plant","plot":0,"crop":"fruto"},{"type":"water","plot":0},{"type":"plant","plot":1,"crop":"fruto"},{"type":"water","plot":1},{"type":"plant","plot":2,"crop":"fruto"},{"type":"water","plot":2},{"type":"day"},{"type":"day"},{"type":"water","plot":0},{"type":"water","plot":1},{"type":"water","plot":2},{"type":"day"},{"type":"harvest","plot":0},{"type":"harvest","plot":1},{"type":"harvest","plot":2},{"type":"sell","crop":"fruto","qty":6}],[{"type":"plant","plot":0,"crop":"folha"},{"type":"water","plot":0},{"type":"plant","plot":1,"crop":"raiz"},{"type":"water","plot":1},{"type":"plant","plot":2,"crop":"raiz"},{"type":"water","plot":2},{"type":"day"},{"type":"water","plot":0},{"type":"water","plot":1},{"type":"water","plot":2},{"type":"day"},{"type":"harvest","plot":0},{"type":"sell","crop":"folha","qty":1},{"type":"plant","plot":0,"crop":"folha"},{"type":"day"},{"type":"harvest","plot":1},{"type":"harvest","plot":2},{"type":"sell","crop":"raiz","qty":4},{"type":"water","plot":0},{"type":"plant","plot":1,"crop":"folha"},{"type":"water","plot":1},{"type":"day"},{"type":"harvest","plot":0},{"type":"sell","crop":"folha","qty":1},{"type":"water","plot":1},{"type":"plant","plot":0,"crop":"folha"},{"type":"water","plot":0},{"type":"plant","plot":2,"crop":"folha"},{"type":"water","plot":2},{"type":"day"},{"type":"harvest","plot":1},{"type":"sell","crop":"folha","qty":1},{"type":"plant","plot":1,"crop":"folha"},{"type":"day"},{"type":"harvest","plot":0},{"type":"harvest","plot":2},{"type":"sell","crop":"folha","qty":2},{"type":"water","plot":1},{"type":"plant","plot":0,"crop":"folha"},{"type":"water","plot":0},{"type":"day"},{"type":"harvest","plot":1},{"type":"sell","crop":"folha","qty":1},{"type":"water","plot":0},{"type":"plant","plot":1,"crop":"fruto"},{"type":"water","plot":1},{"type":"plant","plot":2,"crop":"fruto"},{"type":"water","plot":2},{"type":"day"},{"type":"harvest","plot":0},{"type":"sell","crop":"folha","qty":1},{"type":"water","plot":1},{"type":"water","plot":2},{"type":"plant","plot":0,"crop":"fruto"},{"type":"water","plot":0},{"type":"day"},{"type":"day"},{"type":"harvest","plot":1},{"type":"harvest","plot":2},{"type":"sell","crop":"fruto","qty":4}]]''')
programs=[
 ["STEP","PICK","REP3","STEP","END","DROP"],
 ["STEP","PICK","RIGHT","REP2","STEP","END","LEFT","REP2","STEP","END","DROP"],
 ["STEP","PICK","IF_WALL","LEFT","STEP","RIGHT","REP2","STEP","END","RIGHT","STEP","LEFT","ELSE","REP2","STEP","END","FI","DROP"]
]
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
    assert page.evaluate('!!window.PlayerGenreRulesR2'),"engine not loaded"
    assert page.evaluate('!!window.PlayerGenreRules'),"R1 lost"
    total=page.evaluate("Object.values(window.ATLAS_INDEX).filter(x=>x.prototipos.length).length")
    assert str(total)+" fichas" in page.locator("#summary").inner_text()
    assert page.locator('main article a[href="atlas_genre_rules_r1.html#WEB-014/0"]').count()==1
    if page.evaluate("!!window.ATLAS_INDEX['WEB-010'].prototipos.length"):
        assert page.locator('main article a[href="vigilia.html#WEB-010/0"]').count()==1
    assert page.locator('main article a[href="inspirados.html#rosacea"]').count()==1
    page.locator("header input").fill(id) if page.locator("header input").count() else page.locator("input").fill(id)
    page.locator('main article a[href="atlas_genre_rules_r2.html#'+id+'/'+str(variant)+'"]').click()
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
    for id in ["WEB-015","WEB-048","WEB-045"]:
      for v in range(3):
        route(page,id,v)
        if id=="WEB-015":
            for a in farm_plans[v]:click(page,a)
        elif id=="WEB-048":
            for route_id in (["AH","HC"] if v==0 else ["AH","HC","BD"]):click(page,{"type":"buy","route":route_id})
            for _ in range(20):
                if page.locator("#board").get_attribute("data-status")!="running":break
                click(page,{"type":"turn"})
        else:
            for op in programs[v]:click(page,{"type":"append","op":op})
            click(page,{"type":"run"})
        status=page.locator("#board").get_attribute("data-status")
        assert status=="won",(id,v,status,page.locator("#status").inner_text())
        result["cases"].append({"id":id,"variant":v,"status":status,"metrics":page.locator("#metrics").inner_text(),"message":page.locator("#status").inner_text()})
        if v==0:snap(page,"PLAYER-R2-"+id+"-real")
    page.set_viewport_size({"width":390,"height":844})
    route(page,"WEB-045",2)
    sizes=page.evaluate("({viewport:innerWidth,document:document.documentElement.scrollWidth})")
    assert sizes["document"]<=sizes["viewport"]+1,sizes
    result["mobile"]=sizes;snap(page,"PLAYER-R2-mobile-real")
    assert not result["exceptions"] and not result["external"],result
    result["result"]="PASS";result["old_routes_preserved"]=True
    browser.close()
finally:
 server.shutdown();server.server_close()
 (evidence/"r2-browser-real.json").write_text(json.dumps(result,indent=2,ensure_ascii=False),encoding="utf-8")
print(json.dumps({k:v for k,v in result.items() if k!="asset_warnings"},ensure_ascii=False,indent=2))
