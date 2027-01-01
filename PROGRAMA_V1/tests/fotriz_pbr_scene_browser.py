"""Real native SGGame/SGRenderer scene, verified CC0 sources; no user project or devices."""
import os,sys,json,tempfile,threading,pathlib,hashlib,urllib.request,concurrent.futures,base64
from playwright.sync_api import sync_playwright
P=pathlib.Path(__file__).resolve().parents[1];sys.path.insert(0,str(P))
out=P.parent/"fotriz-scene-evidence";out.mkdir(exist_ok=True)
manifest=json.loads((P/"web"/"data"/"fotriz-pbr-sources.json").read_text(encoding="utf8"))
with tempfile.TemporaryDirectory(prefix="player_scene_qa_") as td:
 td=pathlib.Path(td);assets=td/"assets";assets.mkdir();os.environ["PLAYER_DATA_DIR"]=str(td/"data")
 def download(entry):
  req=urllib.request.Request(entry["url"],headers={"User-Agent":"PLAYER-material-validation/1.0; bounded-asset-test"})
  with urllib.request.urlopen(req,timeout=90) as r: raw=r.read(entry["size"]+1)
  assert len(raw)==entry["size"] and hashlib.sha256(raw).hexdigest()==entry["sha256"] and hashlib.md5(raw).hexdigest()==entry["md5"],entry["file"]
  p=assets/entry["file"];p.write_bytes(raw);return str(p)
 with concurrent.futures.ThreadPoolExecutor(max_workers=3) as pool:files=list(pool.map(download,manifest["maps"]))
 import servidor
 servidor.garantir();server=servidor.ThreadingHTTPServer(("127.0.0.1",0),servidor.Tratador);thread=threading.Thread(target=server.serve_forever,daemon=True);thread.start()
 url=f"http://127.0.0.1:{server.server_port}"
 try:
  with sync_playwright() as pw:
   browser=pw.chromium.launch(args=["--no-sandbox","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"])
   ctx=browser.new_context(viewport={"width":1440,"height":1050});ctx.route("**/*",lambda rt:rt.continue_() if rt.request.url.startswith(url+"/") else rt.abort())
   page=ctx.new_page();errors=[];page.on("pageerror",lambda e:errors.append(str(e)))
   page.goto(url+"/index.html");page.locator("#bt-fotriz-scene").click(timeout=30000)
   fr=page.frame_locator('iframe[title="Laboratório 3D FOTRIZ"]')
   before=page.evaluate("JSON.stringify(App.p)");project_dir=td/"data"/"projetos";before_files={str(p.relative_to(project_dir)):hashlib.sha256(p.read_bytes()).hexdigest() for p in project_dir.rglob("*.json")}
   fr.locator("#maps").set_input_files(files);fr.locator("#build").click()
   fr.locator("#factory").wait_for(timeout=120000)
   frame=next(f for f in page.frames if f.url.endswith("/fotriz_scene_lab.html"))
   frame.wait_for_function("window.FotrizSceneLab?.ready()",timeout=120000)
   result=frame.evaluate("""async()=>{
    const L=FotrizSceneLab,m=()=>L.frame(),safe=f=>({pose:f.pose,rotation:f.rotation,camera:{eye:f.camera.eye,f:f.camera.f,r:f.camera.r,u:f.camera.u,focal:f.camera.focal},light:f.light,materialAudit:f.materialAudit});
    const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
    const delta=(a,b)=>{if(a.length!==b.length)throw Error('Size mismatch');let count=0,sum=0,colors=new Set();for(let i=0;i<a.length;i+=4){let d=0;for(let k=0;k<3;k++)d+=Math.abs(a[i+k]-b[i+k]);if(d)count++;sum+=d;colors.add((a[i]<<16)|(a[i+1]<<8)|a[i+2]);}return {changedPixels:count,meanAbsRGB:sum/(a.length/4*3),distinctRGB:colors.size,pixels:a.length/4};};
    L.mode('base');const g0=L.geometry(),a=m();L.mode('factory');const b=m(),g1=L.geometry();
    if(!eq(g0,g1)||!eq(a.pose,b.pose)||a.rotation!==b.rotation||!eq(a.light,b.light)||!eq(safe(a).camera,safe(b).camera))throw Error('A/B pose, light or geometry differed');
    const receipt=L.receipt(),packs=receipt.materials;
    for(const role of ['piso','parede','detalhe']){const aa=packs.find(x=>x.role===role&&x.variant==='base'),bb=packs.find(x=>x.role===role&&x.variant==='factory');for(const c of ['normal','ao','metallic'])if(aa.sha256[c]!==bb.sha256[c])throw Error('Original physical channel changed: '+role+' '+c);if(aa.sha256.albedo===bb.sha256.albedo||aa.sha256.roughness===bb.sha256.roughness)throw Error('Factory contribution missing');}
    for(const f of [a,b]){const mm=f.materialAudit.materials.filter(x=>/^Custom(?:Source|Fotriz)/.test(x.id));if(mm.length!==3||!mm.every(x=>x.source==='imported-session'&&x.ready&&x.activeChannels.length===5))throw Error('PBR absent: '+JSON.stringify(mm));}
    const ab=delta(a.pixels,b.pixels);if(ab.changedPixels<1000||ab.distinctRGB<1000)throw Error('A/B insufficient render effect');
    L.setLamp(false);const off=m();L.setLamp(true);const on=m();const light=delta(off.pixels,on.pixels);if(light.changedPixels<1000||!eq(off.pose,on.pose)||!eq(safe(off).camera,safe(on).camera))throw Error('Light not evidenced at fixed pose');
    for(let i=0;i<4;i++)L.move(0,1,.25);
    const moved=m(),distance=Math.hypot(...moved.pose.map((x,i)=>x-b.pose[i])),lampDelta=moved.light.position.map((x,i)=>x-b.light.position[i]),playerDelta=moved.pose.map((x,i)=>x-b.pose[i]);
    if(distance<1.5||!lampDelta.every((x,i)=>Math.abs(x-playerDelta[i])<1e-6)||eq(safe(b).camera,safe(moved).camera))throw Error('Player/camera/lamp not following');
    L.mode('base');const movedBase=m();L.mode('factory');const movedFactory=m();
    if(!eq(movedBase.pose,movedFactory.pose)||!eq(safe(movedBase).camera,safe(movedFactory).camera)||!eq(movedBase.light,movedFactory.light))throw Error('Moved comparison changed nonmaterial inputs');
    const movedDiff=delta(movedBase.pixels,movedFactory.pixels);if(movedDiff.changedPixels<1000)throw Error('No moved A/B effect');
    return {ab,light,movedDiff,distance,playerDelta,lampDelta,poseA:safe(a),poseB:safe(b),poseMoved:safe(moved),renderer:L.renderer(),directionalShadowSupported:L.shadow(),materialReceipt:packs,factorySHA:receipt.factory.pack_sha256,images:{base:a.png,factory:b.png,lightOff:off.png,lightOn:on.png,movedBase:movedBase.png,movedFactory:movedFactory.png}};
   }""")
   assert not errors,errors
   for name,image in result.pop("images").items():
    raw=base64.b64decode(image.split(",",1)[1]);assert raw[:8]==b"\x89PNG\r\n\x1a\n";(out/(name+".png")).write_bytes(raw)
   result.update({"status":"PASS","sourceMaps":len(files),"physicalMapsPreserved":True,"sameGeometryPoseCameraLight":True,"softwareWebGL":True,"gpuHardwareVerified":False,"photorealismCertified":False,"errors":errors})
   (out/"report.json").write_text(json.dumps(result,indent=2),encoding="utf8")
   print(json.dumps({k:v for k,v in result.items() if k not in ("poseA","poseB","poseMoved","materialReceipt")},ensure_ascii=False))
   assert page.evaluate("JSON.stringify(App.p)")==before,"project altered"
   assert {str(p.relative_to(project_dir)):hashlib.sha256(p.read_bytes()).hexdigest() for p in project_dir.rglob("*.json")}==before_files,"project JSON altered"
   browser.close()
 finally:server.shutdown();server.server_close();thread.join(5)
