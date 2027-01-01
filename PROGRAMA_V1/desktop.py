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
        recipe_status=recipe("status",{})
        contract=recipe("template",{"family":"hay-world","variant":0})["contract"]
        micro=recipe("run",{"contract":contract,"label":"player-installer-isolated","cold":True,"learn":False})["report"]
        if not recipe_status["ok"] or micro["outcome"]!="PASSED_MICROTEST" or micro["nativeValidated"]:
            raise RuntimeError("Bancada de receitas invalida")
        result={"recipeGraph":{"status":recipe_status,"microtest":micro},"status":"PASS","version":TAG,"updateStatus":update_status,"frozen":bool(getattr(sys,"frozen",False)),"dataDir":os.environ["PLAYER_DATA_DIR"],"assets":files,"existingProject":existed,"projectRevision":saved["_rev"]}
        Path(report).write_text(json.dumps(result,ensure_ascii=False,indent=2),encoding="utf-8")
    finally:stop_server(http,thread)

def abre_janela_nativa(url):
    import webview
    class Janela:
        def minimizar(self):
            janela.minimize()
            return True
        def alternar(self):
            if sys.platform == 'win32':
                from System.Windows.Forms import FormWindowState
                if janela.native.WindowState == FormWindowState.Maximized:
                    janela.restore()
                else:
                    janela.maximize()
                return True
            return False
        def fechar(self):
            janela.destroy()
            return True
        def arrastar(self):
            if sys.platform != 'win32':
                return False
            import ctypes
            from System import Action
            n = janela.native
            def drag():
                ctypes.windll.user32.ReleaseCapture()
                ctypes.windll.user32.SendMessageW(int(n.Handle.ToInt64()), 0xA1, 2, 0)
            n.BeginInvoke(Action(drag))
            return True
        def redimensionar(self, w, h):
            janela.resize(max(200, min(8192, int(w))), max(100, min(8192, int(h))))
            return True

    def moldura(sender=None, args=None):
        from System.Drawing import Region
        from System.Drawing.Drawing2D import GraphicsPath
        from System.Windows.Forms import FormWindowState
        n = janela.native
        old = n.Region
        if n.WindowState == FormWindowState.Maximized:
            n.Region = None
        else:
            w, h = int(n.Width), int(n.Height)
            if w < 30 or h < 30:
                return
            r = 14
            g = GraphicsPath()
            g.AddArc(0, 0, 2*r, 2*r, 180, 90)
            g.AddLine(r, 0, w-r, 0)
            g.AddArc(w-2*r, 0, 2*r, 2*r, 270, 90)
            g.AddLine(w,r,w,h-r)
            g.AddArc(w-2*r,h-2*r,2*r,2*r,0,90)
            g.AddLine(w-r,h,r,h)
            g.AddArc(0,h-2*r,2*r,2*r,90,90)
            g.AddLine(0,h-r,0,r)
            g.CloseFigure()
            n.Region = Region(g)
            g.Dispose()
        if old is not None:
            old.Dispose()

    def decoracao():
        if sys.platform != 'win32':
            return
        try:
            from System import Action
            n = janela.native
            def configure():
                n.Resize += moldura
                moldura()
            if not getattr(decoracao, 'aplicada', False):
                decoracao.aplicada = True
                n.BeginInvoke(Action(configure))
        except Exception as e:
            print('Moldura nativa: ' + repr(e),file=sys.stderr) if sys.stderr else None

    janela = webview.create_window("PLAYER - criar jogos", url, width=1280, height=860,
                          min_size=(200, 100), frameless=sys.platform=='win32',
                          easy_drag=False, js_api=Janela(),
                          background_color="#12141A")
    def controles():
        if sys.platform == 'win32':
            try:
                janela.evaluate_js("""
(() => {
 const top=document.querySelector('.topbar, header, .header, #header, .toolbar') || document.body, brand=top.querySelector('.brand, b, strong, h1, .logo, .title');
 if(!top || document.getElementById('player-native-window-controls'))return false;
 const css=document.createElement('style');css.id='player-native-window-style';
 css.textContent='.player-native-window-controls{display:flex;flex-shrink:0;align-items:center;margin-left:5px;border-left:1px solid #33475b;padding-left:6px;gap:3px}.player-native-window-controls button{color:#a5b8c9;background:transparent;border:1px solid transparent;border-radius:5px;width:28px;height:28px;cursor:pointer;font-size:15px}.player-native-window-controls button:hover{border-color:#426b85;background:#243e55}.player-native-window-controls button[data-win="close"]:hover{background:#a44254;color:white}.player-native-resize{position:fixed;right:0;bottom:0;width:12px;height:12px;cursor:nwse-resize;z-index:2147483647;background:linear-gradient(135deg,transparent 45%,#426b85 45%,#426b85 57%,transparent 57%,transparent 71%,#426b85 71%,#426b85 83%,transparent 83%)}';
 document.head.append(css);
 const bar=document.createElement('div');bar.id='player-native-window-controls';bar.className='player-native-window-controls';
 for(const [id,label,text,method] of [['min','Minimizar','−','minimizar'],['max','Maximizar ou restaurar','□','alternar'],['close','Fechar','×','fechar']]){
   const b=document.createElement('button');b.type='button';b.dataset.win=id;b.title=label;b.setAttribute('aria-label',label);b.textContent=text;
   b.addEventListener('click',()=>window.pywebview?.api?.[method]?.());bar.append(b);
 }
 if(top===document.body){bar.style.cssText='position:fixed;right:8px;top:6px;z-index:2147483646;background:#12141a';}else{bar.style.marginLeft='auto'}top.append(bar);const drag=brand||bar;drag.style.cursor='move';drag.addEventListener('mousedown',e=>{if(e.button===0&&!e.target.closest('button'))window.pywebview?.api?.arrastar?.()});
 const grip=document.createElement('div');grip.className='player-native-resize';grip.setAttribute('aria-label','Redimensionar janela');document.body.append(grip);
 grip.addEventListener('pointerdown',e=>{if(e.button!==0)return; e.preventDefault(); const start=[e.screenX,e.screenY,innerWidth,innerHeight];grip.setPointerCapture(e.pointerId);const finish=f=>{grip.removeEventListener('pointerup',finish);window.pywebview?.api?.redimensionar?.(start[2]+f.screenX-start[0],start[3]+f.screenY-start[1])};grip.addEventListener('pointerup',finish,{once:true})});
 return true;
})()
""")
            except Exception as e:
                print('Controles nativos: ' + repr(e),file=sys.stderr) if sys.stderr else None
    janela.events.loaded += decoracao
    janela.events.loaded += controles
    webview.start()

