"""Verifica as imagens locais, as rotas do CAIN e o jogo 3D no Edge."""
from pathlib import Path
from playwright.sync_api import sync_playwright

web=Path(__file__).resolve().parents[1]/"web"
with sync_playwright() as playwright:
    browser=playwright.chromium.launch(channel="msedge",headless=True,args=["--enable-unsafe-swiftshader"])
    page=browser.new_page(viewport={"width":1220,"height":810})
    errors=[]
    page.on("pageerror",lambda e:errors.append(str(e)))
    page.goto((web/"cain_atlas.html").as_uri())
    page.wait_for_function("document.querySelector('#hud').textContent.includes('Vida')")
    stats=page.evaluate("""async()=>{
      const stats={images:0,recipes:0,candidates:0,errors:[]};
      for(const f of ATLAS_LOCAL){
        try{
          const item=new Image();
          await new Promise((res,rej)=>{
           const script=document.createElement('script');
           script.src='atlas_local/'+f.id+'.js';
           script.onload=res;script.onerror=rej;document.body.append(script);
          });
          item.src=ATLAS_PIXELS[f.id];await item.decode();
          const v=CainVision.analyse(item);stats.images++;
          const grids=new Set();
          for(let mode=0;mode<3;mode++){
           const plan=CainVision.design(v,f,mode);
           grids.add(JSON.stringify(plan.grid));
           if(plan.route.some(([x,y],i,a)=>plan.grid[y][x]||(i&&Math.abs(x-a[i-1][0])+Math.abs(y-a[i-1][1])!==1)))throw Error('rota');
           stats.recipes++;stats.candidates+=plan.calls;
          }
          if(grids.size!==3)throw Error('duplicata');
        }catch(e){stats.errors.push([f.id,String(e)])}
      }
      return stats;
    }""")
    print(stats,flush=True)
    assert stats==dict(images=225,recipes=675,candidates=32400,errors=[])
    for index in (1,2,0):
        page.locator('[data-mode="'+str(index)+'"]').click()
        page.wait_for_timeout(230)
        print(page.locator('#hud').inner_text())
    # Carrega uma cópia instrumentada apenas no navegador de teste.
    code=(web/"cain_atlas.js").read_text(encoding="utf8")
    code=code.replace("return {step,scene,camera,", "return {pos,path,face:a=>yaw=a,step,scene,camera,")
    code=code.replace("game=build(r,v);","game=build(r,v);window.probe={game,keys};")
    page.route("**/cain_atlas.js",lambda route:route.fulfill(body=code,content_type="application/javascript"))
    page.reload()
    page.wait_for_function("window.probe!==undefined")
    for mode in range(3):
        page.locator('[data-mode="'+str(mode)+'"]').click()
        result=page.evaluate("""()=>{
          const {game,keys}=window.probe;
          keys.add('KeyW');
          const to=(x,z)=>{
            for(let i=0;i<600;i++){
              const dx=x-game.pos.x,dz=z-game.pos.z;
              if(Math.hypot(dx,dz)<.1)return;
              game.face(Math.atan2(-dx,-dz));game.step(1/60);
            }
            throw Error(JSON.stringify([game.pos,x,z,document.querySelector('#hint').textContent]));
          };
          to(0,2);keys.delete('KeyW');keys.add('Space');game.face(0);
          for(let i=0;i<300;i++)game.step(1/60);
          keys.clear();keys.add('KeyW');
          for(const [x,z] of game.path){
            if(document.querySelector('#hint').textContent==='Travessia completa')break;
            if(x===game.path.at(-1)[0]&&z===game.path.at(-1)[1]){
              const dx=x-game.pos.x,dz=z-game.pos.z;game.face(Math.atan2(-dx,-dz));
              for(let i=0;i<105;i++)game.step(1/60);
            }else to(x,z);
          }
          keys.clear();return document.querySelector('#hint').textContent;
        }""")
        print(mode,result)
        assert result=="Travessia completa"
    print(errors)
    assert not errors
    browser.close()
