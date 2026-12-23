"""Windows-only visual proof with installed Edge, explicitly isolated on E:."""
import hashlib, json, os, pathlib, sys, time, threading, urllib.parse
from playwright.sync_api import sync_playwright, expect
root=pathlib.Path(os.environ['PLAYER_MOTRIZ_TEST_ROOT']).resolve()
app=pathlib.Path(__file__).resolve().parents[1]
assert root.drive.upper()=='E:' and app.is_relative_to(root)
assert pathlib.Path(os.environ['TEMP']).resolve().is_relative_to(root)
assert pathlib.Path(os.environ['TMP']).resolve().is_relative_to(root)
data=pathlib.Path(os.environ['PLAYER_DATA_DIR']).resolve()
assert data.is_relative_to(root)
sys.path.insert(0,str(app))
os.environ.pop('PLAYER_MOTRIZ_CONTOUR',None)
import servidor
from motriz_contour_adapter import PIN,measure
EDGE=pathlib.Path(r'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe')
assert EDGE.is_file()
checks=[];rows=[];errors=[];console=[];responses=[];http_errors=[]
def check(name,v):
    assert v,name
    checks.append(name);print('PASS',name,flush=True)
def snap():
    return sorted((p.relative_to(data).as_posix(),hashlib.sha256(p.read_bytes()).hexdigest() if p.is_file() else None) for p in data.rglob('*'))
def authored(pattern,x=4,y=0):
    g=[list('.'*24) for _ in range(6)]
    for i,row in enumerate(pattern):
        for j,c in enumerate(row):
            if c=='#':g[y+i][x+j]='#'
    return '\n'.join(''.join(r) for r in g)
cases=[
    ('galeria em C',authored(['#####','#....','#....','#....','#####']),13,25,0),
    ('cruz central',authored(['..#..','..#..','#####','..#..','..#..']),9,25,0),
    ('anel assimétrico',authored(['#####','##..#','#...#','#...#','#####']),17,25,1),
    ('dois blocos',authored(['####.....##','####.....##']),8,22,0),
    ('cantos ambíguos',authored(['###...','###...','...###','...###']),None,24,None),
]
servidor.garantir()
before=snap()
native=app/'motriz_contour_native.py'
raw=native.read_bytes()
check('motor checkout Windows hash LF canônico',hashlib.sha256(raw.replace(b'\r\n',b'\n')).hexdigest()==PIN)
check('CRLF real do checkout exercitado',b'\r\n' in raw)
proof=root/'proof';proof.mkdir(exist_ok=True)
http=servidor.ThreadingHTTPServer(('127.0.0.1',0),servidor.Tratador)
t=threading.Thread(target=http.serve_forever,daemon=True);t.start()
url=f'http://127.0.0.1:{http.server_port}'
try:
    with sync_playwright() as p:
        browser=p.chromium.launch_persistent_context(str(root/'edge-profile'),executable_path=str(EDGE),headless=True,viewport={'width':1440,'height':900},args=['--disable-extensions','--disable-sync','--disable-background-networking','--disable-component-update','--no-first-run','--disable-default-apps','--disk-cache-dir='+str(root/'edge-cache')])
        try:
            page=browser.pages[0] if browser.pages else browser.new_page()
            page.on('pageerror',lambda e:errors.append(str(e)))
            page.on('console',lambda m:console.append({'type':m.type,'text':m.text}))
            page.on('response',lambda r:responses.append(r.status) if '/api/player/motriz/contour' in r.url else None)
            page.on('response',lambda r:http_errors.append({'status':r.status,'path':urllib.parse.urlsplit(r.url).path}) if r.status>=400 else None)
            page.goto(url+'/player-rip42/index.html#10',wait_until='load');page.locator('.operate-toggle').click()
            lab=page.locator('.design-lab');section=lab.locator('details').filter(has_text='MOTRIZ')
            section.locator('summary').click();out=section.locator('.motriz-contour-result')
            field=lab.get_by_label('Grade observada (. # o P F ^)')
            button=section.get_by_role('button',name='Medir silhueta A/B')
            field.fill(cases[0][1]);check('não envia no carregamento/edição',len(responses)==0)
            button.click()
            expect(out).to_contain_text("caixa manual preservada",timeout=15000)
            check('default off / 503 e caixa preservada',responses==[503] and 'desativado' in out.inner_text())
            os.environ['PLAYER_MOTRIZ_CONTOUR']='1'
            for name,g,a,b,h in cases:
                field.fill(g)
                button.click()
                expect(button).to_be_enabled(timeout=15000)
                result=out.inner_text()
                check(name+' API http 200',responses[-1]==200)
                check(name+' baseline',f'A: {b*16} px²' in result)
                if a is None:
                    check(name+' abstém', 'abstém' in result)
                else:
                    check(name+' área',f'B: {a*16} px²' in result)
                    check(name+' furos',f'Furos: {h}' in result)
                check(name+' grade preservada',field.input_value()==g)
                rows.append({'case':name,'baseline':b*16,'measured':None if a is None else a*16,'result':result})
                if name=='anel assimétrico':
                    section.screenshot(path=str(proof/'contorno-real-edge.png'))
                    page.screenshot(path=str(proof/'bancada-real-edge.png'),full_page=True)
                if name=='cantos ambíguos':section.screenshot(path=str(proof/'abstencao-real-edge.png'))
            check('uma chamada por clique',len(responses)==len(cases)+1)
            field.fill(cases[1][1]);button.click()
            expect(button).to_be_enabled(timeout=15000)
            prev=out.inner_text();button.click()
            expect(button).to_be_enabled(timeout=15000)
            check('repetição idêntica',prev==out.inner_text())
            os.environ['PLAYER_MOTRIZ_CONTOUR']='0';button.click()
            expect(out).to_contain_text("caixa manual preservada",timeout=15000)
            check('rollback desativa B',responses[-1]==503 and 'A: 400 px²' in out.inner_text())
            check('sem erro JS',not errors)
            unexpected=[x for x in console if x['type']=='error' and not any(code in x['text'] for code in ('503',))]
            print('CONSOLE_UNEXPECTED',json.dumps(unexpected,ensure_ascii=True),flush=True)
            check('sem erro inesperado de console',not unexpected)
            check('HTTP erros só 503 planejados',http_errors==[{'status':503,'path':'/api/player/motriz/contour'}]*2)
            ua=page.evaluate('navigator.userAgent')
            check('Edge real headless', 'Edg/' in ua or 'HeadlessChrome' in ua)
        finally:browser.close()
    check('dados/arquivos preservados',snap()==before)
finally:http.shutdown();http.server_close();t.join(5)
result={'checks':checks,'pass':len(checks),'cases':rows,'responses':responses,'console':console,'http_errors':http_errors,'pageerrors':errors,'browser':'Microsoft Edge installed headless','user_agent':ua,'native_http':True,'scope':'author_raster_only','installed':False,'promotion':'candidate_visual_gate_limited','screenshots':{f.name:hashlib.sha256(f.read_bytes()).hexdigest() for f in proof.glob('*.png')}}
(proof/'visual-edge-receipt.json').write_text(json.dumps(result,ensure_ascii=False,indent=2),encoding='utf-8')
print(json.dumps(result,ensure_ascii=True))