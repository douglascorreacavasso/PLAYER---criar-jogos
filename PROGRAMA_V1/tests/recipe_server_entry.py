import sys,os,threading,json
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
import servidor as s
from recipe_graph_service import close_service
s.garantir()
h=s.ThreadingHTTPServer(('127.0.0.1',0),s.Tratador)
def stop():
    sys.stdin.readline(); h.shutdown()
threading.Thread(target=stop,daemon=True).start()
print(json.dumps({'port':h.server_port}),flush=True)
try: h.serve_forever()
finally: h.server_close(); close_service()
