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
        result={"status":"PASS","version":TAG,"updateStatus":update_status,"frozen":bool(getattr(sys,"frozen",False)),"dataDir":os.environ["PLAYER_DATA_DIR"],"assets":files,"existingProject":existed,"projectRevision":saved["_rev"]}
        Path(report).write_text(json.dumps(result,ensure_ascii=False,indent=2),encoding="utf-8")
    finally:stop_server(http,thread)

def principal():
    if len(sys.argv)==3 and sys.argv[1]=="--self-test":
        self_test(sys.argv[2]);return 0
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
