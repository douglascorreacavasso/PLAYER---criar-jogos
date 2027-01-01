import os,sys,tempfile,threading,urllib.request,json,subprocess,hashlib,pathlib,collections
P=pathlib.Path(__file__).resolve().parents[1]
sys.path.insert(0,str(P))
with tempfile.TemporaryDirectory(prefix='player_visual_qa_') as td:
 os.environ['PLAYER_DATA_DIR']=td
 import servidor
 s=servidor.ThreadingHTTPServer(('127.0.0.1',0),servidor.Tratador)
 t=threading.Thread(target=s.serve_forever,daemon=True);t.start()
 cases=[('jardim',['#152D25','#49846A','#EAD5A1'],'pedra','natureza',3),('tecido',['#1A2137','#1D70A8','#D6BF93'],'tecido','retro',13),('decoracao',['#17102F','#00C8FF','#EC57A0'],'ondas','neon_futuro',31)]
 out=[]
 def post(b):
  req=urllib.request.Request('http://127.0.0.1:%d/api/player/visual/material'%s.server_port,data=json.dumps(b).encode(),headers={'Content-Type':'application/json'})
  with urllib.request.urlopen(req)as r:return json.load(r)
 for name,p,mode,style,seed in cases:
  d={'schema':'player.visual.motriz/1','palette':p,'seed':seed,'mode':mode,'style':style,'explore':True}
  a=post(d);assert a==post(d) and a['ok'];r=a['result'];assert r['score']['selected']>=r['score']['baseline'];out.append({'name':name,**r})
 neg=False
 try:post({'schema':'wrong'})
 except urllib.error.HTTPError as e:neg=e.code==400
 assert neg
 s.shutdown();s.server_close()
 assert not list(pathlib.Path(td).rglob('*.json')),'preview wrote project JSON'
 node="""const M=require(process.argv[1]),fs=require('fs'),crypto=require('crypto');let items=JSON.parse(fs.readFileSync(0,'utf8'));for(let e of items){let r=M.importRecipe(e.recipe);if(!r.visualMotriz)throw Error('metadata lost');let a=M.render(r,64,'albedo'),b=M.render(M.preset(r.kind,10,r.seed),64,'albedo');let actual=Buffer.from(a.filter((_,i)=>i%4!==3)),base=Buffer.from(b.filter((_,i)=>i%4!==3)),expected=Buffer.from(r.reference.pyramid[64],'hex');if(!actual.equals(expected))throw Error('native material not exact');e.mae_reference=actual.reduce((z,v,i)=>z+Math.abs(v-expected[i]),0)/actual.length;e.mae_native_preset=base.reduce((z,v,i)=>z+Math.abs(v-expected[i]),0)/base.length;if(!e.mae_native_preset)throw Error('no coverage difference');let bad=JSON.parse(JSON.stringify(r));bad.visualMotriz.anchor_crc32='00000000';let reject=false;try{M.importRecipe(bad)}catch{reject=true}if(!reject)throw Error('tamper accepted');e.renderSHA256=crypto.createHash('sha256').update(actual).digest('hex');e.recipe_roundtrip=JSON.stringify(r)===JSON.stringify(M.importRecipe(JSON.parse(JSON.stringify(r))));if(!e.recipe_roundtrip)throw Error('round trip');delete e.recipe;}console.log(JSON.stringify(items));"""
 result=subprocess.run(['node','-e',node,str(P/'web'/'texturas_core.js')],input=json.dumps(out),text=True,capture_output=True,encoding='utf-8');assert result.returncode==0,result.stderr
 rec=json.loads(result.stdout)
 for x in rec:
  x.pop('stats',None)
 print(json.dumps({'cases':rec,'negative_http':neg,'no_preview_saves':True,'basis':'exact original MOTRIZ albedo representation vs native preset; not aesthetic superiority'},ensure_ascii=False))
 expected=['80740418eb1c911ddc66358565bb8530958e8df29133899f334db91d0464980d','b9eb98611d4d5311fa7d24d212445b357237523942406ccd3a1958c8a7e0999c','c0bf0e2533948c2f7bbac461cd76d3d952f6730980e6a90272d677859fa027d3']
 assert [x['renderSHA256'] for x in rec]==expected,'Visual R9 frozen parity regression'

