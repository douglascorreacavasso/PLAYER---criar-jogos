# -*- coding: utf-8 -*-
"""servidor.py - a parte de tras que faltava no PLAYER (13/12/2026).

Serve a pasta web/ e responde as rotas que o programa chama.
Guarda tudo em PROGRAMA_V1/dados: um JSON por projeto, o estado da tela e o
registro de aprendizado (gep.jsonl). Sem dependencia externa.
"""
import json
import re
import os
import time
import sys
from pathlib import Path
from project_store import ProjectStore, StoreError, LOCK, atomic_bytes, encode, MAX_BYTES
from canonical_store import CanonicalStore
from game_profile_store import GameProfileStore
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from player_version import TAG
import update_service
import visual_material_service
import visual_factory_service
import threading
import shutil
import subprocess

AQUI = os.path.dirname(os.path.abspath(__file__))
WEB = os.path.join(AQUI, "web")
# Source runs retain legacy paths; installed binaries use a writable per-user data directory.
_DATA_OVERRIDE = os.environ.get("PLAYER_DATA_DIR")
_INSTALLED = bool(getattr(sys, "frozen", False))
if _DATA_OVERRIDE:
    DADOS = os.path.abspath(_DATA_OVERRIDE)
elif _INSTALLED:
    DADOS = os.path.join(os.environ.get("LOCALAPPDATA") or os.path.expanduser("~"), "PLAYER", "dados")
else:
    DADOS = os.path.join(AQUI, "dados")
SAIDA = os.path.join(DADOS, "saida") if (_DATA_OVERRIDE or _INSTALLED) else os.path.join(AQUI, "SAIDA")
PROJETOS = os.path.join(DADOS, "projetos")
ESTADO = os.path.join(DADOS, "estado.json")
GEP = os.path.join(DADOS, "gep.jsonl")
PESOS = os.path.join(DADOS, "pesos_genero.json")
PORTA = 8899
UPDATE_LOCK = threading.Lock()
UPDATE_ENABLED = _INSTALLED and sys.platform == "win32"
STORE = ProjectStore(PROJETOS, SAIDA)