def self_test_profiles(report):
    # This path is explicitly QA-only and refuses live player data.
    root=Path(os.environ.get("PLAYER_DATA_DIR","")).resolve()
    if not os.environ.get("PLAYER_DATA_DIR") or os.environ.get("PLAYER_QA_MODE")!="profiles-r1" or not (root/".player-qa-profile").is_file():
        raise RuntimeError("Perfil de QA isolado obrigatório")
    live=Path(os.environ.get("LOCALAPPDATA") or "").resolve()/"PLAYER"/"dados"
    if root==live or root.is_relative_to(live) or not Path(report).resolve().is_relative_to(root.parent):
        raise RuntimeError("Caminho de QA não permitido")
    http,thread,url=start_server()
    try:
        def post(route,obj):
            req=urllib.request.Request(url+route,json.dumps(obj,ensure_ascii=False).encode("utf8"),{"Content-Type":"application/json","Origin":url})
            with urllib.request.urlopen(req,timeout=10) as resp:
                return json.load(resp)
        read="/api/player/perfis_jogo/ler";save="/api/player/perfis_jogo/salvar"
        old=post(read,{})["catalogo"]; ident="custom_nativeproof"
        match=next((x for x in old["perfis"] if x["id"]==ident),None)
        existed=match is not None
        if not match:
            profile={"id":ident,"nome":"QA nativo de perfis","descricao":"Diagnóstico local sintético", "revisao":1,
                "axes":{"ritmo":40,"desafio":20,"exploracao":60,"precisao":30,"progressao":40,"acolhimento":80},
                "mecanicas":{"inimigos":False,"armadilhas":False,"chaves":None,"agua":None},
                "categorias":{"clima":"relaxante","publico":"familiar","visual":"pixel","estiloProgressao":"por fases","modo":"individual","tema":"padrão"},
                "bases":["plataforma","aventura"]}
            saved=post(save,{"revisao":old["revisao"],"perfil":profile})["catalogo"]
            match=next(x for x in saved["perfis"] if x["id"]==ident)
        else:saved=old
        reread=post(read,{})["catalogo"]
        assert reread==saved and match["revisao"]==1
        project_id="qa-perfis-r1"
        rows=post("/api/player/projetos",{})["projetos"]
        previous=next((x for x in rows if x["id"]==project_id),None)
        if not previous:
            post("/api/player/projeto/salvar",{"projeto":{"id":project_id,"nome":"Projeto QA perfis","marker":"preservar","perfisJogo":{"schema":1,"selecao":[{"perfil":match,"peso":65,"prioridade":1}]}}})
        project=post("/api/player/projeto/ler",{"id":project_id})["projeto"]
        assert project["marker"]=="preservar" and project["perfisJogo"]["selecao"][0]["perfil"]==match
        rows=post("/api/player/projetos",{})["projetos"]; listed=next(x for x in rows if x["id"]==project_id)
        assert listed["perfis_jogo"][0]["id"]==ident
        files={}
        for name in ("index.html", "engines/game_profiles.js", "perfis_jogo_mesa.js"):
            with urllib.request.urlopen(url+"/"+name,timeout=10) as response:
                data=response.read()
                if not data:raise RuntimeError("Recurso vazio")
                files[name]=hashlib.sha256(data).hexdigest()
        result={"status":"PASS","version":TAG,"frozen":bool(getattr(sys,"frozen",False)),"catalogRevision":reread["revisao"],
             "existingProfile":existed,"existingProject":bool(previous),"projectRevision":project["_rev"],"projectProfile":ident,"assetHashes":files}
        Path(report).write_text(json.dumps(result,ensure_ascii=False,indent=2),encoding="utf8")
    finally:stop_server(http,thread)



