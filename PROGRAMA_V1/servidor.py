# -*- coding: utf-8 -*-
"""servidor.py - a parte de tras que faltava no PLAYER (13/12/2026).

Serve a pasta web/ e responde as rotas que o programa chama.
Guarda tudo em PROGRAMA_V1/dados: um JSON por projeto, o estado da tela e o
registro de aprendizado (gep.jsonl). Sem dependencia externa.
"""
import json
import os
import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

AQUI = os.path.dirname(os.path.abspath(__file__))
WEB = os.path.join(AQUI, "web")
DADOS = os.path.join(AQUI, "dados")
PROJETOS = os.path.join(DADOS, "projetos")
ESTADO = os.path.join(DADOS, "estado.json")
GEP = os.path.join(DADOS, "gep.jsonl")
PESOS = os.path.join(DADOS, "pesos_genero.json")
PORTA = 8899

TIPO = {".html": "text/html; charset=utf-8", ".js": "application/javascript; charset=utf-8",
        ".css": "text/css; charset=utf-8", ".json": "application/json; charset=utf-8",
        ".png": "image/png", ".jpg": "image/jpeg", ".svg": "image/svg+xml",
        ".mp3": "audio/mpeg", ".wav": "audio/wav", ".gif": "image/gif", ".ico": "image/x-icon"}


def garantir():
    for p in (DADOS, PROJETOS):
        os.makedirs(p, exist_ok=True)


def ler_json(caminho, padrao):
    try:
        with open(caminho, encoding="utf-8") as f:
            return json.load(f)
    except (OSError, ValueError):
        return padrao


def gravar_json(caminho, dados):
    tmp = caminho + ".tmp"
    with open(tmp, "w", encoding="utf-8") as f:
        json.dump(dados, f, ensure_ascii=False, indent=1)
    os.replace(tmp, caminho)


def nome_seguro(nome):
    limpo = "".join(c for c in (nome or "") if c.isalnum() or c in " -_.")
    return limpo.strip() or "sem-nome"


class Tratador(BaseHTTPRequestHandler):
    server_version = "PLAYER/1.0"

    def log_message(self, *a):
        pass

    def _json(self, dados, codigo=200):
        corpo = json.dumps(dados, ensure_ascii=False).encode("utf-8")
        self.send_response(codigo)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(corpo)))
        self.end_headers()
        self.wfile.write(corpo)

    def _arquivo(self, caminho):
        if not os.path.isfile(caminho):
            self.send_error(404, "nao encontrado")
            return
        with open(caminho, "rb") as f:
            corpo = f.read()
        ext = os.path.splitext(caminho)[1].lower()
        self.send_response(200)
        self.send_header("Content-Type", TIPO.get(ext, "application/octet-stream"))
        self.send_header("Content-Length", str(len(corpo)))
        self.end_headers()
        self.wfile.write(corpo)

    def do_GET(self):
        caminho = self.path.split("?")[0]
        if caminho in ("/", ""):
            return self._arquivo(os.path.join(WEB, "index.html"))
        if caminho.startswith("/api/"):
            return self.do_POST()
        arquivo = os.path.normpath(os.path.join(WEB, caminho.lstrip("/")))
        if not arquivo.startswith(WEB):
            return self.send_error(403)
        return self._arquivo(arquivo)

    def do_POST(self):
        rota = self.path.split("?")[0]
        tamanho = int(self.headers.get("Content-Length") or 0)
        corpo = self.rfile.read(tamanho) if tamanho else b"{}"
        try:
            b = json.loads(corpo.decode("utf-8", "ignore") or "{}")
        except ValueError:
            b = {}

        if rota == "/api/player/projetos":
            lista = []
            for f in sorted(os.listdir(PROJETOS)):
                if f.endswith(".json"):
                    d = ler_json(os.path.join(PROJETOS, f), {})
                    lista.append({"id": f[:-5], "nome": d.get("nome", f[:-5]),
                                  "salvo_em": d.get("salvo_em", "")})
            return self._json({"ok": True, "projetos": lista})

        if rota in ("/api/player/projeto/ler",):
            nome = nome_seguro(b.get("nome") or b.get("id"))
            return self._json({"ok": True, "projeto": ler_json(os.path.join(PROJETOS, nome + ".json"), {})})

        if rota in ("/api/player/projeto/salvar", "/api/salvar"):
            projeto = b.get("projeto") or b.get("dados") or {}
            nome = nome_seguro(b.get("nome") or projeto.get("nome"))
            projeto["nome"] = nome
            projeto["salvo_em"] = time.strftime("%Y-%m-%d %H:%M:%S")
            gravar_json(os.path.join(PROJETOS, nome + ".json"), projeto)
            return self._json({"ok": True, "nome": nome, "salvo_em": projeto["salvo_em"]})

        if rota == "/api/estado/gravar":
            est = ler_json(ESTADO, {})
            est[b.get("chave") or b.get("slot") or "geral"] = b.get("valor", b.get("estado"))
            gravar_json(ESTADO, est)
            return self._json({"ok": True})

        if rota == "/api/estado/ler":
            est = ler_json(ESTADO, {})
            valor = est.get(b.get("chave") or b.get("slot") or "geral")
            return self._json({"ok": True, "valor": valor, "estado": valor})

        if rota == "/api/gep":
            with open(GEP, "a", encoding="utf-8") as f:
                f.write(json.dumps({"quando": time.strftime("%Y-%m-%d %H:%M:%S"),
                                    "dados": b}, ensure_ascii=False) + "\n")
            return self._json({"ok": True})

        if rota == "/api/player/apontar_genero":
            pesos = ler_json(PESOS, {})
            g = (b.get("genero") or "").strip().lower()
            if g:
                pesos[g] = int(pesos.get(g, 0)) + 1
                gravar_json(PESOS, pesos)
            return self._json({"ok": True, "pesos": pesos})

        if rota == "/api/player/pesos_genero":
            return self._json({"ok": True, "pesos": ler_json(PESOS, {})})

        if rota == "/api/player/manual":
            return self._json({"ok": True, "manual": ler_json(os.path.join(DADOS, "manual.json"),
                                                              {"paginas": []})})

        return self._json({"ok": False, "erro": "rota desconhecida: " + rota}, 404)


def principal():
    garantir()
    servidor = ThreadingHTTPServer(("127.0.0.1", PORTA), Tratador)
    print("PLAYER no ar em http://127.0.0.1:%d" % PORTA, flush=True)
    servidor.serve_forever()


if __name__ == "__main__":
    principal()
