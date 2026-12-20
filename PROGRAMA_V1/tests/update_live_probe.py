"""Live proof of the update transport against the already released RC1, not an executable fixture."""
import hashlib, json, pathlib, sys, tempfile
sys.path.insert(0,str(pathlib.Path(__file__).resolve().parents[1]))
from update_service import discover, download_verified, version_key
EXPECTED='af69cb3a746584f98aab2488b2b9d444220b0289d4651b3cf2ae1f565120639f'
update=discover(current='v5.45.0-rc.1')
assert update and version_key(update['tag'])>=version_key('v5.45.1-rc.1'), update
if update['tag']=='v5.45.1-rc.1':
    assert update['sha256']==EXPECTED
with tempfile.TemporaryDirectory() as tmp:
    p=download_verified(update,tmp)
    actual=hashlib.sha256(p.read_bytes()).hexdigest()
    assert actual==update['sha256']
    print(json.dumps({'status':'PASS','tag':update['tag'],'size':p.stat().st_size,'sha256':actual,'network':'GitHub public release metadata and binary'},indent=2))
