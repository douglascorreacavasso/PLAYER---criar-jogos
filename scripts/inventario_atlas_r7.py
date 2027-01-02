"""Registra as fichas R7 sem redistribuir imagens ou o texto do atlas."""
import json
import re
import sys
import zipfile
import xml.etree.ElementTree as ET
from pathlib import Path

with zipfile.ZipFile(sys.argv[1]) as doc:
    root = ET.fromstring(doc.read("word/document.xml"))
lines = ["".join(t.text or "" for t in p.findall(".//{*}t")).strip()
         for p in root.findall(".//{*}p")]
games = {"01.01": ["Rosácea das Marés", "Vigília das Cinzas"],
         "CARD-012": ["Estuário", "Maré móvel", "Duelo de bordo"],
         "NEW-001": ["Porto Circular", "Reserva verde", "Corrida das docas"]}
import subprocess
logic = Path(__file__).resolve().parents[1]/'PROGRAMA_V1/web/engines/atlas_logic.js'
catalog = subprocess.check_output(['node','-e','console.log(JSON.stringify(require(process.argv[1]).games))',str(logic)])
for ref, genre, *modes in json.loads(catalog):
    games[ref] = modes
chapters = subprocess.check_output(['node','-e','console.log(JSON.stringify(require(process.argv[1]).chapters))',str(logic.with_name('tide.js'))])
for i, chapter in enumerate(json.loads(chapters),1):
    games[f'03.{i:02}'] = chapter[:3]
veil=json.loads(subprocess.check_output(['node','-e','const v=require(process.argv[1]);console.log(JSON.stringify(v.scenes.map(r=>v.modes.map(m=>r[0]+" · "+m))))',str(logic.with_name('veil.js'))]))
for i,names in enumerate(veil,1):
    games[f'04.{i:02}']=names
archive=json.loads(subprocess.check_output(['node','-e','const v=require(process.argv[1]);console.log(JSON.stringify(v.cases.map(r=>v.modes.map(m=>r[0]+" · "+m))))',str(logic.with_name('archive.js'))]))
for i,names in enumerate(archive,1):
    games[f'05.{i:02}']=names
salvage=json.loads(subprocess.check_output(['node','-e','const v=require(process.argv[1]);console.log(JSON.stringify(v.zones.map(r=>v.modes.map(m=>r[0]+" · "+m))))',str(logic.with_name('salvage.js'))]))
for i,names in enumerate(salvage,1):
    games[f'06.{i:02}']=names
order=json.loads(subprocess.check_output(['node','-e','const v=require(process.argv[1]);console.log(JSON.stringify(v.places.map(r=>v.modes.map(m=>r[0]+" · "+m))))',str(logic.with_name('order.js'))]))
for i,names in enumerate(order,1):
    games[f'07.{i:02}']=names
blades=json.loads(subprocess.check_output(['node','-e','const v=require(process.argv[1]);console.log(JSON.stringify(v.zones.map((r,i)=>[v.id(i),v.modes.map(m=>r[0]+" · "+m)])))',str(logic.with_name('blades.js'))]))
for ref,names in blades:
    games[ref]=names
cais=json.loads(subprocess.check_output(['node','-e','const v=require(process.argv[1]);console.log(JSON.stringify(v.zones.map((r,i)=>[v.id(i),v.modes[i].map(m=>r[0]+" · "+m)])))',str(logic.with_name('quay.js'))]))
for ref,names in cais:
    games[ref]=names
