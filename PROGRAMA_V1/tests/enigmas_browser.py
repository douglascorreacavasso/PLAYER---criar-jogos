from playwright.sync_api import sync_playwright
from pathlib import Path
import tempfile
root=Path(__file__).resolve().parents[1]
pagefile=(root/'web/enigmas.html').as_uri()
with sync_playwright() as p:
    b=p.chromium.launch(channel="msedge",headless=True)
    for mobile in [False,True]:
        page=b.new_page(viewport={'width':812,'height':375} if mobile else {'width':1130,'height':810},has_touch=mobile)
        page.set_default_timeout(3500)
        errors=[]
        page.on('pageerror',lambda exc:errors.append(str(exc)))
        for key in ['NEW-031','NEW-032','NEW-033','NEW-027','CARD-004']:
            for mode in range(3):
                page.goto(pagefile+'#'+key+'/'+str(mode))
                page.wait_for_function('x=>document.querySelector("#id").textContent.includes(x[0])&&document.querySelector("#mode").value===x[1]',arg=[key,str(mode)])
                assert page.evaluate('document.body.scrollWidth<=innerWidth'),key
                if mode==0:page.screenshot(path=tempfile.gettempdir()+'/game'+key+str(mobile)+'.png')
                def click(css):
                    item=page.locator(css).first
                    if mobile:item.tap()
                    else:item.click()
                if key=='NEW-031':
                    click('#board .own')
                    click('#tools button:last-child')
                elif key=='NEW-032':click('#board button')
                elif key=='NEW-033':click('#tools button:nth-child(2)')
                elif key=='NEW-027':
                    click('#board button')
                    click('#board button:nth-child(5)')
                else:click('#board button.stock')
                if page.locator('#undo').is_enabled():click('#undo')
                click('#next')
                click('#reset')
        assert not errors,errors
        print('Tela',page.viewport_size,'15 modos OK')
    b.close()
