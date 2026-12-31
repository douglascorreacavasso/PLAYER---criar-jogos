"""Browser real: complete both stages and epilogue, reload and inspect ledger."""
from pathlib import Path
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from threading import Thread
from playwright.sync_api import sync_playwright
import os

web=Path(__file__).resolve().parents[1]/'web'
server=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=str(web)))
Thread(target=server.serve_forever,daemon=True).start()
base=f'http://127.0.0.1:{server.server_address[1]}/campanhas.html'
try:
    with sync_playwright() as pw:
        binary=os.getenv('PLAYER_CHROMIUM')
        browser=pw.chromium.launch(headless=True,**({'executable_path':binary} if binary else {}))
        for mobile in (False, True):
            page=browser.new_page(viewport={'width':390,'height':844} if mobile else {'width':1140,'height':820},has_touch=mobile)
            errors=[]
            page.on('pageerror',lambda error: errors.append(str(error)))
            page.goto(base+'#WEB-030/0')
            assert '0 / 675' in page.inner_text('#progress')
            def press(locator):
                return locator.tap() if mobile else locator.click()
            for _ in range(2):
                press(page.locator('#options button').first)
                seven=page.locator('#board button').filter(has_text='7').first
                for _ in range(3):press(seven)
                assert page.locator('#options button').count()==2
            press(page.locator('#options button').first)
            assert 'Epílogo' in page.inner_text('#meta')
            assert '1 / 675' in page.inner_text('#progress')
            assert 'Melhor saldo' in page.inner_text('#record')
            assert '✓' in page.locator('#modes button').first.inner_text()
            assert page.evaluate('document.body.scrollWidth<=innerWidth')
            page.reload()
            assert '1 / 675' in page.inner_text('#progress')
            assert 'Melhor saldo' in page.inner_text('#record')
            press(page.locator('#modes button').nth(1))
            page.wait_for_function("document.querySelector('#record').textContent.includes('ainda não')")
            assert '1 / 675' in page.inner_text('#progress')
            assert 'ainda não' in page.inner_text('#record')
            assert not errors,errors
            page.close()
        browser.close()
    print('Desktop + toque: epílogo real, contador único, persistência e isolamento de rotas OK')
finally:
    server.shutdown()
