import argparse, pathlib, subprocess, hashlib, json, os, http.server, threading, functools
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright
BASE='640fb66b91de70b6da561c95a9d715161f82d306'
WEB=pathlib.Path('PROGRAMA_V1/web')
HERE=pathlib.Path(__file__).resolve().parent
BASE_CSS=WEB/'player-rip42/player.css'
PIN='bb49f275a5fabbfb78d637f97caff79eb8759a0b'
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
class WideServer(http.server.ThreadingHTTPServer):
    request_queue_size=128

def git(*a): return subprocess.check_output(['git',*a])
def github_blob(buf): return hashlib.sha1(b'blob '+str(len(buf)).encode()+b'\0'+buf).hexdigest()
def pin_web():
    tree=git('ls-tree','-rz',BASE,'PROGRAMA_V1/web')
    pins={}
    for line in tree.split(b'\0'):
        if not line: continue
        meta,name=line.split(b'\t',1)
        mode,typ,sha=meta.decode().split()
        assert typ=='blob' and mode=='100644'
        p=pathlib.Path(name.decode()); raw=git('cat-file','blob',sha)
        assert github_blob(raw)==sha
        if p.read_bytes()!=raw: p.write_bytes(raw)
        assert github_blob(p.read_bytes())==sha
        pins[str(p).replace('\\','/')]=sha
    assert len(pins)==182, len(pins)
    assert github_blob(BASE_CSS.read_bytes())==PIN
    return pins
def checks_page(browser,base,arm,width,height,out,screens):
    ctx=browser.new_context(viewport={'width':width,'height':height},has_touch=width<=430,accept_downloads=True)
    page=ctx.new_page(); checks=[]; errors=[]; external=[]; bad=[]; failed=[]; requests=[]; diagnostics=[]
    def check(k,ok,detail=None):
        checks.append({'name':k,'ok':bool(ok),'detail':detail})
        print(arm,width,k,ok,flush=True)
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('request',lambda r:requests.append(r.url) if r.url.startswith(base+'/') else external.append(urlsplit(r.url).hostname or urlsplit(r.url).scheme))
    page.on('requestfailed',lambda r:failed.append({'path':urlsplit(r.url).path,'failure':r.failure}))
    page.on('response',lambda r:bad.append({'status':r.status,'path':urlsplit(r.url).path}) if r.status>=400 else None)
    page.goto(base+'/player-rip42/#35',wait_until='load')
    page.locator('.operate-toggle').wait_for(timeout=10000)
    check('native-scripts-and-styles-loaded',page.evaluate("typeof Hud!=='undefined' && !!globalThis.Motor && !!globalThis.PlayerGameplayAudit && getComputedStyle(document.querySelector('.app')).display==='grid' && getComputedStyle(document.body).backgroundColor==='rgb(11, 15, 23)' && Array.from(document.styleSheets).some(s=>s.href?.endsWith('/player.css'))"))
    header=page.locator('.header-tools')
    items=header.evaluate("""e=>Array.from(e.querySelectorAll('a,button')).map(x=>{const r=x.getBoundingClientRect();const t=x.closest('.top').getBoundingClientRect();const s=getComputedStyle(x);return {text:x.textContent,visible:!!x.getClientRects().length&&s.display!=='none',fit:r.left>=-1&&r.right<=innerWidth+1&&r.top>=t.top-1&&r.bottom<=t.bottom+1,clickable:r.width>0&&r.height>0&&document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)?.closest('a,button')===x}})""")
    check('all-eight-toolbar-reachable',len(items)==8 and all(i['visible'] and i['fit'] and i['clickable'] for i in items),items)
    # exact count: home/manual/aulas/tutorial/save/test + PC/Celular = 8
    check('work-within-viewport',page.locator('.work').evaluate('e=>e.getBoundingClientRect().right<=innerWidth+1&&e.getBoundingClientRect().height>200'))
    if screens: page.screenshot(path=str(out/f'{arm}-{width}-home.png'),animations='disabled')
    # Route links from the actual drawer, not direct hash injection.
    row_ids=[]
    for i in range(1,43):
        page.locator('[data-ui=all]').click(timeout=3000)
        d=page.locator('dialog[open].drawer');d.wait_for()
        s=d.get_by_role('searchbox',name='Pesquisar mesas')
        s.fill(f'{i:02d}.')
        a=d.locator(f'a[href="#{i}"]:visible')
        if a.count()!=1:
            diagnostics.append({'route':i,'reason':'not unique after filter','count':a.count()});break
        a.click(timeout=3000)
        page.wait_for_function('(i)=>document.querySelector(".screen-label strong")?.textContent.startsWith(String(i).padStart(2,"0")+".")',arg=i,timeout=3000)
        t=page.locator('.operate-toggle')
        if t.count()!=1 or page.locator('.operate-drawer').count()!=1:
            diagnostics.append({'route':i,'reason':'duplicate/missing operation'});break
        t.click(timeout=3000)
        drawer=page.locator('.operate-drawer')
        if not drawer.is_visible() or t.get_attribute('aria-expanded')!='true':
            diagnostics.append({'route':i,'reason':'operation not visible'});break
        if i in (10,13,14,15,16) and drawer.locator('.design-lab').count()!=1:
            diagnostics.append({'route':i,'reason':'design duplicate/missing'});break
        drawer.get_by_role('button',name='Fechar operação').click(timeout=3000)
        if drawer.is_visible() or t.get_attribute('aria-expanded')!='false':
            diagnostics.append({'route':i,'reason':'operation not closed'});break
        row_ids.append(i)
    check('42-actual-links-and-open-close',row_ids==list(range(1,43)),{'routes':row_ids,'diagnostic':diagnostics})
    # navigate back through UI to title editor, set independent authored content, return via UI
    def go(i):
        page.locator('[data-ui=all]').click()
        d=page.locator('dialog[open].drawer')
        d.get_by_role('searchbox',name='Pesquisar mesas').fill(f'{i:02d}.')
        d.locator(f'a[href="#{i}"]:visible').click()
        page.wait_for_function('(i)=>document.querySelector(".screen-label strong")?.textContent.startsWith(String(i).padStart(2,"0")+".")',arg=i)
    def open_ops(): page.locator('.operate-toggle').click()
    def close_ops(): page.locator('.operate-drawer').get_by_role('button',name='Fechar operação').click()
    go(1);open_ops()
    title=page.get_by_label('Título do jogo'); goal=page.get_by_label('Objetivo narrativo')
    title.fill('Ensaio autoral da bancada');goal.fill('Chegue ao jardim azul')
    page.get_by_role('button',name='Guardar história').click()
    close_ops();go(39);open_ops()
    check('mobile-entry-native-link',page.get_by_role('link',name='Abrir bancada Celular 3D').is_visible())
    if screens: page.screenshot(path=str(out/f'{arm}-{width}-39.png'),animations='disabled')
    close_ops();go(1);open_ops()
    check('story-state-survives-navigation',page.get_by_label('Título do jogo').input_value()=='Ensaio autoral da bancada' and page.get_by_label('Objetivo narrativo').input_value()=='Chegue ao jardim azul')
    close_ops()
    if all(i['visible'] and i['fit'] and i['clickable'] for i in items):
        page.locator('.mode [data-ui=cell]').click()
        go(29)
        check('mode-retained-after-route',page.locator('.mode [data-ui=cell]').get_attribute('aria-pressed')=='true' and page.locator('.app.phase-mobile').count()==1)
        page.locator('.mode [data-ui=pc]').click()
        check('mode-toggle-back',page.locator('.mode [data-ui=pc]').get_attribute('aria-pressed')=='true' and page.locator('.app.phase-mobile').count()==0)
        page.locator('[data-ui=manual]').click()
        check('manual-dialog',page.locator('dialog[open]').count()==1)
        page.locator('dialog[open]').get_by_role('button',name='Fechar').click()
    else:
        check('mode-retained-after-route',False,'toolbar inaccessible')
        check('mode-toggle-back',False,'toolbar inaccessible')
        check('manual-dialog',False,'toolbar inaccessible')
    check('no-js-errors',not errors,errors)
    check('no-http-errors',not bad,bad)
    check('zero-failed-browser-requests',not failed,failed)
    check('zero-observed-external',not external,external)
    ctx.close()
    return {'width':width,'height':height,'checks':checks,'localRequests':len(requests)}
