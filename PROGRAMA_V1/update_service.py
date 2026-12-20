"""Optional GitHub release discovery and hash-checked download. Never executes an installer."""
import hashlib
import json
import re
import tempfile
import urllib.error
import urllib.request
from pathlib import Path
from urllib.parse import urlsplit
from player_version import TAG

REPO = 'douglascorreacavasso/PLAYER---criar-jogos'
API = f'https://api.github.com/repos/{REPO}/releases?per_page=30'
RELEASE = f'https://github.com/{REPO}/releases'
MAX_JSON = 2 * 1024 * 1024
MAX_INSTALLER = 512 * 1024 * 1024
VERSION_RE = re.compile(r'v(0|[1-9][0-9]{0,5})\.(0|[1-9][0-9]{0,5})\.(0|[1-9][0-9]{0,5})(?:-rc\.([1-9][0-9]{0,5}))?\Z')
SHA_RE = re.compile(r'sha256:([0-9a-f]{64})\Z')

class UpdateError(Exception):
    pass

def version_key(tag):
    if not isinstance(tag, str):
        return None
    m = VERSION_RE.fullmatch(tag)
    if not m:
        return None
    major, minor, patch, rc = m.groups()
    return int(major), int(minor), int(patch), rc is None, int(rc or 0)

def select_update(releases, current=TAG):
    installed = version_key(current)
    if installed is None or not isinstance(releases, list):
        raise UpdateError('Metadados de atualização inválidos.')
    choices = []
    for release in releases:
        if not isinstance(release, dict) or release.get('draft') is not False:
            continue
        tag = release.get('tag_name')
        key = version_key(tag)
        if key is None or key <= installed or (installed[3] and not key[3]):
            continue
        if release.get('prerelease') is not (not key[3]):
            continue
        name = 'PLAYER-Setup-' + '.'.join(str(i) for i in key[:3]) + '-x64.exe'
        url = f'{RELEASE}/download/{tag}/{name}'
        assets = release.get('assets')
        if not isinstance(assets, list):
            continue
        matching = [a for a in assets if isinstance(a, dict) and a.get('name') == name]
        if len(matching) != 1:
            continue
        asset = matching[0]
        digest = SHA_RE.fullmatch(asset.get('digest') or '') if isinstance(asset.get('digest'), str) else None
        size = asset.get('size')
        if not digest or type(size) is not int or not 0 < size <= MAX_INSTALLER or asset.get('browser_download_url') != url or asset.get('state') != 'uploaded':
            continue
        choices.append((key, {'tag': tag, 'name': name, 'url': url, 'size': size, 'sha256': digest.group(1), 'release': f'{RELEASE}/tag/{tag}'}))
    return max(choices, key=lambda entry: entry[0])[1] if choices else None

class _SafeRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, req, fp, code, msg, headers, newurl):
        target = urlsplit(newurl)
        # Only the known public GitHub repository host and GitHub release asset CDN.
        if target.scheme != 'https' or target.hostname not in {'github.com','release-assets.githubusercontent.com','objects.githubusercontent.com'} or target.username or target.password or target.port not in (None, 443):
            raise UpdateError('Redirecionamento de atualização recusado.')
        return super().redirect_request(req, fp, code, msg, headers, newurl)

OPENER = urllib.request.build_opener(_SafeRedirect())

def _request(url, opener, timeout):
    return opener.open(urllib.request.Request(url, headers={'User-Agent':'PLAYER-update/' + TAG, 'Accept':'application/json' if url == API else 'application/octet-stream'}), timeout=timeout)

def discover(current=TAG, opener=OPENER):
    try:
        with _request(API, opener, 10) as response:
            raw = response.read(MAX_JSON + 1)
        if len(raw) > MAX_JSON:
            raise UpdateError('Resposta de atualização excede o limite.')
        return select_update(json.loads(raw), current)
    except (OSError, ValueError, UnicodeError) as exc:
        raise UpdateError('Não foi possível verificar novas versões; o PLAYER continua offline.') from exc

def download_verified(candidate, destination, opener=OPENER):
    # Candidate must originate from discover(); revalidate exact name, URL and cap here.
    key = version_key(candidate.get('tag'))
    if key is None:
        raise UpdateError('Versão inválida.')
    name = 'PLAYER-Setup-' + '.'.join(str(i) for i in key[:3]) + '-x64.exe'
    url = f'{RELEASE}/download/{candidate["tag"]}/{name}'
    length, expected = candidate.get('size'), candidate.get('sha256')
    if candidate.get('name') != name or candidate.get('url') != url or type(length) is not int or not 0 < length <= MAX_INSTALLER or not isinstance(expected, str) or not re.fullmatch(r'[0-9a-f]{64}', expected):
        raise UpdateError('Metadados do instalador inválidos.')
    directory = Path(destination)
    directory.mkdir(parents=True, exist_ok=True)
    tmp = None
    try:
        with tempfile.NamedTemporaryFile(dir=directory, prefix='PLAYER-update-', suffix='.part', delete=False) as out:
            tmp = Path(out.name)
            h = hashlib.sha256()
            count = 0
            with _request(url, opener, 25) as response:
                while True:
                    block = response.read(1024 * 1024)
                    if not block:
                        break
                    count += len(block)
                    if count > length:
                        raise UpdateError('Instalador excede o tamanho publicado.')
                    h.update(block)
                    out.write(block)
            if count != length or h.hexdigest() != expected:
                raise UpdateError('Instalador recusado: tamanho ou SHA-256 incorreto.')
        return tmp
    except (OSError, ValueError) as exc:
        if tmp:
            tmp.unlink(missing_ok=True)
        raise UpdateError('Falha no download da atualização.') from exc
    except BaseException:
        if tmp:
            tmp.unlink(missing_ok=True)
        raise
