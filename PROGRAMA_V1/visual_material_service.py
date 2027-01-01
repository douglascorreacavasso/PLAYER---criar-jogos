"""Pure local decorative material proposal; no project storage, network or training."""
import re,hashlib,json,zlib
from visual_motriz import harmony,texture,light,style
SCHEMA="player.visual.motriz/1"
PINS={"harmonia":"269ccd91dcd00f74c4cb8c080d0b50cb5da1961bf44927a8d0440b1da6b2023d","textura":"4a3f0210f881883323d9d36b5dbc67d4832747b5a6763f4c42b907c4e0cdf4be","luz":"4662f2e551b273790f84269c4bbc978c32646a6c42ebe9cbdb159710bb4d8c19","estilo":"b45507d4727bca3bbfad1016a1d135e27b8c1459543e6df10cc2c5cb4c62a158"}
MODES={"pedra":"stone","marmore":"stone","madeira":"wood","tecido":"fabric","ondas":"tile","granulado":"concrete"}
STYLES={"livre","neon_futuro","luxo_real","natureza","pastel","retro","glitch"}
def result(m,d):
    q=m.executar({"dados":d},{})
    if "erro" in q or not isinstance(q.get("resultado"),dict): raise ValueError(str(q.get("erro","motor inválido"))[:180])
    return q["resultado"]
def select_palette(pal,seed,sty,explore):
    ha=result(harmony,{"cores":pal,"modo":"auto","semente":seed})
    def candidate(i,p,r):return {"id":i,"cores":p,"fundo":r["fundo"],"texto":r["texto"]}
    options=[candidate("entrada",pal,ha["papeis"])]
    if explore:
        options.extend(candidate(v["modo"],v["cores"],v["papeis"]) for v in ha["variantes"])
    scores=result(style,{"estilo":sty,"exigir_texto":False,"candidatos":options})
    ranking={x["id"]:x["score"] for x in scores["ranking"]}
    winner=scores["id_escolhido"]
    if winner is None:raise ValueError("Nenhuma variante elegível")
    if ranking.get("entrada",-1)>=ranking[winner]:winner="entrada"
    chosen=next(x["cores"] for x in options if x["id"]==winner)
    return winner,chosen,ranking,len(options)
def propose(q):
    if not isinstance(q,dict) or set(q)!={"schema","palette","seed","mode","style","explore"} or q["schema"]!=SCHEMA:raise ValueError("Contrato visual inválido")
    pal=q["palette"];seed=q["seed"];mode=q["mode"];sty=q["style"];explore=q["explore"]
    if not isinstance(pal,list) or not 2<=len(pal)<=8 or any(not isinstance(x,str) or not re.fullmatch(r"#[0-9a-fA-F]{6}",x) for x in pal):raise ValueError("Paleta requer 2–8 cores HEX")
    pal=[x.upper() for x in pal]
    if len(set(pal))!=len(pal) or type(seed) is not int or not 0<=seed<=2147483647 or mode not in MODES or sty not in STYLES or type(explore) is not bool:raise ValueError("Parâmetros artísticos inválidos")
    winner,chosen,ranking,candidates=select_palette(pal,seed,sty,explore)
    tex=result(texture,{"largura":64,"altura":64,"semente":seed,"modo":mode,"paleta":chosen})
    li=result(light,{"grade":tex["grade"]})
    raw=[tuple(bytes.fromhex(x[1:])) for row in tex["grade"] for x in row]
    pyramid={}
    for n in (4,8,16,32,64):
        step=64//n; out=bytearray()
        for y in range(n):
            for x in range(n):
                ps=[raw[(y*step+j)*64+x*step+i] for j in range(step) for i in range(step)]
                out.extend(int(sum(p[k] for p in ps)/len(ps)+.5) for k in range(3))
        pyramid[str(n)]=out.hex()
    mean="#"+''.join("%02X"%int(sum(p[k]for p in raw)/len(raw)+.5)for k in range(3))
    receipt={"schema":SCHEMA,"seed":seed,"mode":mode,"style":sty,"selected":winner,"palette":chosen,"original_palette":pal,"grade_sha256":tex["sha256_grade"],"anchor_crc32":format(zlib.crc32(pyramid["64"].encode("ascii"))&0xffffffff,"08x"),"engines":PINS}
    recipe={"schema":2,"kind":MODES[mode],"level":10,"seed":seed,"color":mean,"rough":.7,"metal":0,"relief":0,"strokes":[],"reference":{"version":1,"pyramid":pyramid},"visualMotriz":receipt}
    return {"recipe":recipe,"score":{"baseline":ranking.get("entrada"),"selected":ranking[winner],"candidates":candidates},"stats":{"luminance":li["luminancia"],"texture":tex["estatisticas"],"periodicity":tex["periodicidade"]},"scope":"albedo procedural original; métricas de cor e perfil heurístico, sem arte certificada ou material físico"}
