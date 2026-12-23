"""Generate self-contained offline review HTML from approved procedural recipe manifest, no source images.
Usage: build_navigator.py WEB_LAB_DIR MANIFEST_JSON OUTPUT_HTML
"""
from pathlib import Path
import json,sys
b=Path(__file__).parent;lab,manifest,out=map(Path,sys.argv[1:4]);web=lab.parent
r=(lab/"corridor.js").read_text(encoding="utf-8-sig")
# Keep the already-tested R2 renderer (geometry/material/lighting), replace controller only.
r=r[:r.index("function refresh()")]
r=r.replace("function render(){","function render(list=surfaces){",1)
r=r.replace("for(const s of surfaces){gl.uniform1f","for(const s of list){gl.uniform1f")
r=r.replace("surfaces.reduce((a,s)=>a+s.vertices.length/33,0)","list.reduce((a,s)=>a+s.vertices.length/33,0)")
r=r.replace("new Set(surfaces.map(s=>s.maps.size))","new Set(list.map(s=>s.maps.size))")
assert "function render(list=surfaces)" in r and "for(const s of list)" in r
plan=json.loads(manifest.read_text(encoding="utf8"))
assert plan["schema"]=="player-corridor-review-plan-v1" and plan.get("private_reference_images_embedded") is False
template=(b/"navigator-template.html").read_text(encoding="utf-8-sig")
values={"__PLAN__":json.dumps(plan,ensure_ascii=True).replace("<","\\u003c"),"__TEXTURE_CORE__":(web/"texturas_core.js").read_text(encoding="utf-8-sig"),"__GRAPHICS_CORE__":(web/"graficos_core.js").read_text(encoding="utf-8-sig"),"__R2_RENDERER__":r,"__CONTROLLER__":(b/"navigator-controller.js").read_text(encoding="utf-8-sig")}
for marker,value in values.items():
 assert marker in template and "</script" not in value.lower()
 template=template.replace(marker,value,1)
out.write_text(template,encoding="utf8")
print("standalone_bytes",out.stat().st_size)

