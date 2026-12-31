"""Provision exact C19 source maps only; never fetch inside PLAYER. Refuse changed files."""
import argparse, hashlib, io, json, os, pathlib, urllib.request, urllib.parse, zipfile
from PIL import Image
ROOT=pathlib.Path(__file__).resolve().parent
p=argparse.ArgumentParser();p.add_argument('--profile',choices=('all','2k','4k'),default='all');p.add_argument('--verify-only',action='store_true');a=p.parse_args()
manifest=json.loads((ROOT/'manifest.json').read_text(encoding='utf-8'))
expected={'paint_diff_2k.jpg','paint_nor_gl_2k.jpg','paint_arm_2k.jpg','paint_diff_4k.jpg','paint_nor_gl_4k.jpg','paint_arm_4k.jpg','brush_diff_2k.jpg','brush_normal_2k.jpg','brush_rough_2k.jpg','brush_metal_2k.jpg'}
assert manifest['schema']==1 and manifest['license']=='CC0' and len(manifest['files'])==len(expected) and {r['name'] for r in manifest['files']}==expected
assets=ROOT/'assets';requested=[r for r in manifest['files'] if r['name'].startswith('brush_') or a.profile=='all' or r['name'].endswith(a.profile+'.jpg')]
def valid(data,r):return len(data)==r['size'] and hashlib.sha256(data).hexdigest()==r['sha256'] and hashlib.md5(data).hexdigest()==r['md5']
def validate_map(data,r):
    if not valid(data,r):raise RuntimeError('hash/length mismatch '+r['name'])
    with Image.open(io.BytesIO(data)) as im:
        if im.size!=(r['resolution'],r['resolution']) or im.format!='JPEG' or im.mode!=r['mode']:raise RuntimeError('image contract mismatch '+r['name'])
        im.verify()
def fetch(url,r,host):
    req=urllib.request.Request(url,headers={'User-Agent':'PLAYER C19 exact CC0 provisioning'})
    with urllib.request.urlopen(req,timeout=100) as f:
        actual=urllib.parse.urlsplit(f.geturl())
        if actual.scheme!='https' or actual.hostname!=host:raise RuntimeError('unexpected source redirect')
        data=f.read(r['size']+1)
    if not valid(data,r):raise RuntimeError('source archive/file changed')
    return data
missing=[]
for r in requested:
    dest=assets/r['name']
    if dest.is_file():validate_map(dest.read_bytes(),r);print('verified',r['name'])
    elif dest.exists() or a.verify_only:raise RuntimeError('missing or incompatible '+r['name'])
    else:missing.append(r)
if missing:
    payloads={}
    for r in missing:
        if r['kind']=='paint':
            if not r['url'].startswith('https://dl.polyhaven.org/file/ph-assets/Textures/jpg/'):raise RuntimeError('wrong origin')
            payloads[r['name']]=fetch(r['url'],r,'dl.polyhaven.org')
    brush=[r for r in missing if r['kind']=='brush']
    if brush:
        archive=manifest['brush']['archive']
        if archive['url']!='https://ambientcg.com/get?file=Metal012_2K-JPG.zip' or archive['redirect_host']!='acg-download.struffelproductions.com':raise RuntimeError('wrong official archive')
        data=fetch(archive['url'],archive,archive['redirect_host'])
        with zipfile.ZipFile(io.BytesIO(data)) as z:
            for r in brush:
                entries=[f for f in z.infolist() if f.filename==r['member'] and f.file_size==r['size']]
                if len(entries)!=1:raise RuntimeError('archive member changed')
                payloads[r['name']]=z.read(entries[0])
    for r in missing:validate_map(payloads[r['name']],r)
    assets.mkdir(exist_ok=True)
    for r in missing:
        dest=assets/r['name'];tmp=dest.with_suffix('.part')
        if dest.exists():raise RuntimeError('refuse overwrite')
        with tmp.open('xb') as f:f.write(payloads[r['name']])
        try:os.replace(tmp,dest)
        finally:
            if tmp.exists():tmp.unlink()
        print('downloaded+verified',r['name'])
