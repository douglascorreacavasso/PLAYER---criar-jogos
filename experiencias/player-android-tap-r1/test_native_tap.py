import sys,json,threading,urllib.request,urllib.error,hashlib,pathlib,time,base64,struct,io,re,xml.etree.ElementTree as ET
import argparse
p=argparse.ArgumentParser();p.add_argument('--qa-root',required=True);p.add_argument('--sdk-source',required=True);p.add_argument('--java-home',required=True);args=p.parse_args()
root=pathlib.Path(args.qa_root).resolve();lab=root/'candidate/PROGRAMA_V1/web/mobile-lab';sys.path.insert(0,str(lab))
from runtime_server import LocalRuntime,API
from managed_android import ManagedController
from PIL import Image
import numpy as np
controller=ManagedController(str(root/'runtime'),args.sdk_source,'native-tap-qa',args.java_home)
server=LocalRuntime(controller);threading.Thread(target=server.serve_forever,daemon=True).start()
prefix='http://127.0.0.1:'+str(server.server_port)
data={'checks':[],'events':[],'scope':'native framebuffer/tap, own disposable AOSP fixture only; no screenshot stored, no audio, no commercial APK'}
def check(label,ok):
 data['checks'].append({'check':label,'ok':bool(ok)});print(label,ok,flush=True)
 if not ok:raise RuntimeError(label)
def call(action,body=None,headers=None,accept=200):
 h={'Authorization':'Bearer '+server.token,'Content-Type':'application/json'}
 if headers:h.update(headers)
 req=urllib.request.Request(prefix+API+action,json.dumps(body or {}).encode() if not isinstance(body,bytes) else body,h,method='POST')
 try:
  with urllib.request.urlopen(req,timeout=220) as r:status=r.status;result=json.load(r)
 except urllib.error.HTTPError as e:status=e.code;result=json.load(e)
 clean={k:v for k,v in result.items() if k not in ('png_base64','id')}
 # Nested staging object has random session ID, unnecessary in published proof.
 if 'apk' in clean:clean['apk']={k:v for k,v in clean['apk'].items() if k!='id'}
 data['events'].append({'action':action,'status':status,'body':clean})
 print(action,status,result.get('state'),result.get('error',''),flush=True)
 if status!=accept:raise RuntimeError(action+':'+str(clean))
 return result
def state_text(expected):
 # Native independent semantic confirmation in the existing isolated ADB daemon.
 p=controller.session.ready();backend=controller.backend
 path='/data/local/tmp/player-tap-fixture-ui.xml'
 try:
  r=backend.run(p+['shell','uiautomator','dump',path],30)
  if r.returncode:raise RuntimeError('uiautomator dump failed')
  r=backend.run(p+['shell','cat',path],15)
  if r.returncode:raise RuntimeError('uiautomator read failed')
  node=ET.fromstring(r.stdout.strip())
  nodes=[x for x in node.iter('node') if x.attrib.get('package')=='com.player.lab.tap' and x.attrib.get('text')==expected]
  return len(nodes)==1
 finally:
  backend.run(p+['shell','rm','-f',path],15)
def screen():
 r=call('screen');b=base64.b64decode(r.pop('png_base64'),validate=True)
 sha=hashlib.sha256(b).hexdigest()
 with Image.open(io.BytesIO(b)) as i:
  i.load();arr=np.asarray(i.convert('RGB').resize((64,64)),dtype=np.int16)
 check('real PNG framebuffer verified',r['state']=='live-screen' and r['android_real_transport'] and not r['stored'] and b[:8]==b'\x89PNG\r\n\x1a\n' and r['width']>100 and r['height']>100)
 data['events'][-1]['png_sha256']=sha;data['events'][-1]['byte_count']=len(b)
 return r,arr,sha
try:
 # Prior lifecycle setup not new checks: only used to enable the new gate.
 pf=call('managed-preflight')
 if pf['blockers']:raise RuntimeError('preflight blocked')
 s=call('managed-start',{'confirmed':True})
 if not s['android_real_transport']:raise RuntimeError('not real transport')
 apk=(root/'tap-fixture/PLAYER-tap-fixture.apk').read_bytes();sha=hashlib.sha256(apk).hexdigest();pkg='com.player.lab.tap'
 a=call('stage',apk,{'Content-Type':'application/vnd.android.package-archive','X-APK-Package':pkg,'X-APK-SHA256':sha,'X-APK-Authorization':'own-or-authorized'})['apk']
 call('install',{'id':a['id'],'sha256':sha,'signers':a['signers'],'confirmed':True})
 call('launch',{'package':pkg,'confirmed':True});time.sleep(1)
 check('independent native accessibility READY state',state_text('PLAYER TAP READY'))
 s,b,bsha=screen()
 x,y=s['width']//2,s['height']//2
 check('wrong framebuffer ID refused',call('screen-tap',{'screen_id':'wrong','x':x,'y':y,'confirmed':True},accept=422)['error']=='invalid-or-stale-screen-coordinate')
 check('unconfirmed input refused',call('screen-tap',{'screen_id':s['id'],'x':x,'y':y,'confirmed':False},accept=422)['error']=='invalid-or-stale-screen-coordinate')
 check('out-of-bounds input refused',call('screen-tap',{'screen_id':s['id'],'x':s['width'],'y':y,'confirmed':True},accept=422)['error']=='invalid-or-stale-screen-coordinate')
 t=call('screen-tap',{'screen_id':s['id'],'x':x,'y':y,'confirmed':True})
 check('native tap delivered',t['state']=='tap-sent' and t['android_real_transport'])
 check('replay refused after tap',call('screen-tap',{'screen_id':s['id'],'x':x,'y':y,'confirmed':True},accept=422)['error']=='fresh-screen-required')
 time.sleep(.7);check('independent native accessibility VERIFIED state',state_text('PLAYER TAP VERIFIED'))
 q,c,csha=screen();diff=np.abs(c-b);metric=float(diff.mean())
 check('framebuffer changed in response to tap',bsha!=csha and metric>8)
 data['frame_comparison']={'before_sha256':bsha,'after_sha256':csha,'mean_abs_rgb_difference_64x64':metric,'before_dimensions':[s['width'],s['height']],'after_dimensions':[q['width'],q['height']],'frames_stored':False}
 # Confirm stale timestamp gate without crossing time threshold with test state changes.
 time.sleep(21)
 check('expired framebuffer ID refused',call('screen-tap',{'screen_id':q['id'],'x':x,'y':y,'confirmed':True},accept=422)['error']=='invalid-or-stale-screen-coordinate')
 call('uninstall',{'package':pkg,'confirmed':True})
except BaseException as e:
 data['failure']=str(e);print('FAIL',e,flush=True)
finally:
 try:
  result=call('managed-stop',{'confirmed':True})
  data['cleanup']=result;check('private session removed; SDK preserved',result['state']=='private-session-removed' and controller.owned_path is None)
 except BaseException as e:data['cleanup_error']=str(e)
 try:controller.close()
 except BaseException:pass
 server.shutdown();server.server_close()
 data['passed']=sum(bool(c['ok']) for c in data['checks'])
 data['total']=len(data['checks']);(root/'native-tap-proof.json').write_text(json.dumps(data,ensure_ascii=False,indent=2),encoding='utf8')
 print('NEW CHECKS',data['passed'],'/',data['total'],flush=True)