def main(out):
    out.mkdir(parents=True,exist_ok=True)
    pins=pin_web(); original=BASE_CSS.read_bytes()
    patch=(HERE/'responsive-overlay.css').read_bytes()
    rows={}
    server=WideServer(('127.0.0.1',0),functools.partial(Quiet,directory=str(WEB.absolute())))
    threading.Thread(target=server.serve_forever,daemon=True).start()
    base='http://127.0.0.1:'+str(server.server_port)
    try:
        with sync_playwright() as p:
            edge=os.environ.get('PLAYER_BROWSER')
            browser=p.chromium.launch(channel='msedge' if not edge else None,executable_path=edge,headless=True)
            version=browser.version
            for arm in ('baseline','candidate'):
                if arm=='candidate': BASE_CSS.write_bytes(original+b'\n'+patch)
                rows[arm]=[checks_page(browser,base,arm,w,h,out,w in (320,390,1440)) for w,h in ((320,720),(390,844),(810,900),(1440,900))]
            browser.close()
    finally:
        BASE_CSS.write_bytes(original);server.shutdown();server.server_close()
    counts={k:{'passed':sum(c['ok'] for row in v for c in row['checks']),'total':sum(len(row['checks']) for row in v)} for k,v in rows.items()}
    result={'schema':'player.responsive.edge.r2','base':BASE,'pins':pins,'browser':version,'counts':counts,'results':rows,'scope':'candidate browser UI only; no Android, Unity, installer or original change','overlaySha256':hashlib.sha256(patch).hexdigest()}
    (out/'receipt.json').write_text(json.dumps(result,ensure_ascii=False,indent=2),encoding='utf-8')
    print(json.dumps(counts),flush=True)
    assert counts['candidate']['passed']==counts['candidate']['total']
    assert counts['baseline']['passed']<counts['baseline']['total']
if __name__=='__main__':
    a=argparse.ArgumentParser();a.add_argument('out',type=pathlib.Path);main(a.parse_args().out)
