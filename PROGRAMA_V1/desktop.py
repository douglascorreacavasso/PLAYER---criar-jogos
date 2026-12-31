# -*- coding: utf-8 -*-
"""PLAYER desktop: isolated local server, native window, browser-app fallback."""
import hashlib
import json
import os
import subprocess
import sys
import threading
import time
import urllib.request
import urllib.error
from pathlib import Path
from player_version import TAG

def start_server():
    import servidor
    servidor.garantir()
    http=servidor.ThreadingHTTPServer(("127.0.0.1",0),servidor.Tratador)
    thread=threading.Thread(target=http.serve_forever,daemon=True)
    thread.start()
    return http,thread,"http://127.0.0.1:%d" % http.server_port

def stop_server(http,thread):
    http.shutdown()
    http.server_close()
    thread.join(5)
    try:
        from recipe_graph_service import close_service
        close_service()
    except ImportError:
        pass

def navegador_de_app(url):
    candidates=[
        r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
        r"C:\Program Files\Microsoft\Edge\Application\msedge.exe",
        r"C:\Program Files (x86)\Google\Chrome\Application\chrome.exe",
        r"C:\Program Files\Google\Chrome\Application\chrome.exe",
        os.path.expandvars(r"%LOCALAPPDATA%\Programs\Opera\opera.exe"),
    ]
    exe=next((p for p in candidates if os.path.exists(p)),None)
    if not exe:return False
    profile=os.path.join(os.environ.get("LOCALAPPDATA") or os.path.expanduser("~"),"PLAYER_app")
    with subprocess.Popen([exe,"--app="+url,"--user-data-dir="+profile,"--window-size=1280,860","--no-first-run"]) as window:
        try:window.wait()
        except KeyboardInterrupt:window.terminate()
    return True

def self_test(report):
    """Installer verification only; never writes into a real user's profile."""
    if not os.environ.get("PLAYER_DATA_DIR"):
        raise RuntimeError("PLAYER_DATA_DIR de teste obrigatório")
    http,thread,url=start_server()
    try:
        with urllib.request.urlopen(url+"/api/player/update/status",timeout=10) as response:
            update_status=json.load(response)
            if update_status["version"]!=TAG or update_status["enabled"]!=bool(getattr(sys,"frozen",False) and sys.platform=="win32"):
                raise RuntimeError("Contrato de atualização inválido")
        files={}
        for name in ["index.html","studio-bridge.html","studio-runtime/workspace-player.html","engines/studio_material_bridge.js","engines/studio_world_bridge.js","engines/mesh_gpu.js","engines/update_ui.js"]:
            with urllib.request.urlopen(url+"/"+name,timeout=10) as response:
                data=response.read()
                if response.status!=200 or not data:raise RuntimeError("Recurso indisponível: "+name)
                files[name]=hashlib.sha256(data).hexdigest()
        def post(route,obj):
            request=urllib.request.Request(url+route,json.dumps(obj).encode(),{"Content-Type":"application/json"})
            with urllib.request.urlopen(request,timeout=10) as response:return json.load(response)
        rows=post("/api/player/projetos",{})["projetos"]
        existed=any(x["id"]=="r45-installer-proof" for x in rows)
        if not existed:post("/api/player/projeto/salvar",{"projeto":{"id":"r45-installer-proof","nome":"Prova R45","marker":"persistente"}})
        saved=post("/api/player/projeto/ler",{"id":"r45-installer-proof"})["projeto"]
        if saved.get("marker")!="persistente":raise RuntimeError("Dados anteriores não preservados")
        def recipe(route,obj):
            request=urllib.request.Request(url+"/api/player/recipe-graph/"+route,json.dumps(obj).encode(),{"Content-Type":"application/json","Origin":url})
            with urllib.request.urlopen(request,timeout=20) as response:return json.load(response)
        # The source quality gate intentionally does not enable a platform-
        # specific, opt-in recipe worker. Check its actual refusal rather
        # than treating the absent Windows runtime as core HTTP failure.
        # Frozen builds and explicitly enabled source QA remain strict.
        if not getattr(sys,"frozen",False) and os.environ.get("PLAYER_RECIPE_GRAPH")!="1":
            try:
                recipe("status",{})
            except urllib.error.HTTPError as e:
                error=json.loads(e.read())
                if e.code != 503 or error.get("erro") != "Candidato isolado desativado":
                    raise
                recipe_graph={"status":"ABSTAINED_DISABLED_SOURCE","httpStatus":503,
                    "nativeValidated":False,"microtest":None}
            else:
                raise RuntimeError("Worker de receitas habilitado sem opt-in")
        else:
            recipe_status=recipe("status",{})
            contract=recipe("template",{"family":"hay-world","variant":0})["contract"]
            micro=recipe("run",{"contract":contract,"label":"player-installer-isolated","cold":True,"learn":False})["report"]
            if not recipe_status["ok"] or micro["outcome"]!="PASSED_MICROTEST" or micro["nativeValidated"]:
                raise RuntimeError("Bancada de receitas invalida")
            recipe_graph={"status":recipe_status,"microtest":micro}
        result={"recipeGraph":recipe_graph,"status":"PASS","version":TAG,"updateStatus":update_status,"frozen":bool(getattr(sys,"frozen",False)),"dataDir":os.environ["PLAYER_DATA_DIR"],"assets":files,"existingProject":existed,"projectRevision":saved["_rev"]}
        Path(report).write_text(json.dumps(result,ensure_ascii=False,indent=2),encoding="utf-8")
    finally:stop_server(http,thread)

