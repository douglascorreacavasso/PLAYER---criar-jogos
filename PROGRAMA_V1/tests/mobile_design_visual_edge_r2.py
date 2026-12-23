"""PLAYER Mobile3D cross proof with real installed Edge. No APK execution."""
import argparse, hashlib, json, os, pathlib, re, sys, threading, time, urllib.parse, zipfile
from playwright.sync_api import sync_playwright,expect
root=pathlib.Path(os.environ['PLAYER_MOBILE_TEST_ROOT']).resolve()
app=pathlib.Path(__file__).resolve().parents[1]
assert root.drive.upper()=='E:' and app.is_relative_to(root)
for k in ('TEMP','TMP'):assert pathlib.Path(os.environ[k]).resolve().is_relative_to(root)
env_data=root/'isolated-data';os.environ['PLAYER_DATA_DIR']=str(env_data)
sys.path.insert(0,str(app))
import servidor
servidor.garantir()
edge=pathlib.Path(r'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe')
assert edge.is_file()
proof=root/'proof';proof.mkdir(exist_ok=True)
checks=[];errors=[];console=[];network=[];pages=[];http_errors=[];requests=[]
def check(name,result):
    assert result,name
    checks.append(name);print('PASS',name,flush=True)
def snapshot():
    return sorted((x.relative_to(env_data).as_posix(),hashlib.sha256(x.read_bytes()).hexdigest() if x.is_file() else None) for x in env_data.rglob('*'))
