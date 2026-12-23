"""Prova cumulativa de passagem Design → Mobile real (somente loopback)."""
import argparse, os, pathlib, json, threading, http.server, functools, re, tempfile
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright, expect
ROOT=pathlib.Path(__file__).resolve().parents[1]/'web'
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a):pass
def run(out):
    out.mkdir(parents=True,exist_ok=True)
    srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(ROOT)))
    threading.Thread(target=srv.serve_forever,daemon=True).start()
    url='http://127.0.0.1:'+str(srv.server_port)
    errors=[];requests=[];checks=[]
    def check(name,condition):
        checks.append({'name':name,'ok':bool(condition)})
        assert condition,name
        print('PASS',name,flush=True)
    try:
        with sync_playwright() as p:
            b=p.chromium.launch(headless=True,executable_path=os.environ.get('PLAYER_BROWSER','/usr/bin/chromium'))
            context=b.new_context(viewport={'width':1380,'height':920},has_touch=True,accept_downloads=True)
            page=context.new_page()
            def monitor(page):
                page.on('pageerror',lambda e:errors.append(str(e)))
                page.on('request',lambda r:requests.append(r.url) if not r.url.startswith((url,'data:','file:','blob:')) else None)
            monitor(page)
            page.goto(url+'/player-rip42/#10');page.locator('.operate-toggle').click()
            lab=page.locator('.design-lab')
            lab.get_by_role('button',name='Carregar exemplo próprio de aprendizagem').click()
            lab.get_by_role('button',name='Testar e aprender receita').click()
            check('Design aprendeu receita',lab.locator('.design-result').inner_text().startswith('RECEITA COMPROVADA'))
            lab.get_by_role('button',name='Aplicar receita comprovada ao rascunho atual').click()
            check('Design aplica grade e regras','aplicadas' in lab.locator('output').inner_text())
            page.evaluate("location.hash='#39'");page.locator('.screen-39').wait_for();page.locator('.operate-toggle').click()
            page.get_by_role('link',name='Abrir bancada Celular 3D').click();page.wait_for_url('**/mobile-lab/index.html')
            check('Mobile recebeu rascunho real','Rascunho do PLAYER carregado' in page.locator('#status').inner_text())
            page.locator('#start').click();expect(page.locator('#status')).to_contain_text('Jogando')
            check('Mobile executa projeto Design real','Jogando' in page.locator('#status').inner_text())
            box=page.locator('#touch [data-key=dir]').bounding_box();sess=context.new_cdp_session(page)
            sess.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':box['x']+box['width']/2,'y':box['y']+box['height']/2}]})
            try:expect(page.locator('#status')).to_contain_text('pegou as moedas',timeout=15000)
            finally:sess.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
            check('Toque vence pela meta Design, não chegada','pegou as moedas' in page.locator('#status').inner_text())
            page.screenshot(path=str(out/'cumulativa-celular.png'),full_page=True)
            page.locator('#stop').click()
            with page.expect_download() as d:page.locator('#export').click()
            html=d.value.path().read_text(encoding='utf-8')
            check('HTML exportado conserva meta de quatro moedas','"tipo":"moedas","n":4' in html)
            with tempfile.TemporaryDirectory() as tmp:
                path=pathlib.Path(tmp)/'cumulativa-game.html';path.write_text(html,encoding='utf-8')
                g=context.new_page();monitor(g);g.goto(path.as_uri());g.locator('#play-start').click()
                check('Motor exportado recebe regra',g.evaluate('window.PLAYER_GAME.regras.meta.n===4'))
                g.keyboard.down('ArrowRight')
                try:expect(g.locator('#play-status')).to_contain_text('pegou as moedas',timeout=15000)
                finally:g.keyboard.up('ArrowRight')
                check('HTML offline vence e coleta quatro',g.evaluate('window.PLAYER_GAME.estado.fim?.venceu===true&&window.PLAYER_GAME.estado.moedas===4'));g.close()
            page.goto(url+'/player-rip42/#29');page.locator('.operate-toggle').click()
            check('Entrada alternativa #29 preservada',page.get_by_role('link',name='Abrir bancada Celular 3D').is_visible())
            for i in range(1,43):
                page.evaluate('(i)=>location.hash="#"+i',i)
                page.wait_for_function('(i)=>document.querySelector(".screen-label strong").textContent.startsWith(String(i).padStart(2,"0")+".")',arg=i)
                assert page.locator('.operate-toggle').count()==1
                if i in [10,13,14,15,16]:assert page.locator('.design-lab').count()==1
            check('42/42 rotas operáveis mantidas',True)
            check('nenhuma exceção JS',errors==[])
            checks.append({'name':'zero requisições externas','ok':not requests})
            print('GATE REDE',not requests)
            b.close()
    finally:
        srv.shutdown();srv.server_close()
        result={'checks':checks,'passed':sum(x['ok'] for x in checks),'total':len(checks),'errors':errors,'externalOrigins':sorted(set(urlsplit(x).hostname or 'other' for x in requests)),'androidExecuted':False}
        (out/'cumulative-browser-result.json').write_text(json.dumps(result,ensure_ascii=False,indent=2),encoding='utf-8')
        print(json.dumps(result,ensure_ascii=False),flush=True)
if __name__=='__main__':
    a=argparse.ArgumentParser();a.add_argument('out',type=pathlib.Path);run(a.parse_args().out)
