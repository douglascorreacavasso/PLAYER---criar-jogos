"""Real PLAYER HTTP + Chromium: novel authored tile silhouettes, no user profile."""
import hashlib, json, os, pathlib, sys, tempfile, urllib.request, urllib.error, threading, subprocess
from playwright.sync_api import sync_playwright
root=pathlib.Path(__file__).resolve().parents[1];sys.path.insert(0,str(root))
checks=[];results=[]
def check(name,v):
    assert v,name
    checks.append(name);print('PASS',name,flush=True)
def authored(rows,x=3,y=0):
    grid=[list('.'*24) for _ in range(6)]
    for j,r in enumerate(rows):
        for i,c in enumerate(r):
            if c=='#':grid[y+j][x+i]='#'
    return [''.join(r) for r in grid]
cases=[
 ('escada',authored(['##...','###..','.###.','..###','...##']),13,25,0),
 ('ponte com pilares',authored(['######','#....#','#....#','#....#','#....#']),14,30,0),
 ('silhueta túnel',authored(['######','#....#','#....#','#....#','######']),18,30,1),
 ('constelação desconexa',authored(['###...#','###...#','......#']),6,21,0),
 ('quinas só no vértice',authored(['##..','##..','..##','..##']),None,16,None),
 ('plataforma retangular',authored(['#######','#######']),14,14,0),
]
def body(g):
    pixels=[0]*(104*32)
    for y,row in enumerate(g):
        for x,t in enumerate(row):
            if t=='#':
                for v in range(4):
                    for u in range(4):pixels[(y*4+4+v)*104+x*4+4+u]=255
    return {'schema':'player.author-raster/1','pixels':pixels,'width':104,'height':32}
def main():
    with tempfile.TemporaryDirectory(prefix='player-motriz-qa-') as tmp:
        os.environ['PLAYER_DATA_DIR']=tmp;os.environ.pop('PLAYER_MOTRIZ_CONTOUR',None)
        import servidor
        servidor.garantir()
        http=servidor.ThreadingHTTPServer(('127.0.0.1',0),servidor.Tratador)
        t=threading.Thread(target=http.serve_forever,daemon=True);t.start()
        url='http://127.0.0.1:'+str(http.server_port)
        def post(payload,origin=url):
            req=urllib.request.Request(url+'/api/player/motriz/contour',json.dumps(payload).encode(),{'Content-Type':'application/json','Origin':origin})
            try:
                with urllib.request.urlopen(req,timeout=8) as a:return a.status,json.load(a)
            except urllib.error.HTTPError as e:return e.code,json.load(e)
        try:
            check('desativado por padrão',post(body(cases[0][1]))[0]==503)
            before=sorted((p.relative_to(tmp).as_posix(),hashlib.sha256(p.read_bytes()).hexdigest() if p.is_file() else None) for p in pathlib.Path(tmp).rglob('*'))
            os.environ['PLAYER_MOTRIZ_CONTOUR']='1'
            check('origem externa negada',post(body(cases[0][1]),'https://example.invalid')[0]==403)
            check('entrada fora de limites',post({**body(cases[0][1]),'width':999})[0]==400)
            check('sem caminho ou foto arbitrária',post({**body(cases[0][1]),'path':'x'})[0]==400)
            check('imagem vazia abstém',post(body(authored([])))[1]['measurement']['estado']=='sem_objeto')
            for name,g,area,base,holes in cases:
                status,res=post(body(g));check(name+' resposta API',status==200);m=res['measurement']
                if area is None:
                    check(name+' abstém',m['estado']=='abster_topologia');continue
                check(name+' área real',m['area']==16*area)
                check(name+' topologia',m['holes_count']==holes and m['estado']=='contorno_candidato')
                check(name+' reprodutível',post(body(g))[1]==res)
                if name!='constelação desconexa':
                    check(name+' A/B não piora',abs(m['area']-16*area)<=abs(16*base-16*area))
                results.append({'case':name,'baseline_area':16*base,'measured_area':m['area'],'truth_largest':16*area,'holes':holes})
            if '--api-only' in sys.argv:
                print('Chromium intentionally not executed; using native Canvas + mock DOM at real HTTP endpoint.')
                proc=subprocess.run(['node',str(root/'tests/motriz_contour_node.cjs'),url],capture_output=True,text=True,check=True)
                print(proc.stdout)
                check('JS native Canvas + DOM stub + API real',True)
            else:
                errors=[];requests=[]
                with sync_playwright() as p:
                    browser=p.chromium.launch(executable_path='/usr/bin/chromium',headless=True)
                    page=browser.new_page(viewport={'width':1440,'height':900})
                    page.on('pageerror',lambda e:errors.append(str(e)))
                    page.on('request',lambda r:requests.append(r.url) if '/api/player/motriz/contour' in r.url else None)
                    page.goto(url+'/player-rip42/index.html#10',wait_until='load');page.locator('.operate-toggle').click()
                    lab=page.locator('.design-lab');section=lab.locator('details').filter(has_text='MOTRIZ')
                    section.locator('summary').click()
                    check('sem envio automático',not requests)
                    for name,g,area,base,holes in cases:
                        lab.get_by_label('Grade observada (. # o P F ^)').fill('\n'.join(g))
                        section.get_by_role('button',name='Medir silhueta A/B').click()
                        out=section.locator('.motriz-contour-result')
                        out.wait_for()
                        page.wait_for_function("!document.querySelector('.motriz-contour-result').textContent.includes('Aguardando')")
                        expected='abstém' if area is None else f'B: {area*16} px²'
                        check(name+' interface nativa',expected in out.inner_text())
                        check(name+' grade permanece idêntica',lab.get_by_label('Grade observada (. # o P F ^)').input_value()=='\n'.join(g))
                    os.environ['PLAYER_MOTRIZ_CONTOUR']='0'
                    section.get_by_role('button',name='Medir silhueta A/B').click()
                    page.wait_for_function("document.querySelector('.motriz-contour-result').textContent.includes('caixa manual preservada')")
                    check('fallback API desativada mostra caixa','desativado' in out.inner_text())
                    check('uma chamada por clique',len(requests)==len(cases)+1)
                    check('nenhum erro JavaScript',not errors)
                    browser.close()
            after=sorted((p.relative_to(tmp).as_posix(),hashlib.sha256(p.read_bytes()).hexdigest() if p.is_file() else None) for p in pathlib.Path(tmp).rglob('*'))
            check('nenhum arquivo/projeto foi alterado',before==after)
        finally:
            http.shutdown();http.server_close();t.join(5)
    print(json.dumps({'checks':checks,'pass':len(checks),'cases':results,'native_http':True,'chromium':'--api-only' not in sys.argv,'installed':False},ensure_ascii=False))
if __name__=='__main__':main()
