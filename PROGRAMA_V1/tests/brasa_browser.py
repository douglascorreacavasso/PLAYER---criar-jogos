from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[2]
web=root/'PROGRAMA_V1/web'
out=root/'evidencias/brasa'
out.mkdir(exist_ok=True)
with sync_playwright() as p:
    b=p.chromium.launch(channel='msedge',headless=True,args=['--enable-unsafe-swiftshader'])
    errors=[]
    page=b.new_page(viewport=dict(width=1120,height=800))
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
    page.set_default_timeout(14000)
    page.goto((web/'inspirados.html').as_uri())
    page.wait_for_timeout(550)
    page.screenshot(path=str(out/'rosacea.png'))
    for i in range(3):
        for j in range(2*i+2):
            page.locator('canvas').press('ArrowRight')
            page.locator('canvas').press('Space')
        page.wait_for_selector('#message:visible')
        if i<2:page.click('#next')
    page.click('#arena')
    page.wait_for_timeout(400)
    page.keyboard.down('ArrowRight')
    page.wait_for_timeout(560)
    page.keyboard.up('ArrowRight')
    page.screenshot(path=str(out/'vigilia.png'))
    assert 'Resgates' in page.inner_text('#hud')
    page.goto((web/'cain_atlas.html').as_uri())
    page.wait_for_function("document.querySelector('#hud').textContent.includes('Vida')")
    page.locator('#stage').screenshot(path=str(out/'fogueira.png'))
    for key in ['water','ice']:
        page.click('#restart')
        page.click('#'+key)
        page.wait_for_function("document.querySelector('#hint').textContent.includes('apagada')")
        print(key,page.inner_text('#hint'))
        if key=='water':page.locator('#stage').screenshot(path=str(out/'vapor.png'))
    mobile=b.new_page(viewport=dict(width=812,height=375),has_touch=True)
    mobile.on('pageerror',lambda e:errors.append(str(e)))
    mobile.goto((web/'inspirados.html').as_uri())
    mobile.wait_for_timeout(500)
    box=mobile.locator('canvas').bounding_box()
    mobile.touchscreen.tap(box['x']+box['width']/2,box['y']+box['height']/2)
    mobile.wait_for_function("document.querySelector('#hud').textContent.includes('Giros 1')",timeout=5000)
    mobile.tap('#arena')
    mobile.tap('#jump')
    mobile.wait_for_function("document.querySelector('#hud').textContent.includes(' s')",timeout=5000)
    assert not errors,errors
    print('Edge, teclado, toque simulado e transições verificados')
    b.close()
