"""Measure the unmodified sprite sheet with MOTRIZ. Store parameters only."""
from playwright.sync_api import sync_playwright
from pathlib import Path
import json
web=Path(__file__).resolve().parents[1]/'PROGRAMA_V1/web'
with sync_playwright() as p:
 b=p.chromium.launch(channel='msedge',headless=True)
 page=b.new_page()
 page.goto((web/'materials/cronicas.png').as_uri())
 page.add_script_tag(path=str(web/'engines/cronicas.js'))
 result=page.evaluate("""()=>{
 const img=document.querySelector('img'),c=document.createElement('canvas');
 c.width=c.height=64;
 const x=c.getContext('2d');
 return Array.from({length:8},(_,i)=>{
  x.drawImage(img,i%2*img.naturalWidth/2,Math.floor(i/2)*img.naturalHeight/4,img.naturalWidth/2,img.naturalHeight/4,0,0,64,64);
  const pixels=x.getImageData(0,0,64,64).data;
  return prism({width:64,rgb:Array.from({length:4096},(_,n)=>Array.from(pixels.slice(n*4,n*4+3)))});
 });
}""")
 b.close()
(web/'data/prisma.js').write_text('window.PRISMA='+json.dumps(result,indent=2)+';\n',encoding='utf8')
print([r['detail'] for r in result])
