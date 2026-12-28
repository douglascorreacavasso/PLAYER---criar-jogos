"""Exercise actual candidate browser entry point through source server with synthetic isolated data."""
from pathlib import Path
import hashlib,json,os,re,sys,threading,time
import psutil
root=Path(__file__).resolve().parents[2]
app=root/'PROGRAMA_V1'
data=root/'browser-data-r3'
assert root.drive.upper()=='E:' and data.is_relative_to(root)
os.environ.update(PLAYER_DATA_DIR=str(data),TEMP=str(root/'browser-tmp'),TMP=str(root/'browser-tmp'),PYTHONDONTWRITEBYTECODE='1')
(root/'browser-tmp').mkdir(exist_ok=True)
for _ in range(36):
    if psutil.virtual_memory().available/2**30 >= 10.5 and psutil.cpu_percent(.5)<45:
        time.sleep(1)
        if psutil.virtual_memory().available/2**30 >=10.5 and psutil.cpu_percent(.5)<45:
            break
    time.sleep(4)
else:
    print('WAITING_RESOURCES: no browser started; source and HTTP tests remain valid.');sys.exit(75)
from playwright.sync_api import sync_playwright
sys.path.insert(0,str(app))
import servidor as server
server.garantir()
srv=server.ThreadingHTTPServer(('127.0.0.1',0),server.Tratador)
thread=threading.Thread(target=srv.serve_forever,daemon=True);thread.start()
url=f'http://127.0.0.1:{srv.server_port}'
checks=[];errors=[];external=[];responses=[]
def check(name,condition):
    if psutil.virtual_memory().available/2**30 < 9:
        raise RuntimeError('GUARD_RAM: Closing QA only')
    assert condition,name
    checks.append(name);print('PASS '+name,flush=True)
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
proof=root/'proof';proof.mkdir(exist_ok=True)
ctx=None
try:
    with sync_playwright() as p:
        ctx=p.chromium.launch_persistent_context(str(root/'browser-edge-profile-r3'),executable_path=r'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe',headless=True,viewport={'width':1440,'height':960},downloads_path=str(root/'browser-tmp'),args=['--disable-extensions','--disable-sync','--disable-background-networking','--disable-component-update','--no-first-run','--disable-default-apps','--disk-cache-dir='+str(root/'browser-edge-cache-r3')])
        try:
            page=ctx.pages[0]
            page.on('pageerror',lambda e:errors.append(str(e)))
            page.on('response',lambda r:responses.append([r.status,r.url.replace(url,'')]))
            def route(r):
                if r.request.url.startswith(url+'/'):r.continue_()
                elif r.request.url.startswith(('data:','blob:','about:')):r.continue_()
                else:external.append(r.request.url);r.abort()
            ctx.route('**/*',route)
            page.goto(url+'/',wait_until='domcontentloaded',timeout=15000)
            page.locator('#hist-texto').wait_for(state='visible',timeout=20000)
            page.locator('#hist-texto').fill('Uma aventura para explorar caminhos e abrir portas.')
            page.locator('#hist-perfis').click()
            page.wait_for_function("document.querySelector('#gp-status').textContent.includes('Catálogo carregado')",timeout=5000)
            check('entry/history transferred',page.locator('#gp-story').input_value().startswith('Uma aventura'))
            check('14 actual presets and genre suggestion',page.locator('[data-gp-pick]').count()==14 and page.locator('#gp-base').input_value()=='aventura')
            page.locator('#gp-base').select_option('plataforma')
            page.locator('[data-gp-pick="cozy"]').check()
            page.locator('[data-gp-pick="precisao"]').check()
            page.locator('[data-gp-weight="cozy"]').fill('75');page.locator('[data-gp-weight="cozy"]').press('Tab')
            page.locator('[data-gp-weight="precisao"]').fill('25');page.locator('[data-gp-weight="precisao"]').press('Tab')
            check('multi setup and real effects',page.locator('#gp-preview').inner_text().find('Ritmo 34%')>=0 and not page.locator('#gp-create').is_disabled())
            page.locator('[data-gp-priority="precisao"]').fill('1');page.locator('[data-gp-priority="precisao"]').press('Tab')
            check('priority collision blocks create',page.locator('#gp-create').is_disabled())
            page.locator('[data-gp-priority="precisao"]').fill('2');page.locator('[data-gp-priority="precisao"]').press('Tab')
            check('resolved priority permits create',not page.locator('#gp-create').is_disabled())
            page.locator('#gp-mode').select_option('single')
            check('single profile mode',page.locator('#gp-selected .gp-selection').count()==1)
            page.locator('#gp-mode').select_option('multi')
            page.locator('[data-gp-pick="precisao"]').check()
            page.locator('[data-gp-weight="precisao"]').fill('25');page.locator('[data-gp-weight="precisao"]').press('Tab')
            page.locator('#gp-new').click()
            page.locator('#gp-edit-name').fill('Perfil QA próprio')
            page.locator('#gp-edit-desc').fill('Criado pela interface real para conferir a revisão e a persistência.')
            page.locator('[data-gp-edit-axis="desafio"]').fill('17');page.locator('[data-gp-edit-axis="desafio"]').press('Tab')
            page.locator('#gp-edit-save').click()
            page.wait_for_function("document.querySelector('#gp-status').textContent.includes('Perfil salvo permanentemente')",timeout=5000)
            check('custom created and persisted',page.locator('[data-gp-pick]').count()==15 and (data/'perfis_jogo_v1.json').is_file())
            custom_id=json.loads((data/'perfis_jogo_v1.json').read_text(encoding='utf8'))['perfis'][0]['id']
            page.locator('[data-gp-edit="'+custom_id+'"]').click()
            page.locator('#gp-edit-desc').fill('Segunda revisão preserva a primeira no backup.')
            page.locator('#gp-edit-save').click()
            page.wait_for_function("document.querySelector('#gp-status').textContent.includes('revisão 2')",timeout=5000)
            check('edit revision and backup',json.loads((data/'perfis_jogo_v1.json').read_text(encoding='utf8'))['perfis'][0]['revisao']==2 and (data/'perfis_jogo_v1.bak').is_file())
            page.locator('#gp-filter').fill('cozy')
            check('filter',page.locator('[data-gp-pick]').count()==1)
            page.locator('#gp-filter').fill('')
            page.locator('#gp-name').fill('Jogo diagnóstico de perfis')
            page.locator('#gp-seed').fill('77')
            page.evaluate('window.scrollTo(0,0)')
            page.locator('#gp-preview details').evaluate('(el)=>el.open=true')
            page.screenshot(path=str(proof/'PLAYER-PERFIS-R1-UI.png'),full_page=True)
            page.evaluate('window.scrollTo(0,0)')
            page.screenshot(path=str(proof/'PLAYER-PERFIS-R1-CATALOGO.png'))
            page.locator('#gp-create').click()
            page.wait_for_function("App.p?.perfisJogo?.selecao?.length===2",timeout=5000)
            snapshot=page.evaluate("({id:App.p.id,perfis:App.p.perfisJogo,regras:App.p.regras,fisica:App.p.fisica,fases:App.p.fases.length})")
            check('new project uses real rules',snapshot['regras']['vidas']==5 and snapshot['fisica']['vel']==202 and snapshot['fases']==2)
            page.locator('#bt-testar').click()
            page.locator('#teste-canvas').wait_for(state='visible',timeout=5000)
            check('actual 2D engine uses composed lives',page.evaluate("App.jogo.estado.vidas") == snapshot['regras']['vidas'])
            page.screenshot(path=str(proof/'PLAYER-PERFIS-R1-JOGAR.png'))
            page.locator('#teste-fechar').click()
            page.locator('#bt-salvar').click()
            page.wait_for_function("App.p?._rev>=1",timeout=5000)
            pid=snapshot['id'];path=data/'projetos/v2'/f'{pid}.json'
            saved=json.loads(path.read_text(encoding='utf8'))
            check('project snapshot persisted through real API',saved['perfisJogo']==snapshot['perfis'])
            page.reload(wait_until='domcontentloaded')
            page.locator('#bt-perfis_jogo').wait_for(timeout=5000)
            page.locator('#bt-perfis_jogo').click()
            page.wait_for_function("document.querySelector('#gp-status').textContent.includes('Catálogo carregado')",timeout=5000)
            check('catalog reload persists revision',page.locator('[data-gp-pick]').count()==15)
            page.locator('#gp-saved-filter').select_option('cozy')
            page.locator('#gp-saved-list').get_by_text('Jogo diagnóstico de perfis').wait_for(timeout=5000)
            check('project filtered by profile',page.locator('#gp-saved-list .gp-card').count()==1)
            page.screenshot(path=str(proof/'PLAYER-PERFIS-R1-BIBLIOTECA.png'))
            page.locator('#gp-saved-list').get_by_role('button',name='Abrir',exact=True).click()
            page.wait_for_function("App.p?.id==="+json.dumps(pid),timeout=5000)
            check('reopened identical snapshot',page.evaluate("App.p.perfisJogo")==snapshot['perfis'])
            check('zero page errors',not errors)
            print('External requests blocked by QA route:',json.dumps(external),flush=True)
            check('no remote HTTP responses',not [r for r in responses if r[1].startswith(('http://','https://'))])
            (proof/'PROOF-BROWSER-R1.json').write_text(json.dumps({'status':'PASS','checks':checks,'pageErrors':errors,'external':external,'responses':responses,'projectSnapshot':snapshot,'files':{p.name:sha(p) for p in proof.glob('*.png')},'sourceEntry':'/index.html via real candidate HTTP + Edge headless','scope':'synthetic data, not installed native launcher'},ensure_ascii=False,indent=2),encoding='utf8')
        except Exception as exc:
            (proof/'PROOF-BROWSER-FAILED-R3.json').write_text(json.dumps({'status':'FAIL','checks':checks,'pageErrors':errors,'external':external,'responses':responses,'error':str(exc),'pageUrl':page.url,'pageText':page.locator('body').inner_text(timeout=3000)[:3000]},ensure_ascii=False,indent=2),encoding='utf8')
            page.screenshot(path=str(proof/'PLAYER-PERFIS-R1-FAILED-R3.png'))
            raise
        finally:ctx.close()
finally:
    srv.shutdown();srv.server_close();thread.join(2)

