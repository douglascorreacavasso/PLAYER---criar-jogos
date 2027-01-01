"""Persistent custom game profile catalog; isolated from player data and genre learning."""
import math
import re
from pathlib import Path
from project_store import StoreError, LOCK, atomic_bytes, encode, read_object

AXES = ('ritmo', 'desafio', 'exploracao', 'precisao', 'progressao', 'acolhimento')
MECHANICS = ('inimigos', 'armadilhas', 'chaves', 'agua')
BASES = {'plataforma', 'corredor', 'aventura', 'labirinto', 'nave', '3d', 'linha',
         'voo', 'lancamento', 'engrenagens', 'misterio', 'caixas'}
CATEGORIES = {
    'clima': {'neutro', 'relaxante', 'tenso', 'aventuroso', 'misterioso', 'lúdico', 'épico'},
    'publico': {'geral', 'iniciante', 'experiente', 'familiar'},
    'visual': {'padrão', 'pixel', 'estilizado'},
    'estiloProgressao': {'livre', 'por fases', 'sessão curta', 'desafio de precisão'},
    'modo': {'individual'},
    'tema': {'padrão', 'neve', 'floresta', 'deserto', 'noite', 'espaco', 'caverna', 'praia', 'cidade'},
}

def validate(profile):
    def fail():
        raise StoreError('Perfil personalizado inválido')
    if not isinstance(profile, dict):
        fail()
    p = profile
    if (not isinstance(p.get('id'), str) or not re.fullmatch(r'custom_[a-z0-9_]{1,53}', p['id'])
            or type(p.get('revisao')) is not int or p['revisao'] < 1):
        fail()
    for k, limit in (('nome', 80), ('descricao', 500)):
        if not isinstance(p.get(k), str) or not p[k].strip() or len(p[k]) > limit:
            fail()
    a, m, c, b = (p.get(k) for k in ('axes', 'mecanicas', 'categorias', 'bases'))
    if not all(isinstance(v, dict) for v in (a, m, c)) or not isinstance(b, list):
        fail()
    if set(a) != set(AXES) or set(m) != set(MECHANICS) or set(c) != set(CATEGORIES):
        fail()
    if any(type(v) not in (int, float) or not 0 <= v <= 100 or not math.isfinite(v) for v in a.values()):
        fail()
    if any(v is not None and type(v) is not bool for v in m.values()):
        fail()
    if any(not isinstance(v, str) or v not in CATEGORIES[k] for k, v in c.items()):
        fail()
    if len(b) > len(BASES) or any(not isinstance(v, str) or v not in BASES for v in b) or len(set(b)) != len(b):
        fail()
    return dict(id=p['id'], nome=p['nome'].strip(), descricao=p['descricao'].strip(),
                revisao=p['revisao'], axes={k: int(v + .5) for k, v in a.items()},
                mecanicas=dict(m), categorias=dict(c), bases=list(b))

class GameProfileStore:
    def __init__(self, data_root):
        self.path = Path(data_root).resolve() / 'perfis_jogo_v1.json'

    def _read(self):
        if not self.path.exists():
            return dict(schema=1, revisao=0, perfis=[])
        try:
            c = read_object(self.path)
            if (type(c.get('schema')) is not int or c['schema'] != 1 or
                    type(c.get('revisao')) is not int or c['revisao'] < 0 or
                    not isinstance(c.get('perfis'), list) or len(c['perfis']) > 100):
                raise ValueError()
            p = [validate(x) for x in c['perfis']]
            if len({x['id'] for x in p}) != len(p):
                raise ValueError()
            return dict(schema=1, revisao=c['revisao'], perfis=p)
        except (StoreError, ValueError, KeyError, TypeError):
            raise StoreError('Catálogo ilegível; original preservado.', 409)

    def read(self):
        with LOCK:
            return self._read()

    def upsert(self, expected, draft):
        p = validate(draft)
        with LOCK:
            c = self._read()
            if type(expected) is not int or expected != c['revisao']:
                raise StoreError('Catálogo mudou; recarregue antes de salvar.', 409)
            old = next((x for x in c['perfis'] if x['id'] == p['id']), None)
            if old is not None:
                if old['revisao'] != p['revisao']:
                    raise StoreError('Perfil mudou; recarregue antes de salvar.', 409)
                p['revisao'] += 1
                c['perfis'][c['perfis'].index(old)] = p
            else:
                if p['revisao'] != 1 or len(c['perfis']) >= 100:
                    raise StoreError('Novo perfil inválido ou catálogo cheio')
                c['perfis'].append(p)
            c['revisao'] += 1
            if self.path.exists():
                atomic_bytes(self.path.with_suffix('.bak'), self.path.read_bytes())
            atomic_bytes(self.path, encode(c))
            return c

