"""54-route UI-first proof, installed Edge headless, E: profile, no game/save modification."""
import hashlib,json,os,pathlib,sys,threading,urllib.parse,subprocess
from playwright.sync_api import sync_playwright,expect
from PIL import Image
root=pathlib.Path(os.environ['PLAYER_UI54_ROOT']).resolve()
app=pathlib.Path(__file__).resolve().parents[1]
assert root.drive.upper()=='E:' and app.is_relative_to(root)
for k in ('TEMP','TMP','PLAYER_DATA_DIR'):assert pathlib.Path(os.environ[k]).resolve().is_relative_to(root)
sys.path.insert(0,str(app));import servidor
servidor.garantir();data=pathlib.Path(os.environ['PLAYER_DATA_DIR'])
proof=root/'proof';proof.mkdir(exist_ok=True)
route_shots=proof/'rotas';route_shots.mkdir(exist_ok=True)
checks=[];errors=[];console=[];http_errors=[];external=[];diffs=[]
def check(name,result):
    assert result,name
    checks.append(name);print('PASS',name,flush=True)
def data_snapshot():return sorted((x.relative_to(data).as_posix(),hashlib.sha256(x.read_bytes()).hexdigest() if x.is_file() else None) for x in data.rglob('*'))
before=data_snapshot()
srv=servidor.ThreadingHTTPServer(('127.0.0.1',0),servidor.Tratador);t=threading.Thread(target=srv.serve_forever,daemon=True);t.start()
url=f'http://127.0.0.1:{srv.server_port}'
EDGE=pathlib.Path(r'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe')
assert EDGE.is_file()
try:
    with sync_playwright() as p:
        ctx=p.chromium.launch_persistent_context(str(root/'edge-profile'),executable_path=str(EDGE),headless=True,viewport={'width':1440,'height':900},accept_downloads=True,downloads_path=str(root/'tmp'),args=['--disable-extensions','--disable-sync','--disable-background-networking','--disable-component-update','--no-first-run','--disable-default-apps','--disk-cache-dir='+str(root/'edge-cache')])
        try:
            page=ctx.pages[0] if ctx.pages else ctx.new_page()
            page.on('pageerror',lambda e:errors.append(str(e)))
            page.on('console',lambda m:console.append({'type':m.type,'text':m.text}) if m.type=='error' else None)
            page.on('response',lambda r:http_errors.append({'status':r.status,'path':urllib.parse.urlsplit(r.url).path if urllib.parse.urlsplit(r.url).hostname=='127.0.0.1' else '(external)'}) if r.status>=400 else None)
            page.on('request',lambda r:external.append(urllib.parse.urlsplit(r.url).hostname) if urllib.parse.urlsplit(r.url).scheme in ('http','https') and urllib.parse.urlsplit(r.url).hostname!='127.0.0.1' else None)
            baseline=pathlib.Path(os.environ.get('PLAYER_UI54_BASE_WEB','')).resolve()
            if baseline.is_dir() and baseline.drive.upper()=='E:':
                new_web=servidor.WEB;servidor.WEB=str(baseline)
                try:
                    for i in (5,35):
                        page.goto(url+f'/player-rip42/index.html#{i}',wait_until='load');page.locator(f'.screen-{i}').wait_for();page.screenshot(path=str(proof/f'base-{i:02}.png'))
                finally:servidor.WEB=new_web
            page.goto(url+'/player-rip42/index.html?ui54=1#35',wait_until='load')
            page.reload(wait_until='load')
            initial=page.evaluate('JSON.stringify(window.playerDraft.getProjectSnapshot())')
            for i in range(1,55):
                page.evaluate('(i)=>location.hash="#"+i',i)
                page.locator(f'.screen-{i}').wait_for();expect(page.locator('.screen-label strong')).to_contain_text(f'{i:02d}.')
                if i<=42:assert page.locator('.operate-toggle').count()==1,i
                else:assert page.locator('.exp-host').count()==1 and page.locator('.exp-warning').is_visible(),i
                page.screenshot(path=str(route_shots/f'mesa-{i:02}.png'))
            check('54/54 rotas navegáveis; 42 operações prévias preservadas',True)
            check('54 capturas reais de rota',len(list(route_shots.glob('*.png')))==54)
            page.locator('.rail button[data-ui=all]').click();expect(page.locator('dialog h2')).to_contain_text('54 mesas')
            page.get_by_label('Pesquisar mesas').fill('inventário');page.get_by_role('listitem').filter(has_text='Inventário').click()
            page.locator('.screen-54').wait_for();check('índice pesquisável 54 mesas',True)
            def go(i):
                page.evaluate('(i)=>location.hash="#"+i',i);page.locator(f'.screen-{i} .exp-host').wait_for();return page.locator('.exp-host')
            h=go(43);h.get_by_label('Nome do novo objeto').fill('Objeto QA');h.get_by_role('button',name='Adicionar objeto').click();expect(h.locator('.exp-list')).to_contain_text('Objeto QA')
            h.get_by_role('button',name='Copiar estrutura do rascunho 2D').click();expect(h.locator('.exp-status')).to_contain_text('original intacto');check('43 hierarquia edita e lê cópia nativa',True)
            h=go(44);h.get_by_role('button',name='Adicionar evento').click();check('44 eventos adiciona terceira linha',h.locator('.exp-event').count()==3);h.get_by_role('button',name='Desativar evento').click();expect(h.locator('.exp-event').last).to_contain_text('○')
            h=go(45);h.get_by_label('Nome do estado').fill('QA');h.get_by_role('button',name='Adicionar estado').click();h.get_by_label('Destino').select_option('s1');h.get_by_role('button',name='Conectar estados').click();check('45 grafo conecta novo estado',h.locator('svg line').count()==2)
            h=go(46);h.get_by_label('Nome do recurso').fill('asset_QA');h.get_by_role('button',name='Cadastrar metadados').click();expect(h.locator('.exp-assets')).to_contain_text('asset_QA');check('46 cadastro local de recurso',True)
            h=go(47);h.locator('[data-tile="5"]').click();check('47 pincel muda célula',h.locator('[data-tile="5"]').evaluate('(e)=>e.classList.contains("v1")'))
            h.get_by_role('button',name='Copiar grade atual 2D').click();expect(h.locator('.exp-status')).to_contain_text('sem aplicar')
            h=go(48);h.get_by_role('button',name='Nova instância').click();check('48 instância adicionada',h.locator('.exp-block').count()==3)
            h=go(49);h.get_by_role('button',name='Adicionar keyframe').click();check('49 3 keyframes',h.locator('.exp-timeline span').count()==3);h.get_by_label('Percorrer tempo').fill('60');h.get_by_label('Percorrer tempo').dispatch_event('change');expect(h.locator('.exp-center')).to_contain_text('Tempo 60%')
            h=go(50);h.get_by_label('Nova entrada').fill('Space');h.get_by_role('button',name='Adicionar mapeamento').click();expect(h.locator('.exp-center')).to_contain_text('Conflito');check('50 conflito de entrada real',True)
            h=go(51);h.get_by_role('button',name='Medir 30 quadros do painel').click();expect(h.locator('.exp-meter')).to_contain_text('Mediana',timeout=10000);check('51 RAF real da interface',True)
            h=go(52);h.get_by_label('Idioma da prévia').select_option('en');expect(h.locator('.exp-language')).to_contain_text('Play');h.get_by_role('button',name='Alto contraste').click();check('52 idioma e contraste alteram prévia',h.locator('.exp-highcontrast').count()==1)
            h=go(53);h.get_by_role('button',name='Adicionar elemento').click();h.get_by_label('Viewport').select_option('tall');check('53 UI responsiva local',h.locator('.exp-tall .exp-block').count()==3)
            h=go(54);h.get_by_role('button',name='Adicionar item').click();h.get_by_label('Nome da missão').fill('Missão QA');h.get_by_role('button',name='Definir missão').click();expect(h.locator('.exp-center')).to_contain_text('Missão QA')
            with page.expect_download() as d:h.get_by_role('button',name='Baixar rascunho JSON').click()
            draft=json.loads(d.value.path().read_text(encoding='utf8'));check('54 export JSON de rascunho não aplicado',draft['mesa']==54 and draft['preview'] is True and not draft['engineApplied'] and draft['state']['quest']['name']=='Missão QA')
            check('projeto original intacto após 12 bancadas',page.evaluate('JSON.stringify(window.playerDraft.getProjectSnapshot())')==initial)
            for i in range(43,55):go(i);page.screenshot(path=str(proof/f'editada-{i:02}.png'))
            page.set_viewport_size({'width':390,'height':844});go(53);page.screenshot(path=str(proof/'mobile-ui-53.png'));check('53 viewport móvel sem overflow horizontal',page.locator('.exp-host').evaluate('(e)=>e.scrollWidth<=e.clientWidth+3'))
            page.set_viewport_size({'width':1440,'height':900});page.evaluate("location.hash='#29'");page.locator('.screen-29').wait_for();page.locator('.operate-toggle').click();check('29 link Mobile 3D preservado',page.get_by_role('link',name='Abrir bancada Celular 3D').is_visible())
            check('nenhum erro JavaScript de página',not errors)
        finally:ctx.close()
    check('dados de projeto/arquivos intactos',data_snapshot()==before)
    rip=root/'tmp'/'rip-vision.js'
    if rip.is_file():
        js="""const fs=require('fs');const R=require(process.argv[1]);const d=fs.readFileSync(0);const w=720,h=450,n=w*h*4;function img(o){return{width:w,height:h,rgba:new Uint8Array(d.subarray(o,o+n))}};let a=img(0),b=img(n);let x=R.diff(a,b,30),same=R.diff(a,a,30);console.log(JSON.stringify({changedFraction:x.changedFraction,mae:x.meanAbsoluteError,identityChanged:same.changedPixels,box:x.box}));"""
        for i in (5,35):
            old=proof/f'base-{i:02}.png';new=route_shots/f'mesa-{i:02}.png'
            if not old.is_file():continue
            raw=b''.join(Image.open(f).convert('RGBA').resize((720,450),Image.Resampling.BILINEAR).tobytes() for f in (old,new))
            z=json.loads(subprocess.check_output(['node','-e',js,str(rip)],input=raw,timeout=15))
            check('RIP diff identidade '+str(i),z['identityChanged']==0);diffs.append({'route':i,**z})
finally:
    srv.shutdown();srv.server_close();t.join(5)
    result={'checks':checks,'passed':len(checks),'routes':54,'legacy_routes':42,'new_preview_routes':12,'pageerrors':errors,'console':console,'http_errors':http_errors,'external_hosts':sorted(set(external)),'external_count':len(external),'rip_visual_diff':diffs,'not_promoted':True,'installed':False,'proof_hashes':{str(x.relative_to(proof)).replace('\\','/'):hashlib.sha256(x.read_bytes()).hexdigest() for x in proof.rglob('*.png')}}
    (proof/'ui54-receipt.json').write_text(json.dumps(result,ensure_ascii=False,indent=2),encoding='utf8')
    print(json.dumps({k:v for k,v in result.items() if k!='proof_hashes'},ensure_ascii=True))