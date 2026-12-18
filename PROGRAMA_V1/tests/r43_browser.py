"""Real browser smoke, launched by GitHub Actions. No mocked screenshot."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
import hashlib, json, subprocess, os
from playwright.sync_api import sync_playwright

root=Path(__file__).resolve().parents[2]
studio=root/'studio-source'
out=root/'r43-evidence'
out.mkdir(exist_ok=True)
modules='rig geometry solidity project workspace navigation runtime quality minigames game texture-engine surface-structure renderer'.split()
for name in modules:
    assert (studio/'src'/f'{name}.js').read_bytes()==(root/'PROGRAMA_V1/web/studio-runtime'/f'{name}.js').read_bytes(),name
server=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=str(root)))
Thread(target=server.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{server.server_port}'
def digest(path): return hashlib.sha256(Path(path).read_bytes()).hexdigest()
def check_copy(page, original):
    with page.expect_download() as item:
        page.locator('#studio-return').click()
    assert digest(item.value.path())==digest(original)
    return digest(original)
def open_file(page,file):
    page.locator('#studio-file').set_input_files(file)
    page.locator('#studio-open').click()
    page.locator('#studio-status').filter(has_text='Projeto 3D aberto:').wait_for(timeout=30000)
    return page.frame_locator('#studio-game')
try:
    with sync_playwright() as p:
        browser=p.chromium.launch(args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        context=browser.new_context(viewport={'width':1280,'height':1040},accept_downloads=True)
        context.route('**/*',lambda route: route.continue_() if route.request.url.startswith(url+'/') else route.abort())
        page=context.new_page()
        errors=[]
        page.on('pageerror',lambda err:errors.append(str(err)))
        page.goto(url+'/studio-source/oficina.html')
        page.locator('#projectName').filter(has_text='Vale das sentinelas').wait_for(timeout=30000)
        with page.expect_download() as d:
            page.locator('#save').click()
        original=out/'studio-export.json'
        original.write_bytes(Path(d.value.path()).read_bytes())
        assert json.loads(original.read_text())['schema']=='studio.games.workspace/1'
        page.goto(url+'/PROGRAMA_V1/web/studio-bridge.html')
        frame=open_file(page,original)
        frame.locator('#pause').click()
        page.screenshot(path=str(out/'player-studio-3d.png'),full_page=True)
        sha=check_copy(page,original)
        # Generate deterministic multi-level fixture using Studio's native modules.
        js="""const C=require('./studio-source/src/project'),W=require('./studio-source/src/workspace');let s=C.blank('Referência R43');s.entities.push(C.entity('torre',{size:[2,4,2],color:'#72bed4',position:[0,0,0]}));let w=W.create(s);w=W.add(w,'level-2',C.blank('Segundo nível'));w=W.addTransition(w,{id:'t1',from:'level-1',to:'level-2',kind:'timer',seconds:4});process.stdout.write(JSON.stringify(w));"""
        fixture=out/'workspace-reference.json'
        fixture.write_bytes(subprocess.check_output(['node','-e',js],cwd=root))
        frame=open_file(page,fixture)
        frame.locator('#info').filter(has_text='level-1').wait_for()
        page.wait_for_timeout(1200)
        page.screenshot(path=str(out/'player-workspace-level1.png'),full_page=True)
        page.locator('#studio-status').filter(has_text='level-2').wait_for(timeout=45000)
        frame.locator('#pause').click()
        stats=frame.locator('#info').inner_text()
        page.screenshot(path=str(out/'player-workspace-level2.png'),full_page=True)
        workspace_hash=check_copy(page,fixture)
        page.locator('#studio-file').set_input_files({'name':'invalid.json','mimeType':'application/json','buffer':b'{"schema":"studio.games.workspace/1","levels":[]}'})
        page.locator('#studio-open').click()
        page.locator('#studio-status').filter(has_text='Erro:').wait_for(timeout=30000)
        assert page.locator('#studio-return').is_disabled()
        assert not errors,errors
        # Import real PNGs through Studio's actual library (IndexedDB + createImageBitmap), reload, export.
        subprocess.check_call(['node','PROGRAMA_V1/tests/studio_material_r43.test.js'],cwd=root,env={**os.environ,'R43_MATERIAL_OUT':str(out)})
        page.goto(url+'/studio-material-source/oficina.html')
        page.wait_for_function('typeof SGMaterialLibrary !== "undefined"')
        mat_id=json.loads((out/'studio-material.json').read_text())['materials'][0]['id']
        count=page.evaluate('''async () => {const r=await fetch('/r43-evidence/studio-material.json');return SGMaterialLibrary.importPack(await r.blob());}''')
        assert count==1
        page.reload()
        page.wait_for_function('typeof SGMaterialLibrary !== "undefined"')
        returned=page.evaluate('''async id => SGMaterialLibrary.exportPack([id])''',mat_id)
        (out/'studio-return-material.json').write_text(json.dumps(returned,ensure_ascii=False))
        js2="const fs=require('fs'),B=require('./PROGRAMA_V1/web/engines/studio_material_bridge');const p=JSON.parse(fs.readFileSync('r43-evidence/studio-return-material.json'));fs.writeFileSync('r43-evidence/player-return.zip',B.toPlayer(p).zip);"
        subprocess.check_call(['node','-e',js2],cwd=root)
        material_hash=digest(out/'player-original.zip')
        assert material_hash==digest(out/'player-return.zip')
        assert not errors,errors
        browser.close()
        (out/'report.json').write_text(json.dumps({'source_commit':'b11df65569c32017f271cf3ed5b2ea816dbd811e','studio_export_ui':True,'player_import_3d':True,'timer_transition':True,'invalid_rejected':True,'source_sha256':sha,'fixture_sha256':workspace_hash,'measure':stats,'page_errors':errors,'material_indexeddb_roundtrip':True,'material_zip_sha256':material_hash},ensure_ascii=False,indent=2))
    print((out/'report.json').read_text(),flush=True)
finally:
    server.shutdown()
