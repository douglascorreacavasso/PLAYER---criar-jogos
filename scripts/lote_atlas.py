"""Renderiza e joga estudos do Atlas R7 no Edge local. Retoma somente ensaios completos."""
from pathlib import Path
import json,base64,sys
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
web=root/'PROGRAMA_V1/web'
out=web/'atlas_local'/'lote'
out.mkdir(exist_ok=True)
catalog=json.loads((root/'experiencias/atlas_r7.json').read_text(encoding='utf8'))
code=(web/'cain_atlas.js').read_text(encoding='utf8')
code=code.replace('return {step,scene,camera,','return {pos,path,face:a=>yaw=a,step,scene,camera,')
code=code.replace('frame=requestAnimationFrame(draw);','').replace('if(catalog.length)initial();','if(catalog.length)window.runAtlas=runAtlas;')
probe="""
async function runAtlas([id,m]){
 mode=m;game?.dispose();game=null;recipe=null;
 await load(catalog.find(f=>f.id===id));
 if(!game||recipe.id!==id||recipe.mode!==m)throw Error($('#hud').textContent);
 renderer.render(game.scene,game.camera);
 const pic=canvas.toDataURL('image/jpeg',.81).split(',')[1];
 const {pos,path}=game;
 keys.add('KeyW');
 const go=(x,z)=>{
  for(let i=0;i<360;i++){
   const dx=x-pos.x,dz=z-pos.z;
   if(Math.hypot(dx,dz)<.10||$('#hint').textContent==='Travessia completa')return;
   game.face(Math.atan2(-dx,-dz));game.step(1/60);
  }
  throw Error('Rota interrompida '+[x,z].join(','));
 };
 let result;
 try{
  go(0,2);
  if(recipe.combat){
   keys.clear();keys.add('Space');game.face(0);
   for(let i=0;i<300;i++)game.step(1/60);
   keys.clear();keys.add('KeyW');
  }
  for(const [x,z] of path)go(x,z);
  result=$('#hint').textContent;
 }catch(e){result=e.message}
 keys.clear();
 return {pic,recipe,result,won:result==='Travessia completa'};
}
"""
code=code.replace('async function load(item){',probe+'async function load(item){')
def write(path,value):
    tmp=path.with_suffix('.tmp')
    tmp.write_text(value,encoding='utf8')
    tmp.replace(path)
def save():
    write(out/'status.js','window.LOTE_R7='+json.dumps(rows,ensure_ascii=False)+';')
rows={}
with sync_playwright() as p:
    browser=p.chromium.launch(channel='msedge',headless=True,args=['--enable-unsafe-swiftshader'])
    for i,id in enumerate(catalog):
        if i%15==0:
            if i:page.close()
            page=browser.new_page(viewport={'width':808,'height':520})
            page.route('**/cain_atlas.js',lambda route:route.fulfill(body=code,content_type='application/javascript'))
            page.goto((web/'cain_atlas.html').as_uri())
            page.wait_for_function("!!window.runAtlas",timeout=8000)
        for m in range(3):
            key=f'{id}-{m}'
            path=out/(key+'.json')
            pic=out/(key+'.jpg')
            data=json.loads(path.read_text(encoding='utf8')) if path.exists() else {}
            if '--refazer' in sys.argv or not (data.get('won') and pic.exists()):
                try:
                    data=page.evaluate('x=>runAtlas(x)',[id,m])
                    pic.write_bytes(base64.b64decode(data.pop('pic')))
                    write(path,json.dumps(data,ensure_ascii=False))
                except Exception as exc:
                    data={'won':False,'result':str(exc)[:170]}
            rows[key]={'won':data['won'],'result':data['result'],'render':pic.exists()}
            save()
        print(i+1,id,sum(x['won'] for x in rows.values()),flush=True)
    browser.close()
if not all(x['won'] for x in rows.values()):raise SystemExit(1)
