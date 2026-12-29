# -*- coding: utf-8 -*-
"""A base aberta é imitada aqui: o teste não usa internet."""
import io
import json
import os
import sys
import tempfile
import unittest
from pathlib import Path
from urllib.parse import parse_qs, urlsplit
sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
import base_aberta as B
from project_store import StoreError


def snak(q):
    return {"mainsnak": {"datavalue": {"value": {"id": q}}}}


ENT = {"Q10": {"labels": {"en": {"value": "River Days"}}, "claims": {"P136": [snak("Q90"), snak("Q91")], "P577": [{"mainsnak": {"datavalue": {"value": {"time": "+1998-05-01T00:00:00Z"}}}}, {"mainsnak": {"datavalue": {"value": {"time": "+1996-00-00T00:00:00Z"}}}}]}},
       "Q11": {"labels": {"pt": {"value": "Lago"}}, "claims": {"P136": [{"mainsnak": {"snaktype": "novalue"}}]}}, "Q12": {"labels": {}},
       "Q90": {"labels": {"pt": {"value": "jogo de pesca"}, "en": {"value": "fishing game"}}}, "Q91": {"labels": {"en": {"value": "simulation video game"}}}}


class Falso:
    def __init__(self): self.pedidos = []
    def __call__(self, req, timeout):
        self.pedidos.append(req)
        q = parse_qs(urlsplit(req.full_url).query)
        d = {"query": {"search": [{"title": "Q10"}, {"title": "Q11"}, {"title": "Q12"}, {"title": "../x"}]}} if q["action"] == ["query"] else {"entities": {k: ENT[k] for k in q["ids"][0].split("|")}}
        return io.BytesIO(json.dumps(d).encode())


class T(unittest.TestCase):
    def test_busca_traz_fatos_e_so_manda_a_palavra(self):
        f = Falso(); r = B.buscar("pesca <x>", f)
        self.assertEqual([j["nome"] for j in r], ["River Days", "Lago"])
        self.assertEqual(r[0]["ano"], 1996); self.assertEqual(r[0]["generos"], ["jogo de pesca", "simulation video game"])
        for q in f.pedidos:
            self.assertTrue(q.full_url.startswith("https://www.wikidata.org/")); self.assertEqual(q.headers["User-agent"], B.AGENTE)
        self.assertNotIn("%3C", f.pedidos[0].full_url)

    def test_guarda_no_computador_e_nao_repete(self):
        with tempfile.TemporaryDirectory() as d:
            b = B.BaseJogos(d); self.assertEqual(b.ler(), [])
            self.assertEqual(b.buscar("pesca", Falso())["novos"], 2); self.assertEqual(b.buscar("pesca", Falso())["novos"], 0); self.assertEqual(len(b.ler()), 2)
            b.arq.write_text("{estrago", encoding="utf-8")
            with self.assertRaises(StoreError): b.buscar("pesca", Falso())
            self.assertEqual(b.arq.read_text(encoding="utf-8"), "{estrago")

    def test_falhas_viram_aviso(self):
        def cai(req, timeout): raise OSError("sem rede")
        for f in (cai, lambda r, timeout: io.BytesIO(b"<html>"), lambda r, timeout: io.BytesIO(b'{"error":{}}')):
            with self.assertRaises(StoreError): B.buscar("pesca", f)
        with self.assertRaises(StoreError): B.buscar("a", Falso())

    def test_imagem_so_da_lista_e_de_dentro_da_pasta(self):
        with tempfile.TemporaryDirectory() as d:
            p = Path(d) / "refs"; (p / "a").mkdir(parents=True); (p / "a" / "x.jpg").write_bytes(b"img"); (Path(d) / "fora.jpg").write_bytes(b"nao"); (p / "s.txt").write_text("nao")
            b = B.BaseJogos(d)
            with self.assertRaises(StoreError): b.escolher_pasta(str(p))
            (p / "indice-player.json").write_text(json.dumps({"1": "a/x.jpg", "2": "../fora.jpg", "3": "s.txt", "4": "a/nada.jpg"}), encoding="utf-8")
            self.assertEqual(b.escolher_pasta(str(p)), 4); self.assertEqual(b.imagem(1)[1], "image/jpeg")
            for i in (2, 3, 4, 9): self.assertIsNone(b.imagem(i))


if __name__ == "__main__":
    unittest.main()
