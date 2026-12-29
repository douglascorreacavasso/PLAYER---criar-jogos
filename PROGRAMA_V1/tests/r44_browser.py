"""Real PLAYER application/server: import Studio scene through block editor, play, export."""
from pathlib import Path
import json, subprocess, sys, time, urllib.request
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[2]
out=root/'r44-evidence';out.mkdir(exist_ok=True)
fixture=out/'studio-blocks.json'
js="""const W=require('./PROGRAMA_V1/web/engines/world3d_core'),B=require('./PROGRAMA_V1/web/engines/studio_world_bridge'),C=require('./PROGRAMA_V1/web/studio-runtime/project');const w={objetos:[{...W.object('chao',[0,-.5,0]),w:12,d:12},W.object('inicio',[-3,.5,0]),W.object('chegada',[3,.5,0]),W.object('cubo',[0,.5,3])],ceu:'#2a3350'};process.stdout.write(JSON.stringify(C.validate(B.toStudio(w,'R44 — blocos Studio'))));"""
fixture.write_bytes(subprocess.check_output(['node','-e',js],cwd=root))
server=subprocess.Popen([sys.executable,'servidor.py'],cwd=root/'PROGRAMA_V1',stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
try:
    for _ in range(50):
        try:
            with urllib.request.urlopen('http://127.0.0.1:8899',timeout=2) as response:
                if response.status==200:break
        except OSError:time.sleep(.2)
    else:raise RuntimeError('Servidor PLAYER não iniciou')
    with sync_playwright() as p:
        b=p.chromium.launch(args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        page=b.new_page(viewport={'width':1440,'height':1000},accept_downloads=True)
        errors=[];page.on('pageerror',lambda e:errors.append(str(e)));page.on('console',lambda e:print('JS:',e.text,flush=True) if e.type=='error' else None)
        page.goto('http://127.0.0.1:8899/')
        # Primeira abertura: passa pelo passo a passo e fecha a tela inicial, como o usuário faz
        page.locator('.tour-bal').wait_for()
        for _ in range(12):
            if not page.locator('.tour-bal').count():break
            page.keyboard.press('Enter');page.wait_for_timeout(200)
        assert not page.locator('.tour-capa').count(),'o passo a passo não fechou'
        page.evaluate('Padrao.esconderInicio()')
        # O trilho mostra só as mesas da área aberta: abre a área do 3D como o usuário faz
        page.locator('#areas .area-bt').first.wait_for(state='attached')
        page.evaluate("document.getElementById('area-'+PlayerAreas.de('m3d')).click()")
        page.locator('#bt-m3d').wait_for(state='attached')
        page.evaluate("""()=>{const p=Generos.projetoDe('3d',{}, {nome:'R44 prova real'});p.regras={...p.regras,meta:{tipo:'chegada'},vidas:3,tempo:120};App.abrirProjeto(p,'m3d');}""")
        page.locator('summary',has_text='Trocar com o Studio Games').click()
        page.get_by_label('Importar cena de blocos').set_input_files(fixture)
        page.locator('[data-w-status]').filter(has_text='Cena Studio em rascunho').wait_for()
        assert 'Mundo válido' in page.locator('[data-w-audit]').inner_text()
        page.screenshot(path=str(out/'player-native-import.png'),full_page=True)
        with page.expect_download() as d:
            page.get_by_role('button',name='Exportar para o Studio').click()
        exported=out/'player-return.studio-games.json'
        exported.write_bytes(Path(d.value.path()).read_bytes())
        assert json.loads(exported.read_text())['schema']=='studio.games/1'
        page.locator('#m3d-jogar').click()
        try:
            page.locator('#teste-canvas').wait_for(timeout=5000)
        except Exception:
            print('DIAGNÓSTICO:',page.locator('#toasts').inner_text(),page.locator('[data-w-status]').inner_text(),errors,flush=True)
            print('ESTADO:',page.evaluate("({testHidden:document.querySelector('#teste').hidden,game:!!App.jogo,genre:App.p.genero})"),flush=True)
            page.screenshot(path=str(out/'player-native-error.png'),full_page=True)
            raise
        page.locator('#teste-canvas').focus()
        page.keyboard.down('d')
        try:page.wait_for_function('App.jogo?.estado?.fim?.venceu === true',timeout=15000)
        finally:page.keyboard.up('d')
        result=page.evaluate('App.jogo.estado.fim')
        page.screenshot(path=str(out/'player-native-victory.png'),full_page=True)
        assert not errors,errors
        b.close()
        report={'source':'PLAYER servidor.py/index.html','imported':True,'valid_draft':True,'studio_scene_export':True,'victory':result,'page_errors':errors}
        (out/'report.json').write_text(json.dumps(report,ensure_ascii=False,indent=2))
        print(json.dumps(report,ensure_ascii=False),flush=True)
finally:
    server.terminate()
    try:server.wait(timeout=10)
    except subprocess.TimeoutExpired:server.kill()
