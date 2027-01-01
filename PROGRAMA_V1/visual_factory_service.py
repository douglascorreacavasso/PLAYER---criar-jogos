"""Execute the pinned FOTRIZ digital-material blueprint with existing MOTRIZ specialists.
No external process/network, project write, training or physical machine command.
"""
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
from threading import BoundedSemaphore
import hashlib,json,re
import visual_material_service as V
BLUEPRINT_SHA256="7f1eb74b8df276e06b9a98d8401c09ca8494918dc230f0c7336d72e910c69973"
SCHEMA="player.visual.factory/1"
ROLES=("piso","parede","detalhe")
FINISH={"natural":.7,"fosco":.88,"acetinado":.48,"envernizado":.22}
GATE=BoundedSemaphore(1)

def blueprint():
    source=Path(__file__).resolve().parent/"web"/"data"/"fotriz-player-material-trio.json"
    raw=source.read_bytes().replace(b"\r\n",b"\n")
    if hashlib.sha256(raw).hexdigest()!=BLUEPRINT_SHA256:raise ValueError("Blueprint FOTRIZ divergente")
    b=json.loads(raw)
    if b["motors"]!=V.PINS or b["output"]!=SCHEMA or b["automatic_apply"] is not False:raise ValueError("Contrato FOTRIZ incompatível")
    return b,hashlib.sha256(raw).hexdigest()

def run(q):
    if not GATE.acquire(blocking=False):raise RuntimeError("Minifábrica ocupada; aguarde a conclusão.")
    try:return _run(q)
    finally:GATE.release()

def _run(q):
    b,digest=blueprint()
    if not isinstance(q,dict) or set(q)!={"schema","palette","seed","style","explore","lanes"} or q["schema"]!=SCHEMA:raise ValueError("Contrato da minifábrica inválido")
    pal=q["palette"];seed=q["seed"];sty=q["style"];explore=q["explore"];lanes=q["lanes"]
    if not isinstance(pal,list) or not 2<=len(pal)<=8 or any(not isinstance(x,str) or not re.fullmatch(r"#[0-9a-fA-F]{6}",x) for x in pal):raise ValueError("Paleta requer 2–8 cores HEX")
    pal=[x.upper() for x in pal]
    if len(set(pal))!=len(pal) or type(seed) is not int or not 0<=seed<=2147483647 or sty not in V.STYLES or type(explore) is not bool:raise ValueError("Parâmetros artísticos inválidos")
    if not isinstance(lanes,dict) or set(lanes)!=set(ROLES):raise ValueError("Três esteiras de superfície obrigatórias")
    for stage in b["stages"]:
        role=stage["id"]
        if role not in ROLES:continue
        x=lanes[role]
        if not isinstance(x,dict) or set(x)!={"mode","finish"} or x["mode"] not in stage["allowed_modes"] or x["finish"] not in FINISH:raise ValueError("Material ou acabamento inválido")
    # Shared direction: same existing selector, one palette for all three lanes.
    selected,shared,ranking,count=V.select_palette(pal,seed,sty,explore)
    direction={"selected":selected,"palette":shared,"baseline":ranking["entrada"],"score":ranking[selected],"candidates":count}
    def lane(role):
        x=lanes[role];s=int.from_bytes(hashlib.sha256((str(seed)+":"+role).encode()).digest()[:4],"big")&0x7fffffff
        item=V.propose({"schema":V.SCHEMA,"palette":shared,"seed":s,"mode":x["mode"],"style":sty,"explore":False})
        recipe=item["recipe"];recipe["rough"]=FINISH[x["finish"]]
        if recipe["visualMotriz"]["palette"]!=shared or recipe["visualMotriz"]["engines"]!=V.PINS:raise ValueError("Motor divergente da direção")
        return {"role":role,"finish":x["finish"],"recipe":recipe,"stats":item["stats"],
                "albedo_sha256":hashlib.sha256(bytes.fromhex(recipe["reference"]["pyramid"]["64"])).hexdigest(),
                "scope":"Albedo 64px original, rugosidade artística nativa; não PBR medido."}
    # Independent bounded lanes. Threads are not a CPU throughput promise.
    with ThreadPoolExecutor(max_workers=3,thread_name_prefix="visual-factory") as pool:
        items=list(pool.map(lane,ROLES))
    if [x["role"] for x in items]!=list(ROLES):raise ValueError("Convergência incompleta")
    manifest={"schema":SCHEMA,"blueprint_origin":"private_candidate_contract_not_installed_in_fotriz","blueprint_sha256":digest,"motors":V.PINS,"request":q,"direction":direction,"surfaces":[{"role":x["role"],"albedo_sha256":x["albedo_sha256"],"recipe_sha256":hashlib.sha256(json.dumps(x["recipe"],sort_keys=True,separators=(",",":")).encode()).hexdigest()} for x in items]}
    pack_sha=hashlib.sha256(json.dumps(manifest,sort_keys=True,separators=(",",":")).encode()).hexdigest()
    return {"manifest":manifest,"pack_sha256":pack_sha,"surfaces":items,"complete":True,"applied":False,"trained":False,"render_guarantee":False}
