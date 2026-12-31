"""Prepare the optional photoreal detail maps from exact, verified public CC0 files."""
import argparse,hashlib,json,pathlib,urllib.request,concurrent.futures,os
ROOT=pathlib.Path(__file__).resolve().parent
p=argparse.ArgumentParser();p.add_argument('--profile',choices=('all','2k','4k'),default='all');p.add_argument('--verify-only',action='store_true');a=p.parse_args()
m=json.loads((ROOT/'manifest.json').read_text(encoding='utf-8'))
expected={'blue_diff_2k.jpg','blue_nor_2k.jpg','blue_arm_2k.jpg','blue_diff_4k.jpg','blue_nor_4k.jpg','blue_arm_4k.jpg','rubber_diff_2k.jpg','rubber_nor_2k.jpg','rubber_arm_2k.jpg','concrete_diff_4k.jpg','concrete_nor_4k.jpg'}
assert m['schema']==1 and m['license']=='CC0' and {f['name'] for f in m['files']}==expected and len(m['files'])==11
assets=ROOT/'assets'
if not a.verify_only:assets.mkdir(exist_ok=True)
def valid(d,f):return len(d)==f['size'] and hashlib.md5(d).hexdigest()==f['md5'] and hashlib.sha256(d).hexdigest()==f['sha256']
def handle(f):
    assert f['name'] in expected and f['url'].startswith('https://dl.polyhaven.org/file/ph-assets/') and 0<f['size']<=15_000_000
    dest=assets/f['name']
    if dest.is_file() and valid(dest.read_bytes(),f):return 'verified '+dest.name
    if a.verify_only:raise RuntimeError('missing or changed: '+dest.name)
    if dest.exists():raise RuntimeError('refuse overwrite: '+dest.name)
    req=urllib.request.Request(f['url'],headers={'User-Agent':'PLAYER N10 detail CC0 provision'})
    with urllib.request.urlopen(req,timeout=100) as r:
        if not r.geturl().startswith('https://dl.polyhaven.org/file/ph-assets/'):raise RuntimeError('redirect rejected')
        d=r.read(f['size']+1)
    if not valid(d,f):raise RuntimeError('hash mismatch '+dest.name)
    t=dest.with_suffix('.part')
    with t.open('xb') as o:o.write(d)
    try:os.replace(t,dest)
    finally:
        if t.exists():t.unlink()
    return 'downloaded+verified '+dest.name
files=[f for f in m['files'] if a.profile=='all' or f['name'].startswith('rubber') or f['name'].startswith('blue') and f['name'].endswith(a.profile+'.jpg') or a.profile=='4k' and f['name'].startswith('concrete')]
with concurrent.futures.ThreadPoolExecutor(max_workers=3) as pool:
    for x in pool.map(handle,files):print(x)
