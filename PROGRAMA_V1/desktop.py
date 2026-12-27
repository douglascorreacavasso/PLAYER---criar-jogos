# -*- coding: utf-8 -*-
"""PLAYER desktop: isolated local server, native window, browser-app fallback."""
# Janela do Windows • infraestrutura Codex, 27/12/2026
def janela_desktop(win):
    """Windows. Reutiliza o cabeçalho do aplicativo, sem título duplicado."""
    import sys
    if sys.platform != 'win32' or not hasattr(win.events, 'before_show'):
        return win

    def comando_janela_v2(action):
        import ctypes as c
        from ctypes import wintypes as w
        u = c.WinDLL('user32')
        h = w.HWND(win.native.Handle.ToInt64())
        if action in ('min', 'max', 'close'):
            cmd = {'min':0xf020,'max':0xf120 if u.IsZoomed(h) else 0xf030,'close':0xf060}
            u.PostMessageW(h, 0x112, cmd[action], 0)
        elif action == 'move':
            u.PostMessageW(h, 0xA1, 2, 0)
        elif win.resizable and not u.IsZoomed(h):
            hit = {'w':10,'e':11,'n':12,'nw':13,'ne':14,'s':15,'sw':16,'se':17}
            if action in hit:
                u.PostMessageW(h, 0xA1, hit[action], 0)

    attached = False
    def attach():
        nonlocal attached
        if attached:
            return
        from System.Drawing import Region
        from System.Drawing.Drawing2D import GraphicsPath
        from System.Windows.Forms import FormWindowState, FormBorderStyle, Screen
        form = win.native
        def resize(*args):
            if form.IsDisposed or form.WindowState == FormWindowState.Minimized:
                return
            w, h = int(form.Width), int(form.Height)
            if min(w, h) < 64:
                return
            if form.WindowState == FormWindowState.Maximized:
                form.Region = None
                return
            r = min(30, round(14 * int(getattr(form, 'DeviceDpi', 96)) / 96))
            shape = GraphicsPath()
            try:
                shape.AddArc(0, 0, 2*r, 2*r, 180, 90)
                shape.AddArc(w-2*r, 0, 2*r, 2*r, 270, 90)
                shape.AddLine(w, r, w, h)
                shape.AddLine(w, h, 0, h)
                shape.CloseFigure()
                form.Region = Region(shape)
            finally:
                shape.Dispose()
        def monitor(*args):
            if form.WindowState == FormWindowState.Normal:
                form.MaximizedBounds = Screen.FromControl(form).WorkingArea
        form.FormBorderStyle = getattr(FormBorderStyle, 'None')
        attached = True
        form.Resize += resize
        form.LocationChanged += monitor
        monitor()
        resize()

    def loaded():
        if not win.evaluate_js(r"""
(() => {
 if (document.getElementById('desktop-controls-v2')) return true;
 const api = window.pywebview?.api;
 if (!api?.comando_janela_v2) return false;
 const send = action => api.comando_janela_v2(action);
 const box = document.createElement('div');
 box.id = 'desktop-controls-v2';
 box.setAttribute('role','group');
 box.setAttribute('aria-label','Janela');
 box.style.cssText='display:flex;align-items:center;gap:4px;position:fixed;right:10px;top:8px;z-index:2147483646;color:#fff;user-select:none';
 const grip=document.createElement('span');
 grip.textContent='⠿';
 grip.title='Arrastar janela';
 grip.style.cssText='cursor:move;font:20px/28px Segoe UI Symbol,sans-serif;padding:0 4px;color:inherit';
 box.append(grip);
 for (const [act,icon,label] of [['min','−','Minimizar'],['max','□','Maximizar ou restaurar'],['close','×','Fechar']]) {
   const b=document.createElement('button');
   b.type='button'; b.title=label; b.setAttribute('aria-label',label);
   b.textContent=icon;
   b.style.cssText='all:initial;box-sizing:border-box;display:grid;place-items:center;width:30px;height:30px;cursor:pointer;font:16px/1 Segoe UI,sans-serif;color:inherit;border:1px solid #8886;border-radius:8px;background:#8882';
   b.onmouseenter=()=>b.style.background=act==='close'?'#c03232':'#8885';
   b.onmouseleave=()=>b.style.background='#8882';
   b.onfocus=()=>b.style.outline='2px solid currentColor';
   b.onblur=()=>b.style.outline='';
   b.onclick=e=>{e.stopPropagation();send(act)};
   box.append(b);
 }
 document.body.append(box);
 let head;
 function sync(){
   const next=document.querySelector('header') || document.querySelector('header,.topbar,.topo,.top,.titulo');
   if(next && next!==head){
     head=next;
     head.style.setProperty('padding-right','148px','important');
     head.style.setProperty('box-sizing','border-box','important');
     if(getComputedStyle(head).display==='flex') head.style.flexWrap='wrap';
   }
   const bounds=head?.getBoundingClientRect();
   box.style.top=(bounds && bounds.top>=-1 && bounds.top<32 ? Math.max(5,bounds.top+(Math.min(62,bounds.height)-30)/2):7)+'px';
   box.style.color=head?getComputedStyle(head).color:'white';
   box.style.background=(!bounds || bounds.bottom<34 || bounds.top>32)?'#202329':'transparent';
   if(box.style.background==='#202329'||box.style.background==='rgb(32, 35, 41)') box.style.color='white';
   box.style.borderRadius='8px';
   box.hidden=!!document.fullscreenElement;
   box.style.display=box.hidden?'none':'flex';
 }
 sync();
 window.addEventListener('resize',sync);
 document.addEventListener('fullscreenchange',sync);
 window.addEventListener('scroll',sync,{passive:true});
 new MutationObserver(()=>{if(!head?.isConnected)sync();if(!box.isConnected)document.body.append(box)}).observe(document.body,{childList:true,subtree:true});
 document.addEventListener('mousedown',e=>{
   if(e.button!==0 || e.target.closest('button,input,textarea,a,select,[role=button],[onclick],[contenteditable],label,canvas,svg,.chip,[data-action]'))return;
   if(e.target===grip || e.target===head || (head?.contains(e.target)&&e.target.matches('h1,h2,.brand,.marca,strong,small'))){
     e.preventDefault();send(e.detail===2?'max':'move');
   }
 });
 for(const [edge,style] of Object.entries({n:'top:0;left:6px;right:6px;height:4px',s:'bottom:0;left:6px;right:6px;height:4px',w:'left:0;top:6px;bottom:6px;width:4px',e:'right:0;top:6px;bottom:6px;width:4px',sw:'left:0;bottom:0',se:'right:0;bottom:0',nw:'left:0;top:0',ne:'right:0;top:0'})){
   const el=document.createElement('div');
   el.style.cssText='position:fixed;z-index:2147483647;cursor:'+edge+'-resize;'+style+(edge.length===2?';width:9px;height:9px':'');
   el.onmousedown=e=>{if(!e.button){e.preventDefault();send(edge)}};
   document.body.append(el);
 }
 return true;
})()

"""):
            return
        from System import Action
        win.native.Invoke(Action(attach))

    win.expose(comando_janela_v2)
    win.events.loaded += loaded
    return win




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
            janela_desktop(webview.create_window("PLAYER - criar jogos",url,width=1280,height=860))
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