CANONICAL = CanonicalStore(os.path.join(DADOS, 'canonical'), SAIDA)
GAME_PROFILES = GameProfileStore(DADOS)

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
    atomic_bytes(caminho, encode(dados))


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
        if caminho.startswith("/api/player/update/"):
            return self._update(caminho)
        if caminho.startswith("/api/"):
            return self.do_POST()
        arquivo = os.path.normpath(os.path.join(WEB, caminho.lstrip("/")))
        if not Path(arquivo).resolve().is_relative_to(Path(WEB).resolve()):
            return self.send_error(403)
        return self._arquivo(arquivo)

    def _update(self, route):
        # No browser cross-site GET or arbitrary URL from the client; only the configured release repo.
        if self.headers.get("Sec-Fetch-Site") in ("cross-site", "same-site"):
            return self._json({"ok": False, "erro": "Origem externa recusada"}, 403)
        if route == "/api/player/update/status":
            return self._json({"ok": True, "version": TAG, "enabled": UPDATE_ENABLED})
        if route not in ("/api/player/update/check", "/api/player/update/installer"):
            return self._json({"ok": False, "erro": "Rota desconhecida"}, 404)
        if not UPDATE_ENABLED:
            return self._json({"ok": False, "erro": "Atualizações disponíveis no PLAYER instalado no Windows."}, 403)
        if not UPDATE_LOCK.acquire(blocking=False):
            return self._json({"ok": False, "erro": "Já existe uma atualização em andamento."}, 409)
        tmp = None
        try:
            candidate = update_service.discover()
            if route.endswith("/check"):
                return self._json({"ok": True, "version": TAG, "candidate": candidate})
            if not candidate:
                return self._json({"ok": False, "erro": "Nenhuma versão compatível mais nova."}, 404)
            tmp = update_service.download_verified(candidate, os.path.join(DADOS, "updates"))
            self.send_response(200)
            self.send_header("Content-Type", "application/octet-stream")
            self.send_header("Content-Disposition", 'attachment; filename="' + candidate["name"] + '"')
            self.send_header("Content-Length", str(candidate["size"]))
            self.send_header("Cache-Control", "no-store")
            self.send_header("X-Content-Type-Options", "nosniff")
            self.end_headers()
            try:
                with open(tmp, "rb") as installer:
                    shutil.copyfileobj(installer, self.wfile, 1024 * 1024)
            except OSError:
                pass  # client canceled; never launch or retain temporary installer
        except update_service.UpdateError as exc:
            return self._json({"ok": False, "erro": str(exc)}, 503)
        finally:
            if tmp:
                tmp.unlink(missing_ok=True)
            UPDATE_LOCK.release()

    def do_POST(self):
        rota = self.path.split("?")[0]
        try:
            tamanho = int(self.headers.get("Content-Length") or 0)
            if tamanho < 0 or tamanho > MAX_BYTES:
                raise StoreError("Requisição acima de 64 MiB", 413)
            if rota.startswith("/api/player/recipe-graph/") and (tamanho <= 0 or tamanho > 100_000):
                raise StoreError("Contrato acima do limite ou vazio",413)
            corpo = self.rfile.read(tamanho) if tamanho else b"{}"
            b = json.loads(corpo.decode("utf-8"))
            if not isinstance(b, dict):
                raise StoreError("Objeto JSON necessário")
            if rota.startswith("/api/player/recipe-graph/") or rota == "/api/player/visual/factory":
                return self._dispatch(rota,b)
            with LOCK:
                return self._dispatch(rota, b)
        except StoreError as e:
            return self._json({"ok": False, "erro": str(e)}, e.status)
        except (ValueError, UnicodeError):
            return self._json({"ok": False, "erro": "JSON ou tamanho inválido"}, 400)
        except OSError:
            return self._json({"ok": False, "erro": "Falha de armazenamento; verifique a pasta e o espaço em disco"}, 500)

    def _dispatch(self, rota, b):
        if rota.startswith("/api/player/recipe-graph/"):
            if self.command!="POST": return self._json({"ok":False,"erro":"Use POST"},405)
            if not (_DATA_OVERRIDE or _INSTALLED) or (not _INSTALLED and os.environ.get("PLAYER_RECIPE_GRAPH")!="1") or os.environ.get("PLAYER_RECIPE_GRAPH")=="0":
                return self._json({"ok":False,"erro":"Candidato isolado desativado"},503)
            host="127.0.0.1:"+str(self.server.server_port)
            if self.headers.get("Host")!=host or self.headers.get("Origin")!="http://"+host or self.headers.get("Sec-Fetch-Site") in ("cross-site","same-site"):
                return self._json({"ok":False,"erro":"Origem externa recusada"},403)
            if self.headers.get_content_type()!="application/json": return self._json({"ok":False,"erro":"JSON necessario"},415)
            from recipe_graph_service import dispatch
            return self._json(dispatch(Path(DADOS),rota.rsplit("/",1)[-1],b))
        if rota == "/api/player/visual/factory":
            host="127.0.0.1:"+str(self.server.server_port)
            origin=self.headers.get("Origin")
            if self.command!="POST" or self.headers.get("Host")!=host or (origin and origin!="http://"+host) or self.headers.get("Sec-Fetch-Site") in ("cross-site","same-site"):
                return self._json({"ok":False,"erro":"Origem externa recusada"},403)
            if self.headers.get_content_type()!="application/json":return self._json({"ok":False,"erro":"JSON necessário"},415)
            if len(encode(b))>8192:raise StoreError("Contrato excede limite",400)
            try:return self._json({"ok":True,"result":visual_factory_service.run(b)})
            except RuntimeError:return self._json({"ok":False,"erro":"Minifábrica ocupada; aguarde"},503)
            except (ValueError,TypeError,KeyError):raise StoreError("Pedido de fábrica inválido ou recusado",400)
        if rota == "/api/player/visual/material":
            try: return self._json({"ok": True, "result": visual_material_service.propose(b)})
            except (ValueError, TypeError): raise StoreError("Pedido visual inválido ou recusado",400)
        if rota == "/api/player/cain_r24/gerar":
            expected_host = "127.0.0.1:" + str(self.server.server_port)
            origin = self.headers.get("Origin")
            if self.headers.get("Host") != expected_host or (origin and origin != "http://" + expected_host) or self.headers.get("Sec-Fetch-Site") in ("cross-site", "same-site"):
                return self._json({"ok": False, "erro": "Origem externa recusada"}, 403)
            if set(b) != {"composition", "options"} or len(encode(b)) > 100000:
                raise StoreError("Pedido R24 inválido")
            node = shutil.which("node")
            if not node:
                raise StoreError("CAIN R24 indisponível: Node.js não encontrado. Use R19.", 503)
            profile = Path(DADOS) / "cain_r24_puzzle_v1.json"
            state = json.loads(profile.read_text(encoding="utf-8")) if profile.exists() else None
            feedback_path = Path(DADOS) / "cain_feedback_v1.json"
            feedback = json.loads(feedback_path.read_text(encoding="utf-8")) if feedback_path.exists() else []
            if not isinstance(feedback, list) or len(feedback) > 1000:
                raise StoreError("Feedback inválido; preservado", 409)
            payload = {**b, "state": state, "feedback": feedback}
            bridge = Path(WEB) / "engines" / "cain_r24" / "player.cjs"
            try:
                proc = subprocess.run([node, str(bridge)], input=json.dumps(payload, allow_nan=False), capture_output=True, encoding="utf-8", timeout=20, creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0))
            except subprocess.TimeoutExpired:
                raise StoreError("Limite de tempo CAIN R24; use R19", 503)
            if proc.returncode:
                raise StoreError("CAIN R24 recusou o pedido: " + proc.stderr[:180], 400)
            data = json.loads(proc.stdout)
            if not isinstance(data, dict) or set(data) != {"result", "state"}:
                raise StoreError("Resposta CAIN R24 inválida", 409)
            atomic_bytes(profile, encode(data["state"]))
            return self._json({"ok": True, "run": data["result"]})
        if rota in ("/api/player/cain_feedback/ler", "/api/player/cain_feedback/salvar"):
            if self.command != "POST":
                return self._json({"ok": False, "erro": "Use POST"}, 405)
            expected_host = "127.0.0.1:" + str(self.server.server_port)
            origin = self.headers.get("Origin")
            if self.headers.get("Host") != expected_host or (origin and origin != "http://" + expected_host) or self.headers.get("Sec-Fetch-Site") in ("cross-site", "same-site"):
                return self._json({"ok": False, "erro": "Origem externa recusada"}, 403)
            path = Path(DADOS) / 'cain_feedback_v1.json'
            rows = json.loads(path.read_text(encoding='utf-8')) if path.exists() else []
            if not isinstance(rows, list) or len(rows) > 1000:
                raise StoreError('Banco de feedback CAIN inválido; preservado', 409)
            if rota.endswith("/ler"):
                return self._json({"ok": True, "feedback": rows})
            f = b.get("feedback")
            if not isinstance(f, dict) or f.get("schema") != "player-cain-game/1" or not isinstance(f.get("scope"), str) or not 1 <= len(f["scope"]) <= 50000 or not isinstance(f.get("id"), str) or not re.fullmatch(r"[a-f0-9]{8}", f["id"]) or f.get("verdict") not in ("accept", "reject") or not isinstance(f.get("reason"), str) or len(f["reason"]) > 300:
                raise StoreError("Feedback CAIN inválido")
            f = {k: f[k] for k in ("schema", "scope", "id", "verdict", "reason")}
            rows = [x for x in rows if not isinstance(x, dict) or not (x.get("scope") == f["scope"] and x.get("id") == f["id"])]
            if len(rows) >= 1000:
                raise StoreError("Banco de feedback CAIN cheio; preserve e exporte antes de novo registro", 409)
            rows.append(f)
            atomic_bytes(path, encode(rows))
            return self._json({"ok": True, "feedback": rows})
        if rota in ("/api/player/perfis_jogo/ler", "/api/player/perfis_jogo/salvar"):
            if self.command != "POST":
                return self._json({"ok": False, "erro": "Use POST"}, 405)
            host = self.headers.get("Host")
            expected_host = "127.0.0.1:" + str(self.server.server_port)
            origin = self.headers.get("Origin")
            if host != expected_host or (origin and origin != "http://" + expected_host) or self.headers.get("Sec-Fetch-Site") in ("cross-site", "same-site"):
                return self._json({"ok": False, "erro": "Origem externa recusada"}, 403)
            result = GAME_PROFILES.read() if rota.endswith("/ler") else GAME_PROFILES.upsert(b.get("revisao"), b.get("perfil"))
            return self._json({"ok": True, "catalogo": result})
        if rota.startswith("/api/player/canonical/"):
            if self.command != "POST":
                return self._json({"ok": False, "erro": "Use POST"}, 405)
            if rota == "/api/player/canonical/list":
                return self._json({"ok": True, "projects": CANONICAL.list()})
            if rota == "/api/player/canonical/save":
                result = CANONICAL.save_document(b.get("document"), b.get("diskRevision"))
            elif rota == "/api/player/canonical/read":
                result = CANONICAL.read_document(b.get("id"))
            elif rota == "/api/player/canonical/recover":
                result = CANONICAL.recover_document(b.get("id"), b.get("diskRevision"))
            else:
                return self._json({"ok": False, "erro": "rota desconhecida"}, 404)
            return self._json({"ok": True, **result})
        if rota == "/api/player/projetos":
            return self._json({"ok": True, "projetos": STORE.list()})
        if rota == "/api/player/projeto/ler":
            return self._json({"ok": True, "projeto": STORE.read(b.get("id"))})
        if rota == "/api/player/projeto/recuperar":
            p = STORE.recover(b.get("id"), b.get("rev"))
            return self._json({"ok": True, "projeto": p})
        if rota == "/api/exportar" or (rota == "/api/salvar" and "caminho" in b):
            return self._json({"ok": True, **STORE.export(b)})
        if rota in ("/api/player/projeto/salvar", "/api/salvar"):
            p = STORE.save(b.get("projeto", b.get("dados")))
            return self._json({"ok": True, "id": p["id"], "nome": p["nome"], "rev": p["_rev"], "salvo_em": p["salvo_em"]})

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
            g = b.get("genero")
            if not isinstance(g, str):
                raise StoreError("Gênero inválido")
            g = g.strip().lower()
            if g and b.get("certo") is not False:
                pesos[g] = int(pesos.get(g, 0)) + 1
                gravar_json(PESOS, pesos)
            return self._json({"ok": True, "pesos": pesos})

        if rota == "/api/player/pesos_genero":
            return self._json({"ok": True, "pesos": ler_json(PESOS, {})})

        if rota == "/api/player/manual":
            return self._json({"ok": True, "manual": ler_json(os.path.join(DADOS, "manual.json"),
                                                              ler_json(os.path.join(AQUI, "dados", "manual.json"), {"paginas": []}))})

        return self._json({"ok": False, "erro": "rota desconhecida: " + rota}, 404)


def principal():
    garantir()
    servidor = ThreadingHTTPServer(("127.0.0.1", PORTA), Tratador)
    print("PLAYER no ar em http://127.0.0.1:%d" % PORTA, flush=True)
    servidor.serve_forever()


if __name__ == "__main__":
    principal()
