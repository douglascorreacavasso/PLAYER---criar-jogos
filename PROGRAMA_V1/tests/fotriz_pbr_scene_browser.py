"""Real native SGGame/SGRenderer scene, verified CC0 sources; no user project or devices."""
import os,sys,json,tempfile,threading,pathlib,hashlib,urllib.request,concurrent.futures,base64
from playwright.sync_api import sync_playwright
P=pathlib.Path(__file__).resolve().parents[1];sys.path.insert(0,str(P))
out=P.parent/"fotriz-scene-evidence";out.mkdir(exist_ok=True)
manifest=json.loads((P/"web"/"data"/"fotriz-pbr-sources.json").read_text(encoding="utf8"))
runtime=P/"web"/"studio-runtime"
pins=json.loads((runtime/"socket-advisor-pins.json").read_text(encoding="utf8"))
assert hashlib.sha256((runtime/"project_socket.js").read_bytes()).hexdigest()==pins["socketR1Project"]
assert hashlib.sha256((runtime/"project.js").read_bytes()).hexdigest()==pins["baseProject"]["sha256"]
assert hashlib.sha256((runtime/"renderer.js").read_bytes()).hexdigest()==pins["baseRenderer"]["sha256"]
assert hashlib.sha256((runtime/"frame_advisor.js").read_bytes()).hexdigest()==pins["frameAdvisor"]
wrapper=(runtime/"view_policy_browser.js").read_bytes()
prefix=b"(function(root){const module={exports:{}};\\n".replace(b"\\n",b"\n")
suffix=b"\nroot.SGViewPolicy=module.exports;\n})(globalThis);\n"
assert wrapper.startswith(prefix) and wrapper.endswith(suffix)
assert hashlib.sha256(wrapper[len(prefix):-len(suffix)]).hexdigest()==pins["policyPayload"]
for filename,blob in pins["dependencies"].items():
 raw=(runtime/filename).read_bytes();assert hashlib.sha1(b"blob "+str(len(raw)).encode()+b"\0"+raw).hexdigest()==blob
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
   # Same real PBR maps and scene; opt-in shadow and camera advisor.
   shadow=frame.evaluate("""()=>{
    const L=FotrizSceneLab,eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b),pos=f=>[f.pose,f.rotation,f.camera.eye,f.camera.f,f.light];
    const diff=(a,b)=>{let dark=0,bright=0,changed=0;for(let i=0;i<a.length;i+=4){let d=0;for(let k=0;k<3;k++)d+=b[i+k]-a[i+k];if(d<0)dark++;if(d>0)bright++;if(d||a[i]!==b[i]||a[i+1]!==b[i+1]||a[i+2]!==b[i+2])changed++;}return {dark,bright,changed};};
    L.setPointShadow(false);const no=L.frame();L.setPointShadow(true);const yes=L.frame();
    const delta=diff(no.pixels,yes.pixels);if(!yes.pointShadow.active||!eq(pos(no),pos(yes))||delta.dark<20||delta.bright>2)throw Error('PBR point shadow absent or uncontrolled: '+JSON.stringify({delta,status:yes.pointShadow}));
    const repeat=L.frame();if(repeat.pointShadow.passes!==yes.pointShadow.passes||diff(yes.pixels,repeat.pixels).changed)throw Error('Repeated frame differs');
    L.setCamera('third');const camera=L.frame();if(camera.pointShadow.passes!==yes.pointShadow.passes||eq(camera.camera.eye,yes.camera.eye))throw Error('Camera invalidated point shadow');
    L.setCamera('first');const restored=L.frame();if(diff(yes.pixels,restored.pixels).changed)throw Error('Camera restore changed pixels');
    L.setAdvisor(true);const adv=L.frame();if(diff(restored.pixels,adv.pixels).changed||adv.pointShadow.passes!==restored.pointShadow.passes||adv.advice?.state!=='advisory'||adv.advice.authorization!==false||adv.advice.automaticChanges!==false||adv.advice.shadowCastersUnchanged!==true||adv.advice.residency.completeObservedInventory!==false)throw Error('Advisor did not remain passive: '+JSON.stringify(adv.advice));
    L.setAdvisor(false);const advisoryOff=L.frame();if(advisoryOff.advice!==null||diff(adv.pixels,advisoryOff.pixels).changed)throw Error('Advisor disabled not transparent');
    L.move(0,1,.25);const moved=L.frame();if(!moved.pointShadow.active||moved.pointShadow.passes!==yes.pointShadow.passes+6||Math.abs((moved.light.position[2]-yes.light.position[2])-(moved.pose[2]-yes.pose[2]))>1e-6)throw Error('Actor/caster/light motion did not regenerate cubemap');
    L.setLamp(false);const lampOff=L.frame();if(lampOff.pointShadow.active)throw Error('Disabled lamp leaked shadow');
    L.setLamp(true);L.setPointShadow(false);const offAgain=L.frame();if(offAgain.pointShadow.active)throw Error('Point shadow opt-in off ignored');
    return {delta,firstStatus:yes.pointShadow,repeatPasses:repeat.pointShadow.passes,cameraPasses:camera.pointShadow.passes,movedStatus:moved.pointShadow,advisor:adv.advice,images:{pbrShadowOff:no.png,pbrShadowOn:yes.png,pbrShadowMoved:moved.png,pbrThirdCamera:camera.png}};
   }""")
   # Independent fixture from earlier authorized R2, exact PR24 renderer as in-run baseline.
   legacy=P.parent/"baseline-pr24"/"PROGRAMA_V1"/"web"/"studio-runtime"/"renderer.js"
   assert hashlib.sha256(legacy.read_bytes()).hexdigest()=="9839733f587733cd4775bf61e157e5f1754273c6d0d20760e2c8933265e716c0"
   frame.evaluate("window.SGRendererCandidate=window.SGRenderer")
   frame.add_script_tag(content=legacy.read_text(encoding="utf8"))
   frame.evaluate("window.SGRendererPR24=window.SGRenderer;window.SGRenderer=window.SGRendererCandidate")
   frame.add_script_tag(content=(P/"tests"/"point-shadow-fixture.js").read_text(encoding="utf8"))
   fixture=frame.evaluate("""async()=>{
    const D=SGRenderer,O=SGRendererPR24,F=LampFixture,copy=x=>JSON.parse(JSON.stringify(x)),p=F.build(),view={...F.view,dynamic:false};
    const make=()=>{const c=document.createElement('canvas');c.style.width='640px';c.style.height='360px';document.body.append(c);return c;};
    const render=(r,p,v)=>{r.draw(p,v);const c=r.canvas,gl=c.getContext('webgl');gl.finish();const pixels=new Uint8Array(c.width*c.height*4);gl.readPixels(0,0,c.width,c.height,gl.RGBA,gl.UNSIGNED_BYTE,pixels);if(gl.getError()!==gl.NO_ERROR)throw Error('GL error');return {pixels,png:c.toDataURL('image/png'),status:r.pointShadowStatus?.()};};
    const delta=(a,b)=>{let dark=0,bright=0,changed=0;for(let i=0;i<a.length;i+=4){let d=0;for(let k=0;k<3;k++)d+=b[i+k]-a[i+k];if(d<0)dark++;if(d>0)bright++;if(d||a[i]!==b[i]||a[i+1]!==b[i+1]||a[i+2]!==b[i+2])changed++;}return {dark,bright,changed};};
    const candidate=D.create(make()),legacy=O.create(make()),legacyP=copy(p),lamp=legacyP.environment.lights[0];lamp.position=D.lightWorldPosition(p,p.environment.lights[0]);delete lamp.attachment;
    const legacyFrame=render(legacy,legacyP,view),legacyNew=render(candidate,legacyP,view),attachedOff=render(candidate,p,view);
    const baseline=delta(legacyFrame.pixels,legacyNew.pixels),attachment=delta(legacyFrame.pixels,attachedOff.pixels);
    if(baseline.changed||attachment.changed)throw Error('Legacy visual baseline changed: '+JSON.stringify({baseline,attachment}));
    const active=render(candidate,p,{...view,pointShadowLightId:'lamp'}),dark=delta(attachedOff.pixels,active.pixels);if(!active.status.active||dark.dark<100||dark.bright>0)throw Error('Fixture shadow not proven: '+JSON.stringify({dark,status:active.status}));
    const camera=render(candidate,p,{...view,yaw:view.yaw+.12,pointShadowLightId:'lamp'});if(camera.status.passes!==active.status.passes)throw Error('Camera rebuilt world cubemap');
    p.entities.find(e=>e.id==='partition').position[0]+=.45;
    const caster=render(candidate,p,{...view,pointShadowLightId:'lamp'});if(!caster.status.active||caster.status.passes!==active.status.passes+6||delta(active.pixels,caster.pixels).changed<100)throw Error('Moving caster not reflected');
    // Real WebGL under an injected nine-unit capability ceiling; no fake image or GL draw.
    const limitedCanvas=make(),originalGet=HTMLCanvasElement.prototype.getContext;
    let limited;HTMLCanvasElement.prototype.getContext=function(kind,...args){const actual=originalGet.call(this,kind,...args);if(this!==limitedCanvas||kind!=='webgl'||!actual)return actual;return new Proxy(actual,{get(target,key){if(key==='getParameter')return enumId=>enumId===target.MAX_TEXTURE_IMAGE_UNITS?9:target.getParameter(enumId);const v=target[key];return typeof v==='function'?v.bind(target):v;}});};
    try{limited=D.create(limitedCanvas);}finally{HTMLCanvasElement.prototype.getContext=originalGet;}
    if(limited.mode!=='WebGL')throw Error('Limited real WebGL unavailable');
    const limitedOff=render(limited,p,view),limitedOn=render(limited,p,{...view,pointShadowLightId:'lamp'});const fallback=delta(limitedOff.pixels,limitedOn.pixels);
    if(limitedOn.status.available||limitedOn.status.active||fallback.changed)throw Error('Limited fallback changed visual');
    const fallbackCanvas=make();let canvasRenderer;HTMLCanvasElement.prototype.getContext=function(kind,...args){if(this===fallbackCanvas&&kind==='webgl')return null;return originalGet.call(this,kind,...args);};
    try{canvasRenderer=D.create(fallbackCanvas);}finally{HTMLCanvasElement.prototype.getContext=originalGet;}
    canvasRenderer.draw(p,{...view,pointShadowLightId:'lamp'});if(canvasRenderer.mode!=='Canvas 3D'||canvasRenderer.pointShadowStatus().active)throw Error('Canvas fabricated point shadows');
    return {legacyPixelDelta:baseline,attachmentPixelDelta:attachment,dark,activeStatus:active.status,cameraStatus:camera.status,casterStatus:caster.status,fallback,fallbackStatus:limitedOn.status,canvasStatus:canvasRenderer.pointShadowStatus(),images:{fixtureOff:attachedOff.png,fixtureOn:active.png,fixtureCasterMoved:caster.png}};
   }""")
   result["pointShadow"]=shadow;result["fixture"]=fixture
   # Preserve raw framebuffer captures.
   for name,image in {**shadow.pop("images"),**fixture.pop("images")}.items():
    raw=base64.b64decode(image.split(",",1)[1]);assert raw[:8]==b"\x89PNG\r\n\x1a\n";(out/(name+".png")).write_bytes(raw)
   assert not errors,errors
   for name,image in result.pop("images").items():
    raw=base64.b64decode(image.split(",",1)[1]);assert raw[:8]==b"\x89PNG\r\n\x1a\n";(out/(name+".png")).write_bytes(raw)
   result.update({"status":"PASS","sourceMaps":len(files),"physicalMapsPreserved":True,"sameGeometryPoseCameraLight":True,"softwareWebGL":True,"gpuHardwareVerified":False,"photorealismCertified":False,"errors":errors})
   (out/"report.json").write_text(json.dumps(result,indent=2),encoding="utf8")
   print(json.dumps({k:v for k,v in result.items() if k not in ("poseA","poseB","poseMoved","materialReceipt","pointShadow","fixture")},ensure_ascii=False))
   print(json.dumps({"pointShadow":{k:v for k,v in shadow.items() if k!="advisor"},"fixture":fixture,"advisor":{"state":shadow["advisor"]["state"],"triangles":shadow["advisor"]["geometry"]["triangles"],"materials":len(shadow["advisor"]["materials"]),"residency":shadow["advisor"]["residency"],"authorization":shadow["advisor"]["authorization"]}}))
   assert page.evaluate("JSON.stringify(App.p)")==before,"project altered"
   assert {str(p.relative_to(project_dir)):hashlib.sha256(p.read_bytes()).hexdigest() for p in project_dir.rglob("*.json")}==before_files,"project JSON altered"
   browser.close()
 finally:server.shutdown();server.server_close();thread.join(5)
