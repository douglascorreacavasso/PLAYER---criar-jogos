"""Opt-in isolated QA recipe worker; no game process, saves or native certification."""
import atexit,json,os,queue,subprocess,threading,time,sys,shutil
from pathlib import Path
from project_store import StoreError
ROOT=Path(__file__).resolve().parent.parent
ENGINE=(Path(getattr(sys,'_MEIPASS',Path(__file__).resolve().parent))/'recipe_engine').resolve()
_service=None
_guard=threading.RLock()
class Worker:
    def __init__(self,data,profile):
        self.data=data.resolve()
        profile=profile.resolve()
        if self.data!=profile/"recipe-graph": raise StoreError("Isolated data path required",403)
        if not getattr(sys,"frozen",False) and (not profile.is_relative_to(ROOT) or profile==ROOT): raise StoreError("Source QA data path must be isolated",403)
        self.data.mkdir(parents=True,exist_ok=True)
        self.q=queue.Queue()
        self.log=open(self.data/'worker-stderr.log','ab')
        t=time.perf_counter()
        # Installed Windows retains its system runtime path. Source QA may use
        # the SDK provisioned on the isolated CI runner (Windows or Linux).
        if getattr(sys,'frozen',False):
            dotnet=Path(os.environ.get('ProgramFiles',r'C:\Program Files'))/'dotnet'/'dotnet.exe'
        else:
            name='dotnet.exe' if sys.platform=='win32' else 'dotnet'
            root=os.environ.get('DOTNET_ROOT')
            explicit=Path(root)/name if root else None
            found=shutil.which('dotnet')
            dotnet=explicit if explicit and explicit.is_file() else Path(found) if found else Path(os.environ.get('ProgramFiles',r'C:\Program Files'))/'dotnet'/'dotnet.exe'
        binary=ENGINE/'runtime/recipegraph.dll' if getattr(sys,'frozen',False) else ENGINE/'bin/Release/net10.0/recipegraph.dll'
        if not dotnet.is_file() or not binary.is_file(): self.log.close(); raise StoreError('Recipe engine needs installed .NET 10 runtime and packaged worker',503)
        env={**os.environ,'PLAYER_RECIPE_DATA_ROOT':str(profile)}
        self.proc=subprocess.Popen([str(dotnet),str(binary),'worker',str(ENGINE),str(self.data)],env=env,stdin=subprocess.PIPE,stdout=subprocess.PIPE,stderr=self.log,text=True,encoding='utf-8',creationflags=getattr(subprocess,'CREATE_NO_WINDOW',0))
        threading.Thread(target=self._read,daemon=True).start()
        try:
            ready=self.receive()
            if not ready.get('ready'): raise StoreError("Worker not ready",503)
            self.startup_ms=(time.perf_counter()-t)*1000
        except Exception:
            self.close()
            raise
    def _read(self):
        try:
            for line in self.proc.stdout: self.q.put(line)
        finally: self.q.put(None)
    def receive(self):
        try: line=self.q.get(timeout=15)
        except queue.Empty: raise StoreError("Worker response timeout",503)
        if line is None: raise StoreError("Worker ended",503)
        try: return json.loads(line)
        except ValueError: raise StoreError("Invalid worker reply",503)
    def call(self,b):
        self.proc.stdin.write(json.dumps(b,separators=(',',':'),allow_nan=False)+'\n')
        self.proc.stdin.flush()
        r=self.receive()
        if not r.get('ok'): raise StoreError(r.get('error','Worker rejected request'),400)
        r['workerStartupMs']=self.startup_ms
        return r
    def close(self):
        try:
            if self.proc.poll() is None:
                self.proc.stdin.write('{"command":"shutdown"}\n'); self.proc.stdin.flush(); self.proc.wait(timeout=3)
        except Exception:
            self.proc.terminate(); self.proc.wait(timeout=3)
        finally:
            self.log.close()
def close_service():
    global _service
    with _guard:
        if _service: _service.close(); _service=None
atexit.register(close_service)
def dispatch(data,command,b):
    global _service
    specs={'status':set(),'template':{'family','variant'},'run':{'contract','label','cold','learn'},'reset':{'confirm'},'batch':{'items'}}
    if command not in specs: raise StoreError('Unknown recipe route',404)
    if command=='batch' and set(b)=={'items','learn'} and type(b['learn']) is bool: pass
    elif set(b)!=specs[command]: raise StoreError('Invalid fields',400)
    if command=='template' and (type(b['family']) is not str or type(b['variant']) is not int): raise StoreError('Invalid template',400)
    if command=='run' and (type(b['contract']) is not dict or type(b['label']) is not str or type(b['cold']) is not bool or type(b['learn']) is not bool): raise StoreError('Invalid run contract',400)
    if command=='batch':
        items=b['items']
        if type(items) is not list or not 1<=len(items)<=32 or not all(type(v) is dict and set(v)=={'contract','label','cold'} and type(v['contract']) is dict and type(v['label']) is str and type(v['cold']) is bool for v in items): raise StoreError('Invalid bounded batch',400)
    if command=='reset'  and b['confirm'] is not True: raise StoreError('Explicit confirmation required',400)
    target=(data/'recipe-graph').resolve()
    with _guard:
        if not _service: _service=Worker(target,data)
        if _service.data!=target: raise StoreError('Data isolation mismatch',403)
        try: return _service.call({'command':command,**b})
        except StoreError as e:
            if e.status>=500: close_service()
            raise
        except (OSError,ValueError):
            close_service(); raise StoreError('Recipe worker unavailable',503)
