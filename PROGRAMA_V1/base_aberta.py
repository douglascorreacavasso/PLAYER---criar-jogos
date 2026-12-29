# -*- coding: utf-8 -*-
"""Consulta a uma base aberta de jogos (Wikidata, dados CC0) e às imagens de referência do próprio usuário.

Só sai pedido quando a pessoa aperta o botão. Vai apenas a palavra pesquisada: nada do projeto, do nome ou do computador.
Guardamos fatos (nome, ano, gêneros, mecânicas, plataformas), nunca textos longos, imagens ou código de terceiros.
"""
import json
import re
import threading
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path
from project_store import StoreError, atomic_bytes, encode

API = "https://www.wikidata.org/w/api.php"
AGENTE = "game-idea-library/1.0"
MAX = 6 * 1024 * 1024
JOGO = "Q7889"
QID = re.compile(r"Q[1-9][0-9]{0,11}\Z")
CAMPOS = {"generos": "P136", "mecanicas": "P4151", "plataformas": "P400"}
TRAVA = threading.Lock()
TIPO_IMG = {".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png", ".webp": "image/webp"}


class _SemDesvio(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        if urllib.parse.urlsplit(newurl).scheme != "https" or urllib.parse.urlsplit(newurl).hostname != "www.wikidata.org":
            raise urllib.error.HTTPError(newurl, code, "desvio recusado", headers, fp)
        return super().redirect_request(req, fp, code, msg, headers, newurl)


_ABRE = urllib.request.build_opener(_SemDesvio())


def _pedir(params, abre=None):
    url = API + "?" + urllib.parse.urlencode({**params, "format": "json", "formatversion": "2"})
    try:
        with (abre or _ABRE.open)(urllib.request.Request(url, headers={"User-Agent": AGENTE, "Accept": "application/json"}), timeout=15) as r:
            bruto = r.read(MAX + 1)
    except (urllib.error.URLError, OSError) as e:
        raise StoreError("Não consegui falar com a base aberta. Confira a internet e tente de novo.", 503) from e
    if len(bruto) > MAX:
        raise StoreError("A base aberta respondeu com dados demais.", 503)
    try:
        d = json.loads(bruto)
    except ValueError as e:
        raise StoreError("A base aberta respondeu algo que não entendi.", 503) from e
    if not isinstance(d, dict) or "error" in d:
        raise StoreError("A base aberta recusou o pedido.", 503)
    return d


def _rotulo(e):
    l = e.get("labels") or {}
    for k in ("pt-br", "pt", "en", "mul"):
        v = (l.get(k) or {}).get("value")
        if isinstance(v, str) and v.strip():
            return v.strip()[:120]
    return ""


def _valores(e, prop):
    r = []
    for c in (e.get("claims") or {}).get(prop) or []:
        v = ((c.get("mainsnak") or {}).get("datavalue") or {}).get("value")
        if isinstance(v, dict) and QID.match(str(v.get("id", ""))):
            r.append(v["id"])
    return r[:12]


def _ano(e):
    anos = []
    for c in (e.get("claims") or {}).get("P577") or []:
        v = ((c.get("mainsnak") or {}).get("datavalue") or {}).get("value")
        m = re.match(r"\+(\d{4})-", str(v.get("time", ""))) if isinstance(v, dict) else None
        if m and m.group(1) != "0000":
            anos.append(int(m.group(1)))
    return min(anos) if anos else None


def _entidades(ids, props, abre):
    r = {}
    for i in range(0, len(ids), 50):
        r.update(_pedir({"action": "wbgetentities", "ids": "|".join(ids[i:i + 50]), "props": props, "languages": "pt-br|pt|en|mul"}, abre).get("entities") or {})
    return r


def buscar(termo, abre=None):
    termo = re.sub(r"[^\w\s'\-&.]", " ", str(termo or "")).strip()[:80]
    if len(termo) < 2:
        raise StoreError("Escreva pelo menos duas letras.")
    d = _pedir({"action": "query", "list": "search", "srsearch": f"haswbstatement:P31={JOGO} {termo}", "srlimit": "30", "srnamespace": "0", "srprop": ""}, abre)
    ids = [x["title"] for x in (d.get("query") or {}).get("search") or [] if isinstance(x, dict) and QID.match(str(x.get("title", "")))]
    if not ids:
        return []
    jogos = _entidades(ids, "labels|claims", abre)
    falta = []
    for i in ids:
        for p in CAMPOS.values():
            falta += [q for q in _valores(jogos.get(i) or {}, p) if q not in falta]
    nomes = {k: _rotulo(v) for k, v in _entidades(falta, "labels", abre).items()} if falta else {}
    r = []
    for i in ids:
        e = jogos.get(i) or {}
        nome = _rotulo(e)
        if nome:
            r.append({"id": i, "nome": nome, "ano": _ano(e), **{k: [nomes[q] for q in _valores(e, p) if nomes.get(q)] for k, p in CAMPOS.items()}})
    return r


class BaseJogos:
    """O que já foi consultado fica no computador e serve sem internet."""

    def __init__(self, dados):
        self.arq = Path(dados) / "base_jogos_v1.json"
        self.pasta = Path(dados) / "referencias_pasta.json"

    def ler(self):
        if not self.arq.exists():
            return []
        try:
            l = json.loads(self.arq.read_text(encoding="utf-8"))
        except ValueError as e:
            raise StoreError("A base local de jogos está danificada; preservei o arquivo.", 409) from e
        if not isinstance(l, list):
            raise StoreError("A base local de jogos está danificada; preservei o arquivo.", 409)
        return l

    def buscar(self, termo, abre=None):
        novos = buscar(termo, abre)
        with TRAVA:
            tudo = {j["id"]: j for j in self.ler()}
            antes = len(tudo)
            tudo.update({j["id"]: j for j in novos})
            l = list(tudo.values())[-5000:]
            if novos:
                atomic_bytes(self.arq, encode(l))
        return {"achados": novos, "novos": len(tudo) - antes, "total": len(l)}

    # imagens de referência: ficam na pasta da pessoa, o PLAYER só lê
    def escolher_pasta(self, caminho):
        p = Path(str(caminho or "").strip().strip('"'))
        if not p.is_absolute() or not p.is_dir():
            raise StoreError("Não achei essa pasta. Copie o caminho completo dela.")
        n = len(self._mapa(p))
        if not n:
            raise StoreError("Essa pasta não tem o arquivo indice-player.json das referências.")
        atomic_bytes(self.pasta, encode({"pasta": str(p.resolve())}))
        return n

    def _mapa(self, p):
        try:
            d = json.loads((p / "indice-player.json").read_text(encoding="utf-8"))
        except (OSError, ValueError):
            return {}
        return {int(k): v for k, v in d.items() if str(k).isdigit() and isinstance(v, str)} if isinstance(d, dict) else {}

    def _raiz(self):
        try:
            return Path(json.loads(self.pasta.read_text(encoding="utf-8"))["pasta"])
        except (OSError, ValueError, KeyError, TypeError):
            return None

    def estado(self):
        p = self._raiz()
        return {"pasta": str(p) if p else "", "ids": sorted(self._mapa(p)) if p else []}

    def imagem(self, ident):
        p = self._raiz()
        nome = self._mapa(p).get(ident) if p else None
        if not nome:
            return None
        a = (p / nome).resolve()
        if not a.is_relative_to(p.resolve()) or a.suffix.lower() not in TIPO_IMG or not a.is_file() or a.stat().st_size > 30 * 1024 * 1024:
            return None
        return a, TIPO_IMG[a.suffix.lower()]
