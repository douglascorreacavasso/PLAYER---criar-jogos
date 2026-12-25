"""Starts the existing PLAYER static web UI plus optional local, authenticated Android runtime.
Nothing is installed/launched on startup; only explicit UI controls can call a configured disposable AVD.
"""
import argparse, hmac, json, re, secrets, threading
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import unquote,urlsplit
from android_runtime import Guard,MAX_APK,SCHEMA
from managed_android import ManagedController
from android_bundle_audit import MAX_UPLOAD
WEB=Path(__file__).resolve().parent.parent
API='/mobile-lab/android-api/'
MAX_JSON=8192
def pairs(seq):
 d={}
 for k,v in seq:
  if k in d:raise ValueError('duplicate')
  d[k]=v
 return d
def decode(b):
 return json.loads(b.decode('utf8'),object_pairs_hook=pairs,parse_constant=lambda _:(_ for _ in ()).throw(ValueError('nonfinite')))
class LocalRuntime(ThreadingHTTPServer):
 daemon_threads=True
 request_queue_size=8
 def __init__(self,runtime,port=0,token=None):
  self.runtime=runtime;self.token=token or secrets.token_urlsafe(32);self.slots=threading.BoundedSemaphore(6)
  super().__init__(('127.0.0.1',port),Handler)
 def process_request(self,request,address):
  if not self.slots.acquire(False):self.shutdown_request(request);return
  try:super().process_request(request,address)
  except BaseException:self.slots.release();raise
 def process_request_thread(self,request,address):
  try:super().process_request_thread(request,address)
  finally:self.slots.release()
