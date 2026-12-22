"""Chromium proof of the actual PLAYER -> Studio Bridge -> Godot GLB flow."""
import functools
import hashlib
import http.server
import json
import os
from pathlib import Path
import struct
import sys
import threading

from playwright.sync_api import sync_playwright

WEB=Path(__file__).resolve().parents[1]/'web'
FIXTURE=Path(sys.argv[1]).resolve()
CAPTURE=Path(sys.argv[2]).resolve() if len(sys.argv)>2 else None

class Web(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*_):
        pass

def external_copy(raw):
    n,tag=struct.unpack_from('<II',raw,12)
    doc=json.loads(raw[20:20+n]);doc['buffers'][0]['uri']='https://example.invalid/buffer.bin'
    js=json.dumps(doc,separators=(',',':')).encode()
    js+=b' '*((-len(js))%4)
    bin_chunk=raw[20+n:]
    return struct.pack('<4sIIII',b'glTF',2,20+len(js)+len(bin_chunk),len(js),tag)+js+bin_chunk

def test(url):
    with sync_playwright() as p:
        b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE'),headless=True,args=['--no-sandbox','--disable-gpu'])
        q=b.new_page(viewport={'width':1440,'height':1080})
        q.goto(url+'/index.html',wait_until='domcontentloaded')
        link=q.get_by_role('link',name='Inspecionar GLB do Godot')
        link.click()
        q.wait_for_url('**/studio-bridge.html#godot-inspect')
        q.wait_for_load_state('networkidle')
        errors=[]; outbound=[]
        q.on('pageerror',lambda e:errors.append(str(e)))
        q.on('request',lambda r:outbound.append(r.url))
        panel=q.locator('#godot-inspect')
        file=panel.locator('#godot-file')
        run=panel.locator('#godot-open')
        result=panel.locator('#godot-result')
        status=panel.locator('#godot-status')
        assert run.is_disabled() and not result.is_visible()
        raw=FIXTURE.read_bytes();digest=hashlib.sha256(raw).hexdigest()
        file.set_input_files(FIXTURE)
        run.click()
        q.wait_for_function("document.querySelector('#godot-status').textContent.includes('Prévia pronta')")
        assert panel.locator('#godot-counts dd').all_text_contents()==['5','2','2','1']
        assert panel.locator('#godot-tree button').count()==5
        assert panel.locator('#godot-materials').get_by_text('Cubo_Ambar_Pigmento',exact=False).count()==1
        assert panel.locator('#godot-animations').get_by_text('Elevar_suporte',exact=False).count()==1
        assert panel.locator('#godot-preview polygon').count()>0
        panel.get_by_role('button',name='Suporte',exact=True).click()
        node=panel.locator('#godot-node')
        assert 'Vitrine' in node.inner_text()
        pose0=node.inner_text()
        panel.locator('#godot-clip').select_option('0')
        seek=panel.locator('#godot-seek')
        assert not seek.is_disabled()
        seek.focus()
        q.keyboard.press('Home')
        for _ in range(5): q.keyboard.press('PageUp')
        assert node.inner_text()!=pose0
        assert panel.locator('#godot-time').inner_text()!='0,000 s'
        if CAPTURE:
            panel.screenshot(path=str(CAPTURE),animations='disabled')
        panel.locator('#godot-clear').click()
        assert not result.is_visible() and run.is_disabled()
        def bad(name,content,needle):
            file.set_input_files({'name':name,'mimeType':'application/octet-stream','buffer':content})
            run.click()
            q.wait_for_function("document.querySelector('#godot-status').dataset.error==='true'")
            msg=status.inner_text()
            assert not result.is_visible() and needle.lower() in msg.lower(),msg
        bad('corrompido.glb',b'not-a-valid-glb' * 4,'glb')
        bad('gltf-solto.gltf',b'{"asset":{"version":"2.0"}}','formato')
        bad('recurso-externo.glb',external_copy(raw),'extern')
        assert hashlib.sha256(FIXTURE.read_bytes()).hexdigest()==digest
        assert outbound==[url+'/godot-glb-import.mjs'],outbound
        assert not errors,errors
        assert q.locator('#studio-game').get_attribute('sandbox')=='allow-scripts'
        print(json.dumps({'entrada':'index.html -> studio-bridge.html#godot-inspect','chromium':b.version,'nodes':5,'meshes':2,'materials':2,'animations':1,'validacao_pose_manual':True,'defeitos_controlados':3,'requisicoes_modulo_local':len(outbound),'requisicoes_externas':0,'erro_js':errors,'sha256_original':digest,'original_intacto':True},ensure_ascii=False))
        # Same existing companion page remains functional in offline file:// mode.
        legacy=b.new_context(offline=True,viewport={'width':1440,'height':1080})
        lp=legacy.new_page()
        leg_errors=[];leg_requests=[]
        lp.on('pageerror',lambda e:leg_errors.append(str(e)))
        lp.on('request',lambda r:leg_requests.append(r.url) if r.url.startswith(('http:','https:')) else None)
        lp.goto((WEB/'studio-bridge.html').as_uri(),wait_until='load')
        template=lp.evaluate("JSON.stringify(SGTemplates.template('line'))")
        lp.locator('#studio-file').set_input_files({'name':'studio-controle.json','mimeType':'application/json','buffer':template.encode()})
        lp.locator('#studio-open').click()
        lp.locator('#studio-status').filter(has_text='Projeto aberto:').wait_for()
        game=lp.frame_locator('#studio-game')
        game.locator('#status').filter(has_text='PRÉVIA').wait_for()
        game.locator('#play').click()
        lp.keyboard.down('ArrowRight')
        try:
            game.locator('#status').filter(has_text='VITÓRIA').wait_for(timeout=15000)
        finally:
            lp.keyboard.up('ArrowRight')
        assert not leg_requests and not leg_errors,(leg_requests,leg_errors)
        print(json.dumps({'legado_file_offline_studio':True,'vitoria':True,'requisicoes_externas':0,'erro_js':leg_errors},ensure_ascii=False))
        b.close()

if os.environ.get('PLAYER_URL'):
    test(os.environ['PLAYER_URL'].rstrip('/'))
    raise SystemExit(0)

with http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Web,directory=WEB)) as server:
    th=threading.Thread(target=server.serve_forever,daemon=True);th.start()
    try:
        test('http://127.0.0.1:'+str(server.server_port))
    finally:
        server.shutdown()
