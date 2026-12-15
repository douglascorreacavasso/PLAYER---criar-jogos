"""Isolated Chromium integration test: production JS, minimal App fixture.
Run: python PROGRAMA_V1/tests/browser_world3d.py
Requires Playwright and an installed Chromium (CHROMIUM_PATH optional).
Does not exercise the full desktop, HTTP persistence, or native WebView.
"""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

WEB=Path(__file__).resolve().parents[1]/"web"
sources=["engines/solid_contact.js","engines/world3d_core.js","mundo3d.js"]
fixture=r"""<script>
const W=PlayerWorld3D;
function fixture(){const o=W.object;return {objetos:[{...o('chao',[0,-.5,0]),w:12,d:12},o('inicio',[0,.5,4]),o('moeda',[0,.5,2]),o('chegada',[0,.5,0]),{...o('cubo',[2,1,2]),w:1,h:2,d:2}],ceu:'#2a3350'};}
window.Generos={mundo3dPadrao:fixture};window.mesas={};window.changed=0;window.resultados=[];window.game=null;
window.App={p:{nome:'Fixture de integração',genero:'3d',dimensao:'3d',mundo3d:fixture(),regras:{vidas:3,meta:{tipo:'moedas',n:1}}},clonar:o=>JSON.parse(JSON.stringify(o)),mesa:(id,def)=>mesas[id]=def,mudou:()=>changed++,h(tag,attrs,...children){const e=document.createElement(tag);for(const [k,v] of Object.entries(attrs)){if(k==='style')Object.assign(e.style,v);else if(k.startsWith('on'))e[k]=v;else e.setAttribute(k,v);}for(const child of children)e.append(child);return e;},testar(p){window.game?.parar?.();document.querySelector('#game').replaceChildren();window.game=Mundo3D.jogar(document.querySelector('#game'),p,{aoFim:r=>resultados.push(r)});}};
</script>"""
def script(name):
    return "<script>"+(WEB/name).read_text(encoding="utf-8")+"</script>"
html='<!doctype html><meta charset="utf-8"><style>body{background:#101821;color:#dce9f2;font:15px system-ui;margin:24px}button,input,select{padding:6px;margin:4px}canvas{border:1px solid #456179}</style><h1>PLAYER — teste isolado da bancada 3D</h1><section id="editor"></section><section id="game"></section>'+''.join(map(script,sources))+fixture+script("mundo3d_mesa.js")+"<script>mesas.m3d.montar(document.querySelector('#editor'));mesas.m3d.abrir(App.p);</script>"
with sync_playwright() as p:
    path=os.environ.get("CHROMIUM_PATH")
    browser=p.chromium.launch(executable_path=path or None,headless=True)
    page=browser.new_page(viewport={"width":1100,"height":1000})
    page.set_default_timeout(5000)
    errors=[]
    page.on("pageerror",lambda e:errors.append(str(e)))
    page.set_content(html)
    assert "Mundo válido" in page.locator("[data-w-audit]").inner_text()
    page.select_option("[data-w-list]","4")
    page.fill("[data-w-x]","0");page.fill("[data-w-z]","4")
    page.get_by_role("button",name="Editar objeto").click()
    assert "dentro do sólido" in page.locator("[data-w-audit]").inner_text()
    page.get_by_role("button",name="Aplicar mundo validado").click()
    assert page.evaluate("changed")==0 and page.evaluate("App.p.mundo3d.objetos[4].x")==2
    page.get_by_role("button",name="Desfazer",exact=True).click()
    assert "Mundo válido" in page.locator("[data-w-audit]").inner_text()
    page.get_by_role("button",name="Aplicar mundo validado").click()
    assert page.evaluate("changed")==1
    page.evaluate("App.p.genero='plataforma';App.p.dimensao='2d'")
    page.once("dialog",lambda d:d.dismiss())
    page.get_by_role("button",name="Aplicar mundo validado").click()
    assert page.evaluate("changed")==1 and page.evaluate("App.p.genero")=="plataforma"
    page.evaluate("App.p.genero='3d';App.p.dimensao='3d'")
    page.get_by_role("button",name="Jogar rascunho válido").click()
    page.locator("#teste-canvas").focus();page.keyboard.down("w")
    page.wait_for_function("game.estado.fim?.venceu === true",timeout=5000)
    page.keyboard.up("w")
    assert page.evaluate("game.estado.moedas")==1 and page.evaluate("resultados.length")==1
    page.evaluate("game.parar()")
    t=page.evaluate("game.estado.t");page.wait_for_timeout(200)
    assert page.evaluate("game.estado.t")==t and not errors,errors
    print("PASS",page.evaluate("game.estado.fim"))
    browser.close()
