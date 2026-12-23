"""Reproducible standalone synthetic A/B browser proof. No user images, no network."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from PIL import Image,ImageChops
import io,base64,json,sys
html=Path(sys.argv[1]).resolve();out=Path(sys.argv[2]).resolve();out.mkdir(parents=True,exist_ok=True)
executable=sys.argv[3] if len(sys.argv)>3 else None
def decoded(s):return Image.open(io.BytesIO(base64.b64decode(s.split(",",1)[1]))).convert("RGB")
def capture(page):
 page.locator("#baseline").evaluate("(img)=>img.decode()")
 return decoded(page.locator("#baseline").get_attribute("src")),decoded(page.locator("#view").evaluate("(c)=>c.toDataURL()"))
def delta(a,b):return sum(ImageChops.difference(a,b).convert("L").histogram()[1:])
with sync_playwright() as pw:
 kwargs={"headless":True,"args":["--use-angle=swiftshader","--enable-unsafe-swiftshader"]}
 if executable:kwargs["executable_path"]=executable
 browser=pw.chromium.launch(**kwargs);ctx=browser.new_context(viewport={"width":1440,"height":900},accept_downloads=True);external=[]
 ctx.route("**/*",lambda r:(external.append(r.request.url),r.abort()) if r.request.url.startswith(("http:","https:")) else r.continue_())
 page=ctx.new_page();errors=[];page.on("pageerror",lambda e:errors.append(str(e)));page.goto(html.as_uri());page.wait_for_function("window.reviewNavigator",timeout=60000)
 rows=[]
 for l in (1,3,5,8,10):
  page.locator(f'button[data-level="{l}"]').click(timeout=120000);a,b=capture(page);n=delta(a,b)
  state=page.evaluate("window.reviewNavigator.payload()");assert state["level"]==l and all(s["level"]==l for s in state["surfaces"]) and len(state["surfaces"])==9 and n>0
  rows.append({"level":l,"changed_pixels":n})
 before=capture(page);page.locator("#view").focus();page.keyboard.press("w");after=capture(page);assert all(delta(a,b)>0 for a,b in zip(before,after))
 page.locator("#reset").click();reset=capture(page);assert all(delta(a,b)==0 for a,b in zip(before,reset))
 page.locator("#surface").select_option("floor");page.locator("#notes").fill("synthetic feedback");page.locator("#record").click()
 with page.expect_download() as d:page.locator("#export").click()
 target=out/"synthetic-feedback.json";d.value.save_as(target);r=json.loads(target.read_text());assert r["feedback"][0]["id"]=="floor" and r["feedback"][0]["level"]==10
 result={"synthetic_fixture":True,"levels":rows,"navigation":True,"exact_reset":True,"feedback_export":True,"javascript_errors":errors,"external_requests_observed":len(external)}
 assert not errors;(out/"fixture-test.json").write_text(json.dumps(result,indent=2),encoding="utf8");print(json.dumps(result));browser.close()

