from pathlib import Path
import json, subprocess, sys, tempfile, hashlib, copy
BASE=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(BASE))
from project_store import ProjectStore,StoreError
NODE='node'
MOD=str(BASE/'web'/'engines'/'pixel_doc.js')
def run(js, inp=None):
    return subprocess.run([NODE,'-e',js,MOD],input=inp,text=True,capture_output=True,check=True).stdout
doc=json.loads(run("const D=require(process.argv[1]);let x=D.create(16);D.active(x)[0]='#00ffc0';x=D.layerAdd(x);D.active(x)[1]='#fffabc';x=D.frameAdd(x);D.active(x)[2]='#336699';console.log(JSON.stringify(x))"))
checks=[]
def check(label,val):
    assert val,label
    checks.append(label)
with tempfile.TemporaryDirectory(prefix='pixel-store-fixture-') as folder:
    root=Path(folder)/'projects'
    root.mkdir()
    legacy=root/'legacy.json'
    legacy.write_text('{"id":"old","nome":"fixture legacy"}',encoding='utf-8')
    original=legacy.read_bytes()
    s=ProjectStore(root,Path(folder)/'out')
    a=s.save(dict(id='pixel-a',nome='Pixel fixture',_rev=0,pixelEditor=doc))
    check('native project save and read exact',s.read('pixel-a')['pixelEditor']==doc and a['_rev']==1)
    check('JS schema validates persisted backend JSON',run("const fs=require('fs'),D=require(process.argv[1]);D.validate(JSON.parse(fs.readFileSync(0,'utf8')));console.log('ok')",json.dumps(s.read('pixel-a')['pixelEditor'])).strip()=='ok')
    b=copy.deepcopy(a); b['pixelEditor']['frames'][1][1][2]='#123456'
    b=s.save(b)
    before=s.path('pixel-a').read_bytes()
    try:s.save(a);raise AssertionError('stale accepted')
    except StoreError as e:check('revision conflict not written',e.status==409 and s.path('pixel-a').read_bytes()==before)
    restored=s.recover('pixel-a',2)
    check('native checkpoint restored complete layers and frames',restored['_rev']==3 and restored['pixelEditor']==doc)
    s.save(dict(id='pixel-b',nome='Other synthetic project',_rev=0))
    check('separate project and unchanged legacy','pixelEditor' not in s.read('pixel-b') and legacy.read_bytes()==original)
print(json.dumps(dict(scope='actual native ProjectStore, synthetic only',checks=checks,passed=len(checks)),indent=2))

