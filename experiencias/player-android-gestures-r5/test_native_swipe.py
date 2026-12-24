import sys,json,threading,urllib.request,urllib.error,hashlib,pathlib,time,base64,math,statistics
import argparse
p=argparse.ArgumentParser();p.add_argument('--qa-root',required=True);p.add_argument('--sdk-source',required=True);p.add_argument('--java-home',required=True);args=p.parse_args()
root=pathlib.Path(args.qa_root).resolve();lab=root/'swipe-candidate/PROGRAMA_V1/web/mobile-lab';sys.path.insert(0,str(lab))
from runtime_server import LocalRuntime,API
from managed_android import ManagedController
controller=ManagedController(str(root/'runtime'),args.sdk_source,'native-swipe-qa',args.java_home)
server=LocalRuntime(controller);threading.Thread(target=server.serve_forever,daemon=True).start()
prefix='http://127.0.0.1:'+str(server.server_port)
data={'checks':[],'events':[],'gesture_observations':[],'scope':'Native single-pointer swipe through PLAYER; independent author fixture MotionEvent log; no screenshots/audio retained; no commercial APK'}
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
 if 'apk' in clean:clean['apk']={k:v for k,v in clean['apk'].items() if k!='id'}
 data['events'].append({'action':action,'status':status,'body':clean})
 print(action,status,result.get('state'),result.get('error',''),flush=True)
 if status!=accept:raise RuntimeError(action+':'+str(clean))
 return result
def screen():
 result=call('screen');raw=base64.b64decode(result.pop('png_base64'),validate=True)
 if not result['android_real_transport'] or result['stored'] or raw[:8]!=b'\x89PNG\r\n\x1a\n':raise RuntimeError('no real framebuffer')
 data['events'][-1]['png_sha256']=hashlib.sha256(raw).hexdigest()
 return result
def logs():
 # Read only events written by our disposable fixture PID; no global log clear or host access.
 p=controller.session.ready();backend=controller.backend
 q=backend.run(p+['shell','pidof','com.player.lab.swipe'],10)
 pid=q.stdout.strip()
 if q.returncode or not pid.isdigit():raise RuntimeError('fixture process not verified')
 q=backend.run(p+['shell','logcat','-d','-v','raw','--pid='+pid,'-s','PLAYER_SWIPE_PROOF:I','*:S'],20)
 if q.returncode:raise RuntimeError('fixture log read failed')
 return [json.loads(l.strip()) for l in q.stdout.splitlines() if l.strip().startswith('{')]
def proof(obs,b):
 arr=obs['events'];xs=[z[2] for z in arr];ys=[z[3] for z in arr];times=[z[1] for z in arr]
 x1,y1,x2,y2=(b[k] for k in ('x1','y1','x2','y2'));dx=x2-x1;dy=y2-y1;length=math.hypot(dx,dy)
 proj=[((x-x1)*dx+(y-y1)*dy)/(length*length) for x,y in zip(xs,ys)]
 deviations=[abs((x-x1)*dy-(y-y1)*dx)/length for x,y in zip(xs,ys)]
 return {'requested':{k:b[k] for k in ('x1','y1','x2','y2','duration_ms')},'observed_events':arr,'observed_duration_ms':times[-1],'sample_count':len(arr),'max_pointers':obs['maxPointers'],'endpoint_error_px':[math.hypot(xs[0]-x1,ys[0]-y1),math.hypot(xs[-1]-x2,ys[-1]-y2)],'path_max_deviation_px':max(deviations),'progress_non_decreasing':all(b>=a-.02 for a,b in zip(proj,proj[1:])),'timestamp_monotonic':all(b>=a for a,b in zip(times,times[1:])),'first_last_actions':[arr[0][0],arr[-1][0]],'move_events':sum(x[0]==2 for x in arr)}
