"""Versioned local project storage; legacy files remain untouched."""
import base64
import binascii
import hashlib
import json
import os
import re
import tempfile
import threading
import time
from pathlib import Path

MAX_BYTES = 64 * 1024 * 1024
ID = re.compile(r'[A-Za-z0-9][A-Za-z0-9_-]{0,79}\Z')
LOCK = threading.RLock()


class StoreError(Exception):
    def __init__(self, message, status=400):
        super().__init__(message)
        self.status = status


def atomic_bytes(path, data):
    path = Path(path)
    path.parent.mkdir(parents=True, exist_ok=True)
    fd, tmp = tempfile.mkstemp(prefix='.player-', suffix='.tmp', dir=path.parent)
    try:
        with os.fdopen(fd, 'wb') as f:
            f.write(data)
            f.flush()
            os.fsync(f.fileno())
        os.replace(tmp, path)
    finally:
        if os.path.exists(tmp):
            os.unlink(tmp)


def encode(value):
    try:
        data = json.dumps(value, ensure_ascii=False, allow_nan=False, separators=(',', ':')).encode('utf-8')
    except (TypeError, ValueError) as e:
        raise StoreError('JSON inválido') from e
    if len(data) > MAX_BYTES:
        raise StoreError('Dados acima de 64 MiB', 413)
    return data


def read_object(path):
    try:
        with open(path, 'rb') as f:
            data = f.read(MAX_BYTES + 1)
        if len(data) > MAX_BYTES:
            raise ValueError('limite')
        value = json.loads(data)
        if not isinstance(value, dict):
            raise ValueError('objeto esperado')
        return value
    except (OSError, ValueError) as e:
        raise StoreError('Arquivo ilegível; original preservado: ' + Path(path).name, 409) from e


class ProjectStore:
    def __init__(self, root, output):
        self.root = Path(root).resolve()
        self.current = self.root / 'v2'
        self.output = Path(output).resolve()

    @staticmethod
    def legacy_id(path):
        return 'legacy-' + hashlib.sha256(path.name.encode('utf-8')).hexdigest()[:32]

    def path(self, ident):
        if not isinstance(ident, str) or not ID.fullmatch(ident):
            raise StoreError('ID de projeto inválido')
        return self.current / (ident + '.json')

    def legacy(self, ident):
        return next((p for p in self.root.glob('*.json') if p.is_file() and self.legacy_id(p) == ident), None)

    def read(self, ident):
        with LOCK:
            path = self.path(ident)
            if path.exists():
                p = read_object(path)
                if p.get('id') != ident or type(p.get('_rev')) is not int or p['_rev'] < 1:
                    raise StoreError('Identidade ou revisão corrompida', 409)
                return p
            legacy = self.legacy(ident)
            if legacy is None:
                raise StoreError('Projeto não encontrado', 404)
            p = read_object(legacy)
            p['_legacy_id'] = p.get('id')
            p.update(id=ident, _rev=0, _legacy_file=legacy.name)
            return p

    def list(self):
        with LOCK:
            ids = {p.stem for p in self.current.glob('*.json') if p.is_file()}
            ids.update(self.legacy_id(p) for p in self.root.glob('*.json') if p.is_file())
            items = []
            for ident in sorted(ids):
                try:
                    p = self.read(ident)
                    data = p.get('perfisJogo')
                    selection = data.get('selecao', []) if isinstance(data, dict) and data.get('schema') == 1 else []
                    profiles = []
                    if isinstance(selection, list):
                        for selected in selection[:12]:
                            profile = selected.get('perfil') if isinstance(selected, dict) else None
                            if isinstance(profile, dict) and isinstance(profile.get('id'), str) and isinstance(profile.get('nome'), str):
                                profiles.append(dict(id=profile['id'][:60], nome=profile['nome'][:80]))
                    items.append(dict(id=ident, nome=p.get('nome', ident), salvo_em=p.get('salvo_em', ''), rev=p['_rev'], perfis_jogo=profiles))
                except StoreError as e:
                    items.append(dict(id=ident, nome='Projeto com erro: ' + ident, erro=str(e)))
            return items

    def save(self, project):
        if not isinstance(project, dict):
            raise StoreError('Projeto inválido')
        ident = project.get('id')
        path = self.path(ident)
        name = project.get('nome')
        rev = project.get('_rev', 0)
        if not isinstance(name, str) or not name.strip() or len(name) > 200 or type(rev) is not int or rev < 0:
            raise StoreError('Nome ou revisão inválida')
        with LOCK:
            old = self.read(ident) if path.exists() or self.legacy(ident) else None
            if rev != (old['_rev'] if old else 0):
                raise StoreError('Conflito de revisão: reabra o projeto antes de salvar; nenhuma escrita realizada', 409)
            p = dict(project, _rev=rev + 1, salvo_em=time.strftime('%Y-%m-%d %H:%M:%S'))
            data = encode(p)
            if path.exists():
                atomic_bytes(path.with_suffix('.bak'), path.read_bytes())
            atomic_bytes(path, data)
            return p

    def recover(self, ident, expected):
        with LOCK:
            path = self.path(ident)
            current = self.read(ident)
            if type(expected) is not int or expected != current['_rev']:
                raise StoreError('Revisão mudou; recuperação cancelada', 409)
            backup = path.with_suffix('.bak')
            if not backup.exists():
                raise StoreError('Sem checkpoint anterior', 404)
            p = read_object(backup)
            if p.get('id') != ident:
                raise StoreError('Checkpoint incompatível', 409)
            p['_rev'] = expected
            return self.save(p)

    def export(self, body):
        rel = body.get('caminho')
        if not isinstance(rel, str) or not rel or len(rel) > 240:
            raise StoreError('Caminho de saída inválido')
        parts = rel.replace('\\', '/').split('/')
        if any(not part or part in ('.', '..') or not re.fullmatch(r'[A-Za-z0-9][A-Za-z0-9_. -]{0,99}', part) or part.endswith(('.', ' ')) or part.split('.')[0].upper() in {'CON','PRN','AUX','NUL',*[f'COM{i}' for i in range(1,10)],*[f'LPT{i}' for i in range(1,10)]} for part in parts):
            raise StoreError('Caminho de saída não permitido')
        dest = self.output.joinpath(*parts).resolve()
        if not dest.is_relative_to(self.output):
            raise StoreError('Saída fora da pasta autorizada', 403)
        if ('texto' in body) == ('base64' in body):
            raise StoreError('Envie exatamente texto ou base64')
        try:
            if 'texto' in body:
                if not isinstance(body['texto'], str):
                    raise ValueError('texto')
                data = body['texto'].encode('utf-8')
            else:
                raw = body['base64']
                if not isinstance(raw, str):
                    raise ValueError('base64')
                if raw.startswith('data:'):
                    header, raw = raw.split(',', 1)
                    if not header.endswith(';base64'):
                        raise ValueError('data URL')
                data = base64.b64decode(raw, validate=True)
        except (ValueError, binascii.Error) as e:
            raise StoreError('Conteúdo de saída inválido') from e
        if len(data) > MAX_BYTES:
            raise StoreError('Arquivo acima de 64 MiB', 413)
        with LOCK:
            if dest.exists():
                raise StoreError('Arquivo de saída já existe; escolha outro nome', 409)
            atomic_bytes(dest, data)
        return {'salvo': str(dest), 'bytes': len(data), 'sha256': hashlib.sha256(data).hexdigest()}
