from pathlib import Path
from playwright.sync_api import sync_playwright
from PIL import Image,ImageChops
import io,base64,json,hashlib
import sys; b=Path(__file__).parent;q=Path(sys.argv[2]);q.mkdir(parents=True,exist_ok=True)
def dec(s):return Image.open(io.BytesIO(base64.b64decode(s.split(',',1)[1]))).convert('RGB')
def diff(a,c):return sum(ImageChops.difference(a,c).convert('L').histogram()[1:])
with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path=r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",headless=True,args=["--use-angle=swiftshader","--enable-unsafe-swiftshader","--disable-background-networking"])
 context=browser.new_context(viewport={'width':1440,'height':1100});net=[]; context.route("**/*",lambda route:(net.append(route.request.url),route.abort()) if route.request.url.startswith(('http:','https:')) else route.continue_())
 p=context.new_page();errors=[];p.on('pageerror',lambda e:errors.append(str(e)));p.goto(Path(sys.argv[1]).resolve().as_uri());p.wait_for_function('window.reviewNavigator',timeout=60000)
 rows=[];prev=None;sigs=[]
 for l in range(1,9):
  p.locator(f'button[data-level="{l}"]').click(timeout=120000)
  data=p.evaluate('window.reviewNavigator.payload()');sig=p.evaluate('window.reviewNavigator.geometrySignature()');sigs.append(sig)
  a=dec(p.locator('#baseline').get_attribute('src'));c=dec(p.locator('#view').evaluate('(c)=>c.toDataURL()'));a.save(q/f'N{l}-baseline.png');c.save(q/f'N{l}-candidate.png')
  assert p.locator('#reference').is_hidden()
  p.locator('#surface').select_option('left');p.locator('#bench').click();bb=dec(p.locator('#benchBase').get_attribute('src'));bc=dec(p.locator('#benchCandidate').get_attribute('src'));bb.save(q/f'N{l}-material-baseline.png');bc.save(q/f'N{l}-material-candidate.png')
  p.screenshot(path=str(q/f'N{l}-review.png'),full_page=True)
  p.locator('#light').evaluate('(e)=>{e.value=0;e.dispatchEvent(new Event("input"))}');dark=dec(p.locator('#view').evaluate('(c)=>c.toDataURL()'));p.locator('#light').evaluate('(e)=>{e.value=1;e.dispatchEvent(new Event("input"))}')
  rows.append({'level':l,'triangles':sum(x['triangles'] for x in data['surfaces']),'surfaceCount':len(data['surfaces']),'ab_pixels':diff(a,c),'previous_level_pixels':None if prev is None else diff(prev,c),'controlled_material_pixels':diff(bb,bc),'light_switch_pixels':diff(c,dark)})
  effect={4:"normalOn",5:"pbrOn",6:"decalOn",7:"blendOn"}.get(l)
  if effect:
   p.locator("#"+effect).uncheck();off=dec(p.locator("#view").evaluate("(c)=>c.toDataURL()"));p.locator("#"+effect).check();rows[-1]["isolated_effect"]={effect:diff(c,off)};assert diff(c,off)>0
  prev=c;print("level",l,rows[-1],flush=True)
 assert all(x==sigs[0] for x in sigs[:7]) and sigs[7]!=sigs[0] and rows[0]['triangles']>500 and rows[1]['previous_level_pixels']>0 and rows[2]['previous_level_pixels']>0 and not errors
 (q/'test_R4.json').write_text(json.dumps({'rows':rows,'fixed_mesh_signatures':True,'external_requests':len(net),'errors':errors,'scope':'candidate geometric proof; human review pending; no GI/shadow-map'},indent=2))
 print(json.dumps(rows));browser.close()
