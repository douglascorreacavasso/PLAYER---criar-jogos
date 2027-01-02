from pathlib import Path
from playwright.sync_api import sync_playwright
import os
web=Path(os.getenv('PLAYER_WEB',Path(__file__).resolve().parents[1]/'web'))
with sync_playwright() as pw:
 browser=pw.chromium.launch(channel='msedge',headless=True,args=['--enable-unsafe-swiftshader'])
 p=browser.new_page(viewport=dict(width=375,height=812))
 p.add_init_script("""let now=0;performance.now=()=>now;window.requestAnimationFrame=cb=>window.nextFrame=cb;window.tick=()=>{now+=167;window.nextFrame(now)}""")
 for i in range(3):
  p.goto((web/'bruma.html').as_uri()+'#WEB-017/'+str(i))
  p.reload()
  result=p.evaluate("""id=>{
   const b=Voo17,s=b.start(id);s.status='fly';
   document.querySelector('#play').click();
   for(let j=0;j<300&&s.status==='fly';j++){
    const a=s.gates[s.n],x=Math.sign(Math.round((a.x-s.x-b.gustAt(s)*.4-s.bank*4)/3)),y=Math.sign(Math.round((a.y-s.y-s.pitch*3)/3));
    [x<0,y>0,y<0,x>0].forEach((down,k)=>window.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code:['KeyA','KeyW','KeyS','KeyD'][k]})));
    window.tick();
    for(let f=0;f<10;f++)b.step(s,x,y);
   }
   window.tick();
   return [document.querySelector('#status').textContent,localStorage.getItem('r7.medal.WEB-017-'+id)];
  }""",i)
  print(i,result,flush=True);assert result[1]=='1'
 browser.close()
