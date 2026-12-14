# -*- coding: utf-8 -*-
"""desktop.py - abre o PLAYER como PROGRAMA do Windows, em janela propria.

Regra do Douglas (13/12/2026): execucao local, nao no navegador.
1. tenta pywebview (janela nativa, sem barra de endereco);
2. se faltar, abre o Edge/Chrome em modo aplicativo (janela propria, sem abas);
3. em ultimo caso, abre o navegador padrao.
"""
import os
import subprocess
import sys
import threading
import time
import urllib.request

AQUI = os.path.dirname(os.path.abspath(__file__))
PORTA = 8899
URL = "http://127.0.0.1:%d" % PORTA


def sobe_servidor():
    import servidor
    servidor.principal()


def espera(segundos=25):
    for _ in range(segundos * 4):
        try:
            urllib.request.urlopen(URL + "/", timeout=1)
            return True
        except Exception:
            time.sleep(0.25)
    return False


def navegador_de_app():
    candidatos = [
        r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
        r"C:\Program Files\Microsoft\Edge\Application\msedge.exe",
        r"C:\Program Files\Google\Chrome\Application\chrome.exe",
        r"C:\Program Files (x86)\Google\Chrome\Application\chrome.exe",
        os.path.expandvars(r"%LOCALAPPDATA%\Programs\Opera\opera.exe"),
    ]
    exe = next((c for c in candidatos if os.path.exists(c)), None)
    if not exe:
        return False
    perfil = os.path.join(os.environ.get("LOCALAPPDATA") or os.path.expanduser("~"), "PLAYER_app")
    janela = subprocess.Popen([exe, "--app=" + URL, "--user-data-dir=" + perfil,
                               "--window-size=1280,860", "--no-first-run"])
    try:
        janela.wait()
    except KeyboardInterrupt:
        janela.terminate()
    return True


def principal():
    threading.Thread(target=sobe_servidor, daemon=False).start()
    if not espera():
        print("O servidor nao respondeu. Veja se a porta %d esta livre." % PORTA)
        return 1
    try:
        import webview  # noqa
        webview.create_window("PLAYER - criar jogos", URL, width=1280, height=860)
        webview.start()
        return 0
    except Exception:
        pass
    if navegador_de_app():
        return 0
    import webbrowser
    webbrowser.open(URL)
    return 0


if __name__ == "__main__":
    sys.exit(principal())
