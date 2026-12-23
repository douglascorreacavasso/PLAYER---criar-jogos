"""PLAYER design laboratory smoke on local web tree. Requires Playwright + Chromium."""
import argparse, json, threading, http.server, functools, pathlib, tempfile, base64, os
from playwright.sync_api import sync_playwright, expect
ROOT=pathlib.Path(__file__).resolve().parents[1]/'web'
class Handler(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
def test(proof=None):
    server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Handler,directory=str(ROOT)))
    threading.Thread(target=server.serve_forever,daemon=True).start();url='http://127.0.0.1:'+str(server.server_port)
    errors=[];bad=[];checks=[]
    def check(name,v):
        assert v,name
        checks.append(name);print('PASS',name,flush=True)
    try:
        with sync_playwright() as p:
            browser=p.chromium.launch(executable_path=os.environ.get('PLAYER_BROWSER','/usr/bin/chromium'),headless=True)
            page=browser.new_page(viewport={'width':1440,'height':900},accept_downloads=True)
            page.on('pageerror',lambda error:errors.append(str(error)));page.on('response',lambda r:bad.append((r.status,r.url)) if r.status>=400 else None)
            page.goto(url+'/player-rip42/#10',wait_until='load');page.locator('.operate-toggle').click()
            lab=page.locator('.design-lab')
            msg=lab.locator('output')
            lab.get_by_role('button',name='Testar e aprender receita').click()
            check('recusa sem componente e autorização','autoriz' in msg.inner_text().lower() or 'componente' in msg.inner_text().lower())
            lab.get_by_role('button',name='Carregar exemplo próprio de aprendizagem').click()
            lab.get_by_role('button',name='Testar e aprender receita').click()
            check('receita autoral comprovada',lab.locator('.design-result').inner_text().startswith('RECEITA COMPROVADA'))
            check('benchmark 141→144 rótulos','141/144 → 144/144' in lab.locator('.design-result').inner_text())
            if proof:
                proof.mkdir(parents=True,exist_ok=True); page.screenshot(path=str(proof/'design-lab-browser.png'),full_page=True)
            with page.expect_download() as d:
                lab.get_by_role('button',name='Baixar receita comprovada').click()
            recipe=d.value.path().read_text(encoding='utf-8')
            check('receita exportada JSON',json.loads(recipe)['rule']['count']==4)
            lab.get_by_role('button',name='Aplicar receita comprovada ao rascunho atual').click()
            check('aplicado ao rascunho','aplicadas' in msg.inner_text())
            lab.get_by_role('button',name='Ir à Mesa 2D').click()
            page.locator('.operate-toggle').click()
            check('Mesa 2D recebe quatro moedas',page.get_by_label('Grade 24 por 6').input_value().count('o')==4)
            page.evaluate("location.hash='#22'")
            page.locator('.operate-toggle').click()
            with page.expect_download() as d:
                page.get_by_role('button',name='Baixar checkpoint').click()
            checkpoint=json.loads(d.value.path().read_text(encoding='utf-8'))
            check('checkpoint guarda regras',checkpoint['data']['rules']['meta']=={'tipo':'moedas','n':4})
            page.evaluate("location.hash='#23'")
            page.locator('.operate-toggle').click()
            with page.expect_download() as d:
                page.get_by_role('button',name='Exportar jogo 2D HTML').click()
            html=d.value.path().read_text(encoding='utf-8')
            check('HTML nativo exporta regra','"tipo":"moedas","n":4' in html)
            with tempfile.TemporaryDirectory() as tmp:
                out=pathlib.Path(tmp)/'jogo.html';out.write_text(html,encoding='utf-8')
                e=browser.new_page();e.on('pageerror',lambda err:errors.append(str(err)))
                e.goto(out.as_uri());e.locator('#play-start').click()
                check('HTML exportado abre motor real',e.evaluate("window.PLAYER_GAME.regras.meta.n===4"))
                e.keyboard.down('ArrowRight')
                e.wait_for_timeout(2500)
                e.keyboard.up('ArrowRight')
                check('HTML exportado vence por quatro moedas',e.evaluate("window.PLAYER_GAME.estado.fim?.venceu===true && window.PLAYER_GAME.estado.moedas===4"))
                e.close()
            page.evaluate("location.hash='#10'")
            page.locator('.operate-toggle').click()
            lab=page.locator('.design-lab')
            ref={'schema':'player.design.reference/1','title':'Outra referência autoral','permission':'autoral','grid':checkpoint['data']['grid']}
            lab.get_by_label('Tenho direito de usar esta referência').select_option('autoral')
            lab.get_by_label('JSON de referência local').set_input_files({'name':'ref.json','mimeType':'application/json','buffer':json.dumps(ref).encode()})
            lab.get_by_role('button',name='Carregar referência JSON autorizada').click()
            expect(lab.locator('output')).to_contain_text('carregada',timeout=5000)
            check('importação JSON autorizada','carregada' in lab.locator('output').inner_text())
            lab.get_by_label('Importar receita revisada JSON').set_input_files({'name':'recipe.json','mimeType':'application/json','buffer':recipe.encode()})
            lab.get_by_role('button',name='Reabrir receita autorizada').click()
            expect(lab.locator('output')).to_contain_text('sem execução',timeout=5000)
            check('receita reaberta sem execução','sem execução' in lab.locator('output').inner_text())
            for i in range(1,43):
                page.evaluate('(i)=>location.hash="#"+i',i)
                page.locator('.screen-label strong').wait_for()
                page.wait_for_function('(i)=>document.querySelector(".screen-label strong").textContent.startsWith(String(i).padStart(2,"0")+".")',arg=i)
                assert page.locator('.operate-toggle').count()==1,(i,'toggle ausente')
                if i in [10,13,14,15,16]:
                    assert page.locator('.design-lab').count()==1,i
            check('42/42 rotas e gavetas, 5 encaixes de design',True)
            check('nenhum erro JS',not errors)
            check('nenhum HTTP 400/500',not bad)
            browser.close()
    finally:server.shutdown()
    print(json.dumps({'checks':checks,'pass':len(checks),'pageerrors':errors,'http_errors':bad},ensure_ascii=False))
if __name__=='__main__':
    parser=argparse.ArgumentParser();parser.add_argument('--proof',type=pathlib.Path);args=parser.parse_args();test(args.proof)
