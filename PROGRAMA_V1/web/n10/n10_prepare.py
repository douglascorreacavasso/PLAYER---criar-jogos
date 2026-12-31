"""Provision only the seven pinned CC0 assets. No network access at render time."""
import argparse, hashlib, json, pathlib, urllib.request, concurrent.futures, os
ROOT=pathlib.Path(__file__).resolve().parent/'assets'
p=argparse.ArgumentParser();p.add_argument('--verify-only',action='store_true');a=p.parse_args()
m=json.loads((ROOT/'manifest.json').read_text(encoding='utf-8'))
assert m['schema']==1 and m['license']=='CC0'
expected={'concrete_diff.jpg','concrete_nor.jpg','concrete_arm.jpg','metal_diff.jpg','metal_nor.jpg','metal_arm.jpg','studio.hdr'}
assert {f['name'] for f in m['files']}==expected and len(m['files'])==7
def ok(data,f):return len(data)==f['size'] and hashlib.sha256(data).hexdigest()==f['sha256'] and hashlib.md5(data).hexdigest()==f['md5']
def provision(f):
    assert 1<=f['size']<=6_000_000 and f['url'].startswith('https://dl.polyhaven.org/file/ph-assets/') and '/' not in f['name']
    dest=ROOT/f['name']
    if dest.is_file() and ok(dest.read_bytes(),f):return 'verified '+dest.name
    if a.verify_only:raise RuntimeError('missing/changed: '+dest.name)
    if dest.exists():raise RuntimeError('refusing to overwrite differing asset: '+dest.name)
    req=urllib.request.Request(f['url'],headers={'User-Agent':'PLAYER N10 lab CC0 provisioning / Douglas Correa Cavasso'})
    with urllib.request.urlopen(req,timeout=75) as response:
        if not response.geturl().startswith('https://dl.polyhaven.org/file/ph-assets/'):raise RuntimeError('unexpected redirect')
        data=response.read(f['size']+1)
    if not ok(data,f):raise RuntimeError('hash or length mismatch: '+f['name'])
    tmp=dest.with_suffix(dest.suffix+'.part')
    with tmp.open('xb') as out:out.write(data)
    try:os.replace(tmp,dest)
    finally:
        if tmp.exists():tmp.unlink()
    return 'downloaded+verified '+dest.name
with concurrent.futures.ThreadPoolExecutor(max_workers=3) as ex:
    for result in ex.map(provision,m['files']):print(result)
