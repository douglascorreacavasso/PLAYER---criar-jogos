from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[2]
web=root/'PROGRAMA_V1/web'
out=root/'evidencias/campanhas'
out.mkdir(exist_ok=True)
with sync_playwright() as p:
    b=p.chromium.launch(channel='msedge',headless=True)
    for mobile in [False,True]:
        page=b.new_page(viewport=dict(width=390,height=844) if mobile else dict(width=1140,height=820),has_touch=mobile)
        errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.set_default_timeout(3000)
        def press(loc):
            if mobile:loc.tap()
            else:loc.click()
        page.goto((web/'campanhas.html').as_uri()+'#01.01/0')
        press(page.locator('#options button').first)
        assert page.evaluate('document.body.scrollWidth<=innerWidth')
        page.screenshot(path=str(out/('toque.png' if mobile else 'guarda.png')),full_page=True)
        page.goto((web/'campanhas.html').as_uri()+'#WEB-030/0')
        page.wait_for_function("document.querySelector('#genre').textContent.includes('WEB-030')")
        for stage in range(2):
            press(page.locator('#options button').nth(int(mobile)))
            seven=page.locator('#board button').filter(has_text='7').first
            press(seven)
            press(page.locator('#undo'))
            for _ in range(3):press(seven)
            assert page.locator('#options button').count()==2
        press(page.locator('#options button').nth(int(mobile)))
        assert 'Epílogo' in page.inner_text('#meta')
        print(page.inner_text('#story'))
        assert not errors,errors
    b.close()