modes=json.loads(subprocess.check_output(['node','-e','console.log(JSON.stringify(require(process.argv[1]).modes))',str(logic.with_name('farol.js'))]))
games['WEB-003']=['Farol de Sal · '+mode for mode in modes]
modes=json.loads(subprocess.check_output(['node','-e','console.log(JSON.stringify(require(process.argv[1]).modes))',str(logic.with_name('flight.js'))]))
games['WEB-004']=['Asa de Cobre · '+mode for mode in modes]
modes=json.loads(subprocess.check_output(['node','-e','console.log(JSON.stringify(require(process.argv[1]).modes))',str(logic.with_name('royale.js'))]))
games['WEB-005']=['Ilha do Vento · '+mode for mode in modes]
cases=json.loads(subprocess.check_output(['node','-e','console.log(JSON.stringify(require(process.argv[1]).cases.map(c=>c[0])))',str(logic.with_name('house.js'))]))
games['WEB-006']=['A Casa das Marés · '+case for case in cases]
stories=json.loads(subprocess.check_output(['node','-e','console.log(JSON.stringify(require(process.argv[1]).stories.map(c=>c.title)))',str(logic.with_name('rail.js'))]))
games['WEB-007']=['O Último Ramal · '+title for title in stories]
stories=json.loads(subprocess.check_output(['node','-e','console.log(JSON.stringify(require(process.argv[1]).stories.map(c=>c.title)))',str(logic.with_name('drama.js'))]))
games['WEB-053']=['Duas Margens · '+title for title in stories]
titles=json.loads(subprocess.check_output(['node','-e','console.log(JSON.stringify(require(process.argv[1]).modes.map(c=>c[0])))',str(logic.with_name('lunar.js'))]))
games['WEB-008']=['Sal da Lua · '+title for title in titles]
titles=json.loads(subprocess.check_output(['node','-e','console.log(JSON.stringify(require(process.argv[1]).modes.map(c=>c[0])))',str(logic.with_name('amber.js'))]))
games['WEB-009']=['Orla de Âmbar · '+title for title in titles]
titles=json.loads(subprocess.check_output(['node','-e','console.log(JSON.stringify(require(process.argv[1]).modes.map(c=>c[0])))',str(logic.with_name('boreal.js'))]))
games['WEB-010']=['Vigília Boreal · '+title for title in titles]
titles=json.loads(subprocess.check_output(['node','-e','console.log(JSON.stringify(require(process.argv[1]).modes.map(c=>c[0])))',str(logic.with_name('valley.js'))]))
games['WEB-051']=['A Guarda do Vale · '+title for title in titles]
titles=json.loads(subprocess.check_output(['node','-e','console.log(JSON.stringify(require(process.argv[1]).modes.map(c=>c[0])))',str(logic.with_name('delta.js'))]))
games['WEB-011']=['Cartas do Estuário · '+title for title in titles]
titles=json.loads(subprocess.check_output(['node','-e','console.log(JSON.stringify(require(process.argv[1]).modes.map(c=>c[0])))',str(logic.with_name('beacon.js'))]))
games['WEB-012']=['Farol de Âmbar · '+title for title in titles]
fronts=json.loads(subprocess.check_output(['node','-e','console.log(JSON.stringify(require(process.argv[1]).games))',str(logic.with_name('fronts.js'))]))
for ref,title,missions in fronts:
    games[ref]=[title+' · '+mission for mission in missions]
titles=json.loads(subprocess.check_output(['node','-e','console.log(JSON.stringify(require(process.argv[1]).modes.map(c=>c[0])))',str(logic.with_name('bay14.js'))]))
games['WEB-014']=['Baía das Acácias · '+title for title in titles]
titles=json.loads(subprocess.check_output(['node','-e','console.log(JSON.stringify(require(process.argv[1]).modes.map(c=>c[0])))',str(logic.with_name('garden15.js'))]))
games['WEB-015']=['Sítio das Andorinhas · '+title for title in titles]
titles=json.loads(subprocess.check_output(['node','-e','console.log(JSON.stringify(require(process.argv[1]).levels.map(c=>c[0])))',str(logic.with_name('doca16.js'))]))
games['WEB-016']=['Oficina das Marés · '+title for title in titles]
titles=json.loads(subprocess.check_output(['node','-e','console.log(JSON.stringify(require(process.argv[1]).routes.map(c=>c[0])))',str(logic.with_name('voo17.js'))]))
games['WEB-017']=['Correio das Brumas · '+title for title in titles]
titles=json.loads(subprocess.check_output(['node','-e','console.log(JSON.stringify(require(process.argv[1]).levels.map(c=>c[0])))',str(logic.with_name('frota48.js'))]))
games['WEB-048']=['Barcas do Açor · '+title for title in titles]
titles=json.loads(subprocess.check_output(['node','-e','console.log(JSON.stringify(require(process.argv[1]).levels.map(c=>c[0])))',str(logic.with_name('trilha18.js'))]))
games['WEB-018']=['Refúgio da Neblina · '+title for title in titles]
titles=json.loads(subprocess.check_output(['node','-e','console.log(JSON.stringify(require(process.argv[1]).levels.map(c=>c[0])))',str(logic.with_name('vila19.js'))]))
games['WEB-019']=['Vila das Nascentes · '+title for title in titles]
rows = {}
for end, line in enumerate(lines):
    if not line.startswith("Validação:"):
        continue
    start = next(i for i in (end-9, end-11)
                 if re.fullmatch(r"[A-Z]+-\d{3}|\d\d\.\d\d", lines[i]))
    ref = lines[start]
    if ref in rows:
        raise ValueError(ref)
    rows[ref] = dict(titulo=lines[start+2], genero=lines[start+4],
                     prototipos=games.get(ref, []), aprovados=[])
if len(rows) != 225 or not games.keys() <= rows.keys():
    raise ValueError("Estrutura diferente do R7")
out = Path(__file__).resolve().parents[1] / "experiencias/atlas_r7.json"
out.write_text(json.dumps(rows, ensure_ascii=False, indent=2)+"\n", encoding="utf8")

index = logic.parents[1]/'data/atlas_index.js'
index.write_text('window.ATLAS_INDEX='+json.dumps(rows,ensure_ascii=False,indent=2)+';\n',encoding='utf8')