def serve_test(report):
    """Explicit isolated GUI QA server; never reaches browser fallback."""
    profile=Path(os.environ.get("PLAYER_DATA_DIR","")).resolve()
    dest=Path(report).resolve()
    if os.environ.get("PLAYER_RECIPE_TEST_SERVER")!="1" or not os.environ.get("PLAYER_DATA_DIR") or dest.parent!=profile or dest.name!="ready.json":
        raise RuntimeError("Perfil QA explicito obrigatorio")
    profile.mkdir(parents=True,exist_ok=True)
    if dest.exists() or (profile/"stop.flag").exists():raise RuntimeError("Perfil QA ja usado")
    http,thread,url=start_server()
    try:
        dest.write_text(json.dumps({"url":url,"version":TAG,"pid":os.getpid(),"frozen":bool(getattr(sys,"frozen",False))}),encoding="utf-8")
        end=time.monotonic()+180
        while not (profile/"stop.flag").exists() and time.monotonic()<end:time.sleep(.1)
    finally:stop_server(http,thread)
    return 0

def principal():
    if len(sys.argv)==3 and sys.argv[1]=="--serve-test":return serve_test(sys.argv[2])
    if len(sys.argv)>=2 and sys.argv[1]=="--self-test":
        # Invalid QA invocations must not fall through to a GUI. Frozen
        # windowed builds must return an error, not an invisible dialog.
        if len(sys.argv)!=3 or not os.environ.get("PLAYER_DATA_DIR"):
            return 2
        try:
            self_test(sys.argv[2])
            return 0
        except Exception as exc:
            failure={"status":"FAIL","version":TAG,"frozen":bool(getattr(sys,"frozen",False)),
                     "errorType":type(exc).__name__,"error":str(exc)[:1000]}
            if isinstance(exc,urllib.error.HTTPError):
                try:
                    failure["httpStatus"]=exc.code
                    failure["httpError"]=exc.read(2048).decode("utf-8","replace")
                except Exception:
                    pass
            try:
                Path(sys.argv[2]).write_text(json.dumps(failure,ensure_ascii=False,indent=2),encoding="utf-8")
            except Exception:
                pass
            if sys.stderr is not None:
                print(json.dumps(failure,ensure_ascii=True),file=sys.stderr)
            return 1
    http,thread,url=start_server()
    try:
        try:
            import webview
            webview.settings["ALLOW_DOWNLOADS"] = True
            webview.create_window("PLAYER - criar jogos",url,width=1280,height=860)
            webview.start()
            return 0
        except Exception:
            pass
        if navegador_de_app(url):return 0
        import webbrowser
        webbrowser.open(url)
        # In the browser-only fallback leave server alive until interruption.
        while True:time.sleep(1)
    except KeyboardInterrupt:return 0
    finally:stop_server(http,thread)

if __name__=="__main__":
    sys.exit(principal())
