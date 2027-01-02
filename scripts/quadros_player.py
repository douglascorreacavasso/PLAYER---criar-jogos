"""Captura dos quadros iniciais jogáveis para a bancada dos três pilares."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import json
root=Path(__file__).resolve().parents[1]
web=root/'PROGRAMA_V1/web'
out=web/'atlas_local/quadro'
out.mkdir(exist_ok=True)
with sync_playwright() as p:
    browser=p.chromium.launch(channel='msedge',headless=True,args=['--enable-unsafe-swiftshader'])
    page=browser.new_page(viewport={'width':1080,'height':780})
    page.set_default_timeout(8000)
    for ref,item in json.loads((root/'experiencias/atlas_r7.json').read_bytes()).items():
        for i,game in enumerate(item['prototipos']):
            if ref=='WEB-019':url='nascentes.html#'+ref+'/'+str(i);selector='#map'
            elif ref=='WEB-018':url='neblina.html#'+ref+'/'+str(i);selector='#map'
            elif ref=='WEB-048':url='barcas.html#'+ref+'/'+str(i);selector='#map'
            elif ref=='WEB-017':url='bruma.html#'+ref+'/'+str(i);selector='#stage'
            elif ref=='WEB-016':url='oficina16.html#'+ref+'/'+str(i);selector='#sea'
            elif ref=='WEB-015':url='safra.html#'+ref+'/'+str(i);selector='#stage'
            elif ref=='WEB-014':url='alameda.html#'+ref+'/'+str(i);selector='#stage'
            elif ref in ('WEB-013','WEB-047','WEB-050'):url={'WEB-013':'jade13','WEB-047':'grifos47','WEB-050':'cobre50'}[ref]+'.html#'+ref+'/'+str(i);selector='#stage'
            elif ref=='WEB-012':url='facho.html#'+ref+'/'+str(i);selector='#stage'
            elif ref=='WEB-011':url='estuario.html#'+ref+'/'+str(i);selector='#stage'
            elif ref=='WEB-051':url='vale.html#'+ref+'/'+str(i);selector='#stage'
            elif ref=='WEB-010':url='vigilia.html#'+ref+'/'+str(i);selector='#stage'
            elif ref=='WEB-009':url='orla.html#'+ref+'/'+str(i);selector='#stage'
            elif ref=='WEB-008':url='sal.html#'+ref+'/'+str(i);selector='#stage'
            elif ref=='WEB-053':url='margens.html#'+ref+'/'+str(i);selector='#stage'
            elif ref=='WEB-007':url='ramal.html#'+ref+'/'+str(i);selector='#stage'
            elif ref=='WEB-006':url='mare.html#'+ref+'/'+str(i);selector='#art'
            elif ref=='WEB-005':url='ilha.html#'+ref+'/'+str(i);selector='#scene'
            elif ref=='WEB-004':url='asa.html#'+ref+'/'+str(i);selector='#flight'
            elif ref=='WEB-003':url='farol.html#'+ref+'/'+str(i);selector='#sea'
            elif ref in ('WEB-001','WEB-002'):url='cais.html#'+ref+'/'+str(i);selector='#view'
            elif '01.02'<=ref<='01.08' or '02.01'<=ref<='02.08':url='ferro.html#'+ref+'/'+str(i);selector='#view'
            elif ref.startswith('07.'):url='casas.html#'+ref+'/'+str(i);selector='#view'
            elif ref.startswith('06.'):url='retorno.html#'+ref+'/'+str(i);selector='#stage'
            elif ref.startswith('05.'):url='cronicas.html#'+ref+'/'+str(i);selector='figure'
            elif ref.startswith('04.'):url='veu.html#'+ref+'/'+str(i);selector='canvas'
            elif ref.startswith('03.'):url='mares.html#'+ref+'/'+str(i);selector='canvas'
            elif ref=='01.01':url='inspirados.html#'+['rosacea','vigilia'][i];selector='canvas'
            elif ref in ('CARD-012','NEW-001'):url='atlas_r7.html#'+str(i+(3 if ref=='NEW-001' else 0));selector='#field'
            else:url='enigmas.html#'+ref+'/'+str(i);selector='#board'
            file,anchor=url.split('#')
            page.goto('about:blank')
            page.goto((web/file).as_uri()+'#'+anchor)
            page.wait_for_timeout(150)
            page.locator(selector).screenshot(path=str(out/(ref+'-'+str(i)+'.png')))
    browser.close()