def self_test_cain(report):
    # QA-only, no real user data or graph access.
    data=Path(os.environ.get("PLAYER_DATA_DIR","")).resolve()
    if os.environ.get("PLAYER_QA_MODE")!="cain-r1" or not (data/".player-qa-profile").is_file():
        raise RuntimeError("Perfil QA isolado obrigatório")
    http,thread,url=start_server()
    try:
        def post(route,obj):
            req=urllib.request.Request(url+route,json.dumps(obj).encode(),{"Content-Type":"application/json"})
            with urllib.request.urlopen(req,timeout=10) as resp:return json.load(resp)
        feedback={"schema":"player-cain-game/1","scope":"fixture-qa-native","id":"abcdef01","verdict":"reject","reason":"teste sintético"}
        before=post("/api/player/cain_feedback/ler",{})["feedback"]
        existed=feedback in before
        if not existed:post("/api/player/cain_feedback/salvar",{"feedback":feedback})
        after=post("/api/player/cain_feedback/ler",{})["feedback"]
        assert feedback in after and len(after)==len(before)+(0 if existed else 1)
        assets={}
        for path in ("index.html","perfis_jogo_mesa.js","engines/game_profiles.js","engines/cain_r19_creative_briefs.js","engines/cain_game_creative.js"):
            with urllib.request.urlopen(url+"/"+path,timeout=10) as res:assets[path]=hashlib.sha256(res.read()).hexdigest()
        Path(report).write_text(json.dumps({"status":"PASS","version":TAG,"frozen":bool(getattr(sys,"frozen",False)),"existingFeedback":existed,"feedbackCount":len(after),"assets":assets,"dataDir":str(data)},ensure_ascii=False,indent=2),encoding="utf8")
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
    if len(sys.argv)==3 and sys.argv[1]=="--self-test-visual":
        from visual_frozen_qa import run_visual_self_test
        run_visual_self_test(sys.argv[2],start_server,stop_server);return 0
    if len(sys.argv)==3 and sys.argv[1]=="--self-test-cain":
        self_test_cain(sys.argv[2]);return 0
    if len(sys.argv)==3 and sys.argv[1]=="--self-test-profiles":
        self_test_profiles(sys.argv[2]);return 0
    if len(sys.argv)==3 and sys.argv[1]=="--self-test":
        self_test(sys.argv[2]);return 0
    http,thread,url=start_server()
    try:
        try:
            import webview
            webview.settings["ALLOW_DOWNLOADS"] = True
            abre_janela_nativa(url)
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