def gesture(s,coords,duration,expected):
 b={'screen_id':s['id'],'x1':coords[0],'y1':coords[1],'x2':coords[2],'y2':coords[3],'duration_ms':duration,'confirmed':True}
 result=call('screen-swipe',b);check('swipe delivered '+str(expected),result['state']=='swipe-sent' and result['android_real_transport'])
 time.sleep(.6);l=logs();check('fixture gesture count '+str(expected),len(l)==expected)
 r=proof(l[-1],b);data['gesture_observations'].append(r)
 check('app DOWN/MOVE/UP and pointer count '+str(expected),r['first_last_actions']==[0,1] and r['move_events']>=3 and r['max_pointers']==1)
 check('endpoint error <= 12px '+str(expected),max(r['endpoint_error_px'])<=12)
 check('path deviation <= 20px; no reversal '+str(expected),r['path_max_deviation_px']<=20 and r['progress_non_decreasing'])
 check('timestamps monotonic and duration within 180ms '+str(expected),r['timestamp_monotonic'] and abs(r['observed_duration_ms']-duration)<=180)
 return b
try:
 if call('managed-preflight')['blockers']:raise RuntimeError('preflight blocked')
 if not call('managed-start',{'confirmed':True})['android_real_transport']:raise RuntimeError('not real')
 cp=call('gesture-capabilities');check('single pointer capability truthful',cp['swipe'] and not cp['multitouch'])
 check('unhomologated multitouch rejected',call('screen-multitouch',{},accept=422)['error']=='multi-touch-not-homologated')
 apk=(root/'swipe-fixture/PLAYER-swipe-fixture.apk').read_bytes();sha=hashlib.sha256(apk).hexdigest();pkg='com.player.lab.swipe'
 a=call('stage',apk,{'Content-Type':'application/vnd.android.package-archive','X-APK-Package':pkg,'X-APK-SHA256':sha,'X-APK-Authorization':'own-or-authorized'})['apk']
 call('install',{'id':a['id'],'sha256':sha,'signers':a['signers'],'confirmed':True});call('launch',{'package':pkg,'confirmed':True});time.sleep(.7)
 s=screen();data['viewport']=[s['width'],s['height']]
 b={'screen_id':s['id'],'x1':270,'y1':650,'x2':770,'y2':1220,'duration_ms':600,'confirmed':True}
 for label,override in [('wrong frame',{'screen_id':'wrong'}),('unconfirmed',{'confirmed':False}),('out of bounds',{'x2':s['width']}),('too short duration',{'duration_ms':99}),('too long duration',{'duration_ms':2001}),('bool coordinate',{'x1':True}),('zero displacement',{'x2':b['x1'],'y2':b['y1']})]:
  check('guard '+label,call('screen-swipe',{**b,**override},accept=422)['error']=='invalid-or-stale-screen-swipe')
 b=gesture(s,(270,650,770,1220),600,1)
 check('consumed frame cannot replay',call('screen-swipe',b,accept=422)['error']=='fresh-screen-required')
 s=screen();gesture(s,(780,1250,290,720),900,2)
 s=screen();time.sleep(21)
 check('stale screen refused',call('screen-swipe',{**b,'screen_id':s['id']},accept=422)['error']=='invalid-or-stale-screen-swipe')
 call('uninstall',{'package':pkg,'confirmed':True})
except BaseException as e:
 data['failure']=str(e);print('FAIL',e,flush=True)
finally:
 try:
  result=call('managed-stop',{'confirmed':True});data['cleanup']=result;check('private session removed; SDK retained',result['state']=='private-session-removed' and controller.owned_path is None)
 except BaseException as e:data['cleanup_error']=str(e)
 try:controller.close()
 except BaseException:pass
 server.shutdown();server.server_close()
 data['passed']=sum(bool(c['ok']) for c in data['checks']);data['total']=len(data['checks']);(root/'native-swipe-proof.json').write_text(json.dumps(data,ensure_ascii=False,indent=2),encoding='utf8');print('NEW CHECKS',data['passed'],'/',data['total'],flush=True)