class Handler(SimpleHTTPRequestHandler):
 timeout=15
 server_version='PLAYER-Android-Lab'
 sys_version=''
 def __init__(self,*a,**kw):super().__init__(*a,directory=str(WEB),**kw)
 def log_message(self,*_):pass
 def end_headers(self):
  self.send_header('X-Content-Type-Options','nosniff');self.send_header('Referrer-Policy','no-referrer');self.send_header('X-Frame-Options','DENY')
  super().end_headers()
 def j(self,n,d):
  b=json.dumps(d,ensure_ascii=False,allow_nan=False,separators=(',',':')).encode('utf8')
  self.close_connection=True;self.send_response(n);self.send_header('Content-Type','application/json; charset=utf8');self.send_header('Content-Length',str(len(b)));self.send_header('Cache-Control','no-store');self.send_header('Connection','close');self.end_headers()
  if self.command!='HEAD':
   try:self.wfile.write(b)
   except (BrokenPipeError,ConnectionResetError):pass
 def one(self,k):
  v=self.headers.get_all(k,[])
  if len(v)>1:raise Guard('ambiguous-header')
  return v[0] if v else None
 def boundary(self):
  host='127.0.0.1:'+str(self.server.server_port)
  if self.one('Host')!=host:raise Guard('invalid-host')
  origin=self.one('Origin')
  if origin is not None and origin!='http://'+host:raise Guard('invalid-origin')
  if self.headers.get_all('Transfer-Encoding'):raise Guard('transfer-encoding-not-allowed')
 def check_token(self):
  if not hmac.compare_digest((self.one('Authorization') or '').encode(),('Bearer '+self.server.token).encode()):raise Guard('local-token-required')
 def size(self,maxsize):
  s=self.one('Content-Length')
  if s is None or not re.fullmatch(r'[0-9]{1,10}',s):raise Guard('content-length-required')
  n=int(s)
  if not 0<n<=maxsize:raise Guard('body-size-limit')
  return n
 def handle_post(self):
  self.boundary();self.check_token()
  if not self.path.startswith(API):raise Guard('unknown-api-route')
  action=self.path[len(API):]
  if action=='stage':
   if self.one('Content-Type')!='application/vnd.android.package-archive':raise Guard('apk-content-type-required')
   n=self.size(MAX_APK)
   with self.server.runtime.lock:out=self.server.runtime.stage(self.rfile,n,self.one('X-APK-Package'),self.one('X-APK-SHA256'),self.one('X-APK-Authorization'))
  elif action=='bundle-audit':
   if self.one('Content-Type')!='application/octet-stream':raise Guard('bundle-content-type-required')
   n=self.size(MAX_UPLOAD)
   with self.server.runtime.lock:out=self.server.runtime.bundle_audit(self.rfile,n,self.one('X-APK-Kind'),self.one('X-APK-Package'),self.one('X-APK-SHA256'),self.one('X-APK-Authorization'),self.one('X-APK-Signers'))
  else:
   if self.one('Content-Type')!='application/json':raise Guard('json-content-type-required')
   n=self.size(MAX_JSON);b=self.rfile.read(n)
   if len(b)!=n:raise Guard('truncated-json')
   try:d=decode(b)
   except (ValueError,UnicodeError,RecursionError):raise Guard('invalid-json') from None
   out=self.server.runtime.dispatch(action,d)
  self.j(200,out)
 def do_POST(self):
  try:self.handle_post()
  except Guard as e:
   msg=str(e);code=401 if msg=='local-token-required' else 403 if msg in ('invalid-host','invalid-origin') else 422
   self.j(code,{'schema':SCHEMA,'state':'blocked','error':msg})
  except (OSError,ValueError,RuntimeError):self.j(422,{'schema':SCHEMA,'state':'blocked','error':'local-runtime-failure'})
  except Exception:self.j(500,{'schema':SCHEMA,'state':'blocked','error':'unexpected-local-runtime-failure'})
 def safe_get(self,head=False):
  try:
   self.boundary()
   if self.one('Content-Length') not in (None,'0'):raise Guard('unexpected-body')
   path=unquote(urlsplit(self.path).path)
   if path.startswith(API):return self.j(405,{'state':'blocked','error':'use-authenticated-post'})
   if any(x.startswith('.') for x in path.split('/') if x):raise Guard('hidden-or-parent-path')
   file=Path(self.translate_path(path))
   if file.is_dir():
    if not (file/'index.html').is_file():return self.j(404,{'state':'blocked','error':'not-found'})
    file=file/'index.html'
   if not file.is_file() or not file.resolve().is_relative_to(WEB.resolve()) or file.suffix.lower() not in ('.html','.js','.css','.json','.svg','.png','.jpg','.jpeg','.webp','.ico','.woff','.woff2','.ttf','.mp3','.wav','.ogg','.md','.txt','.wasm','.cs'):
    return self.j(404,{'state':'blocked','error':'not-found'})
   # Static assets remain served by PLAYER's native web paths.
   return super().do_HEAD() if head else super().do_GET()
  except (Guard,OSError,ValueError):return self.j(403,{'state':'blocked','error':'invalid-local-request'})
 def do_GET(self):return self.safe_get()
 def do_HEAD(self):return self.safe_get(True)
 def do_OPTIONS(self):return self.j(405,{'state':'blocked','error':'cross-origin-not-supported'})
 def list_directory(self,path):self.j(404,{'state':'blocked','error':'not-found'})
def main():
 p=argparse.ArgumentParser(description=__doc__)
 p.add_argument('--port',type=int,default=0)
 p.add_argument('--runtime-root',required=True,help='Absolute dedicated PLAYER cache directory (new or marked).')
 p.add_argument('--sdk-source',help='Absolute installed official SDK fallback. Read-only use; no global PATH edits.')
 p.add_argument('--java-home',help='Optional explicit installed Java home.')
 p.add_argument('--project',default='mobile-test')
 a=p.parse_args()
 try:s=ManagedController(a.runtime_root,a.sdk_source,a.project,a.java_home)
 except Guard as e:print('BLOCKED:',str(e));return 2
 try:
  with LocalRuntime(s,a.port) as server:
   print('PLAYER Mobile AOSP: http://127.0.0.1:'+str(server.server_port)+'/mobile-lab/index.html',flush=True)
   print('Token desta sessão (cole somente na bancada local): '+server.token,flush=True)
   try:server.serve_forever()
   except KeyboardInterrupt:pass
 finally:s.close()
 return 0
if __name__=='__main__':raise SystemExit(main())
