"""Real Chromium playthrough; no app manipulation through internal state."""
from pathlib import Path
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from threading import Thread
from playwright.sync_api import sync_playwright, expect
root=Path(__file__).resolve().parents[1]/"web"
httpd=ThreadingHTTPServer(("127.0.0.1",0),partial(SimpleHTTPRequestHandler,directory=str(root)))
Thread(target=httpd.serve_forever,daemon=True).start()
url=f"http://127.0.0.1:{httpd.server_port}/atlas_lote_r6.html"
with sync_playwright() as p:
    browser=p.chromium.launch()
    page=browser.new_page()
    errors=[]
    page.on("pageerror",lambda e: errors.append(str(e)))
    def game(id):
        page.goto(url+"#"+id)
        page.locator("#restart").click()
        expect(page.locator("#status")).to_have_attribute("data-state","playing")
    def outcome(status):
        expect(page.locator("#status")).to_have_attribute("data-state",status)
    game("WEB-052")
    page.locator("h2").click()
    page.keyboard.press("ArrowRight")
    expect(page.locator('[data-pos="5,3"]')).to_have_text("◆")
    page.reload()
    expect(page.locator('[data-pos="5,3"]')).to_have_text("◆")
    for direction in ["down","right","right","right"]:
        page.locator(f'[data-move="{direction}"]').click()
    outcome("won")
    page.locator("#undo").click()
    outcome("playing")
    page.locator('[data-move="right"]').click()
    outcome("won")
    page.locator("#restart").click()
    for i in range(18):
        page.locator(f'[data-move="{"down" if i%2 else "up"}"]').click()
    outcome("lost")
    game("NEW-038")
    for i,m in enumerate([1,2,1,3,1]):
        page.locator(f'[data-span="{i}"]').select_option(str(m))
    page.reload()
    expect(page.locator('[data-span="3"]')).to_have_value("3")
    page.locator('[data-action="test"]').click()
    outcome("won")
    page.locator("#restart").click()
    page.locator('[data-action="test"]').click()
    outcome("lost")
    game("CARD-018")
    for i in range(4):
        hint=page.locator("#board .tile span[role=img]").get_attribute("aria-label")
        page.locator('[data-clue="0"]').click()
        expect(page.locator("#board h3")).to_have_text("Turno do operador")
        assert page.locator("#board .tile span[role=img]").count()==0
        page.get_by_role("button",name=hint,exact=True).click()
    outcome("won")
    page.reload()
    outcome("won")
    page.locator("#restart").click()
    for i in range(4):
        hint=page.locator("#board .tile span[role=img]").get_attribute("aria-label")
        page.locator('[data-clue="1"]').click()
        wrong=next(x for x in page.locator("[data-pick]").all() if x.get_attribute("aria-label")!=hint)
        wrong.click()
    outcome("lost")
    game("CARD-021")
    for i in range(3):
        expected=", ".join(page.locator("#board .gallery [role=img]").evaluate_all("(els)=>els.map(e=>e.getAttribute('aria-label'))"))
        page.locator('[data-action="hide"]').click()
        page.get_by_role("button",name=expected,exact=True).click()
    outcome("won")
    page.locator("#next").click()
    for i in range(2):
        expected=", ".join(page.locator("#board .gallery [role=img]").evaluate_all("(els)=>els.map(e=>e.getAttribute('aria-label'))"))
        page.locator('[data-action="hide"]').click()
        next(x for x in page.locator("[data-pick]").all() if x.get_attribute("aria-label")!=expected).click()
    outcome("lost")
    page.reload()
    outcome("lost")
    page.locator("#nav [data-game='WEB-052']").click()
    outcome("lost")
    assert not errors, errors
    browser.close()
httpd.shutdown()
print("4 jogos Chromium: 4 vitórias, 4 derrotas, teclado/mouse, reload, desfazer, partida nova, saves isolados; sem pageerror.")
