"""Native browser test for bounded Creator retry; authored maps only."""
import hashlib,json,os,pathlib,sys,threading,urllib.parse
from playwright.sync_api import sync_playwright,expect
root=pathlib.Path(os.environ['PLAYER_CREATOR_ROOT']).resolve()
app=pathlib.Path(__file__).resolve().parents[1];assert root.drive.upper()=='E:' and app.is_relative_to(root)
for k in ('TEMP','TMP','PLAYER_DATA_DIR'):assert pathlib.Path(os.environ[k]).resolve().is_relative_to(root)
sys.path.insert(0,str(app));import servidor
servidor.garantir(); data=pathlib.Path(os.environ['PLAYER_DATA_DIR'])
def snap():return sorted((x.relative_to(data).as_posix(),hashlib.sha256(x.read_bytes()).hexdigest() if x.is_file() else None) for x in data.rglob('*'))
before=snap();proof=root/'creator-proof';proof.mkdir(exist_ok=True)
srv=servidor.ThreadingHTTPServer(('127.0.0.1',0),servidor.Tratador);threading.Thread(target=srv.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{srv.server_port}/player-rip42/index.html'
checks=[];errors=[];console=[];http=[];external=[]
def check(name,value):
 assert value,name
 checks.append(name);print('PASS',name,flush=True)
try:
 with sync_playwright() as p:
  ctx=p.chromium.launch_persistent_context(str(root/'creator-edge-profile'),executable_path=r'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe',headless=True,viewport={'width':1440,'height':900},downloads_path=str(root/'creator-tmp'),args=['--disable-extensions','--disable-sync','--disable-background-networking','--disable-component-update','--no-first-run','--disable-default-apps','--disk-cache-dir='+str(root/'creator-edge-cache')])
  try:
   page=ctx.pages[0] if ctx.pages else ctx.new_page()
   page.on('pageerror',lambda e:errors.append(str(e)));page.on('console',lambda e:console.append(e.text) if e.type=='error' else None)
   page.on('response',lambda r:http.append(r.status) if r.status>=400 else None)
   page.on('request',lambda r:external.append(urllib.parse.urlsplit(r.url).hostname) if urllib.parse.urlsplit(r.url).scheme in ('http','https') and urllib.parse.urlsplit(r.url).hostname!='127.0.0.1' else None)
   page.goto(url+'#44',wait_until='load');page.locator('.screen-44').wait_for()
   initial=page.evaluate('JSON.stringify(playerDraft.getProjectSnapshot())')
   # Fixed holdout: 6 distinct authored flat maps; goal preserved; win only if native smoke observes it.
   cases=page.evaluate("""()=>{const cases=[[1,19,[3],[7,13,16],3],[2,21,[6,9],[11,15,18],4],[3,20,[],[8,10,14,17],4],[1,18,[4],[7,10,12],2],[2,22,[5,10],[13,17,19],5],[4,23,[8],[11,16,20],3]];return cases.map(a=>{const s=PlayerCreator.scene(...a),A=PlayerCreator.attempt(s,false),B=PlayerCreator.attempt(s,true);return {A,B}})}""")
   check('6/6 holdout A sem vitória e com alerta nativo',all(not x['A']['baseline']['win'] and x['A']['baseline']['audit']['warnings'] for x in cases))
   check('6/6 B vitória real, meta fixa, exata falta adicionada',all(x['B']['candidate']['win'] and x['B']['project']['regras']['meta']['n']==x['B']['goal'] and len(x['B']['changes'])==x['B']['goal']-x['A']['baseline']['audit']['counts'].get('o',0) for x in cases))
   controls=page.evaluate("""()=>{const a=PlayerCreator.attempt(PlayerCreator.scene(1,20,[5],[5],3),true);const b=PlayerCreator.attempt(PlayerCreator.scene(1,20,[5],[8],1),true);const c=PlayerCreator.attempt(PlayerCreator.scene(1,20,[],[8,9,10,11,12,13,14],7),true);let invalid=false;try{PlayerCreator.attempt({...PlayerCreator.scene(),event:'eval'},true)}catch(e){invalid=true}return {a,b,c,invalid}}""")
   check('abstenção posições insuficientes',controls['a']['project'] is None and 'abstenção' in controls['a']['status'])
   check('controle já venceu sem alterações',controls['b']['baseline']['win'] and not controls['b']['changes'])
   check('abstenção limite de reparo',controls['c']['project'] is None and 'abstenção' in controls['c']['status'])
   check('evento arbitrário rejeitado',controls['invalid'])
   check('testes não alteram rascunho',page.evaluate('JSON.stringify(playerDraft.getProjectSnapshot())')==initial)
   page.get_by_role('button',name='Testar primeira tentativa').click();expect(page.locator('.exp-panel').last.locator('output')).to_contain_text('sem vitória');page.screenshot(path=str(proof/'antes.png'))
   page.evaluate('location.hash="#48"');page.locator('.screen-48').wait_for();page.get_by_role('button',name='Tentar novamente com posições autorizadas').click();expect(page.locator('.exp-panel').last.locator('output')).to_contain_text('candidata testada');page.screenshot(path=str(proof/'reparo.png'))
   page.evaluate('location.hash="#54"');page.locator('.screen-54').wait_for();page.get_by_role('button',name='Aplicar candidata ao rascunho PLAYER').click();expect(page.locator('.exp-panel').last.locator('output')).to_contain_text('Aplicada')
   check('aplicação nativa somente explícita',page.evaluate('playerDraft.getProjectSnapshot().regras.meta.n')==3)
   page.screenshot(path=str(proof/'aplicada.png'))
   page.get_by_role('button',name='Reverter aplicação').click();expect(page.locator('.exp-panel').last.locator('output')).to_contain_text('restaurado');check('rollback exato',page.evaluate('JSON.stringify(playerDraft.getProjectSnapshot())')==initial)
   for i in range(1,55):
    page.evaluate('(i)=>location.hash="#"+i',i);page.locator(f'.screen-{i}').wait_for()
    assert page.locator('.operate-toggle').count()==1 if i<=42 else page.locator('.exp-warning').count()==1
   check('54/54 rotas e controles preservados',True)
   check('dados preservados',snap()==before)
   check('sem erros JS/console/HTTP',not errors and not console and not http)
   rec=dict(checks=checks,passed=len(checks),holdout=cases,controls=controls,external_hosts=sorted(set(external)),external_count=len(external),proof_hashes={x.name:hashlib.sha256(x.read_bytes()).hexdigest() for x in proof.glob('*.png')},errors=errors,console=console,http=http,not_promoted=True,installed=False)
   (proof/'receipt.json').write_text(json.dumps(rec,ensure_ascii=False,indent=2),encoding='utf8')
  finally:ctx.close()
finally:srv.shutdown();srv.server_close()

