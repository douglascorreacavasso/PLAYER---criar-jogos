"""Matched portrait viewport, separate VOTRA metrics. These are not perceptual realism scores."""
from pathlib import Path
import importlib.util,os,json,cv2,numpy as np
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
web=root/'PROGRAMA_V1/web'
out=root/'evidencias/vale'
optics=Path(os.getenv('VOTRA_SRC',Path.home()/'AppData/Local/Programs/VOTRA'))/'votra/optics.py'
spec=importlib.util.spec_from_file_location('optics',optics)
v=importlib.util.module_from_spec(spec);spec.loader.exec_module(v)
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='msedge',headless=True,args=['--enable-unsafe-swiftshader'])
 p=b.new_page(viewport=dict(width=1300,height=1040),reduced_motion='reduce')
 shots=[]
 for title,selector in [('vigilia','#portrait'),('vale','aside')]:
  p.goto((web/(title+'.html')).as_uri())
  if title=='vigilia':
   p.add_style_tag(content='#stage{height:840px!important}#portrait{width:400px!important;height:450px!important;top:8px!important;left:5px!important}#portrait span{display:none}')
  else:
   p.add_style_tag(content='main{grid-template-columns:400px auto}aside{height:450px!important}#bio{display:none}')
  p.wait_for_timeout(950)
  from base64 import b64encode
  shots.append(b64encode(p.locator(selector).screenshot()).decode())
 p.set_viewport_size(dict(width=800,height=495))
 p.set_content('<body style="margin:0;background:#213035;color:white;text-align:center;font:18px/45px Segoe UI"><div style="display:flex">'+''.join('<div>'+label+'<img style="display:block" width="400" height="450" src="data:image/png;base64,'+shot+'"></div>' for label,shot in zip(['Vigília Boreal','A Guarda do Vale'],shots))+'</div></body>')
 p.screenshot(path=out/'comparacao.png')
 b.close()
img=cv2.imread(str(out/'comparacao.png'))
data={name:v.optical_quality(np.ascontiguousarray(img[45:,i*400:(i+1)*400,::-1])) for i,name in enumerate(['vigilia_jogo','vale_jogo'])}
print(data)
(root/'experiencias/vale_votra.json').write_text(json.dumps(data,indent=2)+'\n',encoding='utf8')