def title(x):return re.compile(re.escape(x))
def host(url):return urllib.parse.urlsplit(url).hostname or ''
def external(url):return urllib.parse.urlsplit(url).scheme in ('http','https','ws','wss') and host(url)!='127.0.0.1'
before=snapshot()
srv=servidor.ThreadingHTTPServer(('127.0.0.1',0),servidor.Tratador)
thr=threading.Thread(target=srv.serve_forever,daemon=True);thr.start();url=f'http://127.0.0.1:{srv.server_port}'
try:
    with sync_playwright() as p:
        b=p.chromium.launch_persistent_context(str(root/'edge-profile'),executable_path=str(edge),headless=True,viewport={'width':1440,'height':960},has_touch=True,accept_downloads=True,downloads_path=str(root/'tmp'),args=['--disable-extensions','--disable-sync','--disable-background-networking','--disable-component-update','--no-first-run','--disable-default-apps','--disk-cache-dir='+str(root/'edge-cache')])
        def monitor(page,label):
            sess=b.new_cdp_session(page);sess.send('Network.enable')
            def req(e):
                u=e['request']['url']
                if not external(u):return
                init=e.get('initiator') or {};stack=init.get('stack') or {}
                initiator_hosts=sorted(set(host(x.get('url','')) for x in stack.get('callFrames',[]) if host(x.get('url',''))))
                path=urllib.parse.urlsplit(u).path
                network.append({'page':label,'host':host(u),'resource':e.get('type'),'initiator':init.get('type'),'initiator_hosts':initiator_hosts,'path_tail':path.rsplit('/',1)[-1] if path.rsplit('/',1)[-1] in ('main.js','script.js','favicon.ico') else '(redacted)'})
            sess.on('Network.requestWillBeSent',req)
            page.on('pageerror',lambda e:errors.append({'page':label,'error':str(e)}))
            page.on('console',lambda m:console.append({'page':label,'type':m.type,'text':m.text}) if m.type in ('error','warning') else None)
            page.on('request',lambda r:requests.append({'page':label,'host':host(r.url),'resource':r.resource_type}) if external(r.url) else None)
            page.on('response',lambda r:http_errors.append({'page':label,'status':r.status,'host':host(r.url),'path':urllib.parse.urlsplit(r.url).path if host(r.url)=='127.0.0.1' else '(external)'}) if r.status>=400 else None)
            return sess
        def assess_doc(page,local_html,resp,label):
            raw=local_html.read_text(encoding='utf-8')
            actual=resp.text() if resp is not None else page.content()
            dom=page.content()
            injected=[host(el.get_attribute('src') or '') for el in page.locator('script[src]').all() if external(el.get_attribute('src') or '')]
            pages.append({'page':label,'origin_source_has_kaspersky':'kaspersky-labs.com' in raw.lower(),'received_html_has_kaspersky':'kaspersky-labs.com' in actual.lower(),'rendered_dom_has_kaspersky':'kaspersky-labs.com' in dom.lower(),'injected_script_hosts':sorted(set(injected))})
        try:
            pg=b.pages[0] if b.pages else b.new_page();sess=monitor(pg,'design/mobile')
            res=pg.goto(url+'/player-rip42/index.html#10',wait_until='load');assess_doc(pg,app/'web/player-rip42/index.html',res,'design')
            pg.locator('.operate-toggle').click();lab=pg.locator('.design-lab')
            lab.get_by_role('button',name='Carregar exemplo próprio de aprendizagem').click()
            target=['.'*24]*4+['.P.o...o..o..o....F.....','#'*24]
            assert all(len(x)==24 for x in target)
            lab.get_by_label('Grade observada (. # o P F ^)').fill('\n'.join(target))
            lab.get_by_label('Instâncias X,Y (uma por linha)').fill('3,4\n7,4\n13,4')
            lab.get_by_role('button',name='Testar e aprender receita').click()
            check('nova receita Design três posições diferentes',lab.locator('.design-result').inner_text().startswith('RECEITA COMPROVADA'))
            lab.get_by_role('button',name='Aplicar receita comprovada ao rascunho atual').click()
            check('rascunho aplicado','aplicadas' in lab.locator('output').inner_text())
            pg.evaluate("location.hash='#39'");pg.locator('.screen-39').wait_for();pg.locator('.operate-toggle').click()
            with pg.expect_navigation(wait_until='load') as nav:pg.get_by_role('link',name='Abrir bancada Celular 3D').click()
            assess_doc(pg,app/'web/mobile-lab/index.html',nav.value,'mobile')
            check('Design → Mobile recebeu rascunho','Rascunho do PLAYER carregado' in pg.locator('#status').inner_text())
            check('cinco perfis disponíveis',pg.locator('#preset option').count()==5)
            for v,px in [('1','1080 × 2400'),('2','720 × 1600'),('3','1170 × 2532'),('4','1600 × 2560'),('0','1080 × 2340')]:
                pg.locator('#preset').select_option(v);expect(pg.locator('#metrics')).to_contain_text(px)
                check('perfil '+v+' resolução',px in pg.locator('#metrics').inner_text())
            pg.locator('#side').click();check('vista lateral 90',pg.locator('#device').evaluate('(e)=>e.style.transform').endswith('rotateY(90deg)'))
            pg.locator('#back').click();check('vista traseira 180',pg.locator('#device').evaluate('(e)=>e.style.transform').endswith('rotateY(180deg)'))
            pg.locator('#device').screenshot(path=str(proof/'mobile-traseira.png'))
            pg.locator('#front').click()
            pg.locator('#preset').select_option('3');pg.locator('#orient').click()
            check('paisagem troca eixos e notch','2532 × 1170' in pg.locator('#metrics').inner_text() and pg.locator('#notch').evaluate('(e)=>e.style.left')=='0px')
            check('geometria virtual paisagem',pg.locator('#device').evaluate('(e)=>e.offsetWidth>e.offsetHeight'))
            pg.locator('#p-dpi').fill('0');pg.locator('#apply').click();check('DPI inválido recusado','DPI' in pg.locator('#error').inner_text())
            pg.locator('#p-dpi').fill('460');pg.locator('#apply').click()
            pg.locator('#sensor-x').fill('-27');pg.locator('#lux').fill('330');check('sensores virtuais atualizados','-27° X' in pg.locator('#sensor-readout').inner_text() and '330 lux' in pg.locator('#sensor-readout').inner_text())
            pg.locator('#power').click();pg.locator('#start').click();check('não inicia desligado','Ligue a tela' in pg.locator('#error').inner_text());pg.locator('#power').click()
            pg.locator('#start').click();expect(pg.locator('#status')).to_contain_text('Jogando')
            pg.locator('#orient').click();check('mudança de orientação interrompe jogo','Perfil alterado' in pg.locator('#status').inner_text())
            pg.locator('#orient').click();pg.locator('#start').click();expect(pg.locator('#status')).to_contain_text('Jogando')
            pg.locator('#scene').screenshot(path=str(proof/'mobile-paisagem-jogo.png'))
            def hold(page,ch,expected,timeout=15000):
                box=page.locator('#touch [data-key=dir]').bounding_box();assert box and box['width']>0 and box['height']>0
                ch.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':box['x']+box['width']/2,'y':box['y']+box['height']/2}]})
                try:expect(page.locator('#status')).to_contain_text(expected,timeout=timeout)
                finally:ch.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
            hold(pg,sess,'pegou as moedas')
            check('vitória real por quatro moedas da receita nova','pegou as moedas' in pg.locator('#status').inner_text())
            pg.locator('#scene').screenshot(path=str(proof/'mobile-vitoria-design.png'))
            pg.locator('#stop').click()
            with pg.expect_download() as d:pg.locator('#export').click()
            htmlpath=proof/'design-nova-export.html';d.value.save_as(str(htmlpath));html=htmlpath.read_text(encoding='utf-8')
            check('export HTML inclui nova meta e grade real','"tipo":"moedas","n":4' in html and target[4] in html)
            exp=b.new_page();es=monitor(exp,'html-export');r=exp.goto(htmlpath.as_uri(),wait_until='load')
            assess_doc(exp,htmlpath,r,'html-export')
            exp.locator('#play-start').click();exp.keyboard.down('ArrowRight')
            try:expect(exp.locator('#play-status')).to_contain_text('pegou as moedas',timeout=15000)
            finally:exp.keyboard.up('ArrowRight')
            check('HTML export offline vence com quatro moedas',exp.evaluate('window.PLAYER_GAME.estado.fim?.venceu===true&&window.PLAYER_GAME.estado.moedas===4'))
            exp.close()
            # Novo projeto próprio importado, com objetivo diferente: chegada.
            q={'nome':'Percurso autoral novo de chegada','dimensao':'2d','genero':'plataforma','tile':32,'faseAtual':0,'fases':[{'nome':'Travessia','mapa':['.'*24]*4+['.P...o...o....F.........','#'*24]}],'regras':{'vidas':3,'meta':{'tipo':'chegada','n':0},'tempo':0}}
            assert all(len(x)==24 for x in q['fases'][0]['mapa'])
            pg.locator('#project').set_input_files({'name':'percurso-proprio.json','mimeType':'application/json','buffer':json.dumps(q).encode()})
            expect(pg.locator('#status')).to_contain_text('Percurso autoral novo de chegada')
            pg.locator('#preset').select_option('2');pg.locator('#orient').click();pg.locator('#start').click()
            hold(pg,sess,'chegou')
            check('novo projeto importado vence por chegada','chegou' in pg.locator('#status').inner_text())
            pg.locator('#stop').click()
            with pg.expect_download() as d:pg.locator('#report').click()
            report=json.loads(d.value.path().read_text(encoding='utf-8'))
            check('telemetria não confunde Android',report['androidExecuted'] is False and report['observed']['touchPresses']>=2 and report['observed']['browserRafMedianMs']>0)
            # Indicative ZIP only; no executable package imported or executed.
            fake=proof/'fake-indicativo.apk'
            with zipfile.ZipFile(fake,'w') as z:z.writestr('AndroidManifest.xml','not a binary Android manifest');z.writestr('classes.dex',b'not executable')
            pg.locator('#apk-file').set_input_files(str(fake));expect(pg.locator('#apk-status')).to_contain_text('Estrutura ZIP indicativa')
            check('inspeção indicativa sem alegar validação APK','Não valida' in pg.locator('#apk-status').inner_text())
            with pg.expect_download() as dl:pg.locator('#apk-plan').click()
            plan=json.loads(dl.value.path().read_text(encoding='utf-8'));check('plano APK nunca alega execução',plan['executed'] is False and plan['apk']['executed'] is False)
            pg.goto(url+'/player-rip42/index.html#29',wait_until='load');pg.locator('.operate-toggle').click()
            check('entrada alternativa #29 preservada',pg.get_by_role('link',name='Abrir bancada Celular 3D').is_visible())
            for i in range(1,43):
                pg.evaluate('(i)=>location.hash="#"+i',i);pg.locator(f'.screen-{i}').wait_for()
                assert pg.locator('.operate-toggle').count()==1
                if i in [10,13,14,15,16]:assert pg.locator('.design-lab').count()==1
            check('42 rotas antigas preservadas',True)
            check('sem exceção JS de página',not errors)
        finally:b.close()
    check('nenhum arquivo de projeto mudou',snapshot()==before)
finally:
    srv.shutdown();srv.server_close();thr.join(5)
    result={'checks':checks,'pass':len(checks),'pageerrors':errors,'console':console,'external_requests':requests,'network_initiators':network,'document_attribution':pages,'http_errors':http_errors,'androidExecuted':False,'physicalDevice':False,'raw_zero_external_requests':not requests,'proof_hashes':{x.name:hashlib.sha256(x.read_bytes()).hexdigest() for x in proof.glob('*.png')}}
    (proof/'mobile-visual-r2.json').write_text(json.dumps(result,ensure_ascii=False,indent=2),encoding='utf-8')
    print(json.dumps(result,ensure_ascii=True))