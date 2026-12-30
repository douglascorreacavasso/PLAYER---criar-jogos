"""Extrai apenas as referências locais do Atlas. Nenhum envio de imagens."""
import base64
import json
import re
import sys
import zipfile
import xml.etree.ElementTree as ET
from pathlib import Path

def extract(doc, out):
    out.mkdir(exist_ok=True,parents=True)
    data = []
    with zipfile.ZipFile(doc) as z:
        rels = {n.get("Id"):n.get("Target") for n in ET.fromstring(z.read("word/_rels/document.xml.rels"))}
        ps = ET.fromstring(z.read("word/document.xml")).findall(".//{*}p")
        lines = ["".join(t.text or "" for t in p.findall(".//{*}t")).strip() for p in ps]
        for i,line in enumerate(lines):
            if not line.startswith("Validação:"):
                continue
            j = next(n for n in (i-9,i-11) if re.fullmatch(r"[A-Z]+-\d{3}|\d\d\.\d\d",lines[n]))
            ref = lines[j]
            blip = ps[j+1].find(".//{*}blip")
            rel = rels[blip.attrib["{http://schemas.openxmlformats.org/officeDocument/2006/relationships}embed"]]
            ext = Path(rel).suffix.lower()
            if ext not in (".jpg",".jpeg",".png",".webp"):
                raise ValueError(rel)
            file = ref+ext
            raw = z.read("word/"+rel)
            (out/file).write_bytes(raw)
            mime = "jpeg" if ext==".jpg" else ext[1:]
            payload = "data:image/"+mime+";base64,"+base64.b64encode(raw).decode("ascii")
            (out/(ref+".js")).write_text("window.ATLAS_PIXELS["+json.dumps(ref)+"]="+json.dumps(payload)+";",encoding="utf8")
            data.append(dict(id=ref,title=lines[j+2],genre=lines[j+4],image="atlas_local/"+file,
                             scene=lines[i-4],rules=lines[i-3:i+1]))
    if len(set(d["id"] for d in data))!=225:
        raise ValueError("Atlas incompleto")
    (out/"index.js").write_text("window.ATLAS_LOCAL="+json.dumps(data,ensure_ascii=False)+";\n",encoding="utf8")
    print(len(data),"fichas locais")

if __name__=="__main__":
    extract(Path(sys.argv[1]),Path(sys.argv[2]) if len(sys.argv)>2 else Path(__file__).resolve().parents[1]/"PROGRAMA_V1/web/atlas_local")
