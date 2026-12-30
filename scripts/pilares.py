"""Converte telemetria e quadros do PLAYER em parâmetros locais, sem redistribuir o atlas."""
import json,os,sys,re,importlib.util,collections
from pathlib import Path
import numpy as np
from PIL import Image
root=Path(__file__).resolve().parents[1]
web=root/'PROGRAMA_V1/web'
motriz=Path(os.environ.get('MOTRIZ_SRC',root.parent/'MOTRIZ-R7'))
foton=Path(os.environ.get('FOTON_SRC',root.parent/'Foton-R7'))
cromaveu=Path(os.environ.get('CROMAVEU_SRC',Path.home()/'AppData/Local/Programs/CROMAVEU Studio/candidate'))
sys.path[:0]=[str(foton),str(cromaveu)]
from app import fotografia,effects
from native.vendor.ota import material_appearance as ota
import motriz_visual_api as chroma
import cv2
cv2.setNumThreads(1)
catalog=json.loads((root/'experiencias/atlas_r7.json').read_bytes())
registry=json.loads((motriz/'dados/player_pilares.json').read_bytes())
modules={}
for desc in registry:
    path=motriz/'motores'/desc['slug']/'1.0.0'
    assert json.loads((path/'prova_de_fabrica.json').read_bytes())['aprovado']
    spec=importlib.util.spec_from_file_location(desc['slug'],path/'motor.py')
    mod=importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    modules[desc['chave']]=mod.executar
def inspect(pillar,data):
    result={}
    for row in registry:
        if row['pilar']!=pillar:continue
        k=row['chave']
        result[k]=modules[k]({'dados':data})
        if 'erro' in result[k]:raise ValueError((k,result[k]))
    assert len(result)==10
    return result

# Dez materiais contínuos. As ondas usam frequências inteiras nas duas dimensões.
def material(kind):
    n=512
    y,x=np.mgrid[:n,:n]*np.pi*2/n
    rnd=np.random.default_rng(713+kind)
    def fbm(scale):
        z=np.zeros((n,n))
        for j in range(4):
            k=scale*2**j
            a=rnd.normal(0,1,(k,k))
            z+=cv2.remap(a,(x*k/(2*np.pi)).astype('float32'),(y*k/(2*np.pi)).astype('float32'),cv2.INTER_CUBIC,borderMode=cv2.BORDER_WRAP)/(1.75**j)
        return z
    a,b,c=fbm(4),fbm(20),fbm(80)
    fine=rnd.normal(0,1,(n,n))
    patterns=[
      lambda:16*a+9*b+23*np.sin(12*y+3*a+.5*b)+7*np.sin(48*y+9*a),
      lambda:10*a+11*b-51*np.exp(-7*np.abs(np.sin(3*x+2*a+.5*b))),
      lambda:17*np.sin(91*y+np.sin(x*2))+17*np.cos(85*x+np.sin(y*3))+6*b,
      lambda:15*a+17*np.tanh(b)+8*c,
      lambda:19*np.sin(98*x+7*y)+11*b+7*np.cos(64*y-2*x),
      lambda:9*a+9*b+29*np.sin(6*y+a*3)+9*np.sin(70*x+19*y),
      lambda:17*a+10*b+13*np.abs(np.sin(11*x+13*y+b)),
      lambda:15*a+14*b+18*np.sin(13*x+6*y+2*a),
      lambda:21*a+13*b+4*c+8*np.cos(y*38+.5*a),
      lambda:24*np.abs(a)+12*c-37*np.exp(-5*np.abs(b))][kind]
    noise=patterns()+5*c+fine*5
    val=128+(noise-noise.mean())*.88
    rgb=np.stack((val+3*a,val,val-4*a),axis=-1)
    raw=Image.fromarray(np.clip(rgb,0,255).astype('uint8'))
    t=inspect('textura',{'rgb':np.asarray(raw.resize((32,32))).tolist()})
    lut=fotografia.curva([60,128,198])
    out=fotografia.aplicar_lut(raw,fotografia.receita(lut,70))
    out=effects.aplicar(out,[{'op':'contraste','valor':1.08},{'op':'nitidez','valor':round(t['microdetalhe']['nitidez'],2)}])
    def measure(im):
        # Uma moldura neutra permite que o GrabCut separe a amostra da bancada.
        frame=np.full((152,152,3),20,dtype=np.uint8)
        frame[12:140,12:140]=np.array(im.convert('RGB').resize((128,128)))
        cv2.setRNGSeed(41)
        return ota.inspect(frame,(9,9,134,134))[0]
    before,after=measure(raw),measure(out)
    out.convert('RGB').save(web/'materials'/f'm{kind}.webp',quality=94)
    return dict(index=kind,ota=ota.compare(before,after),foton=fotografia.comparar_alinhadas(raw,out)[0],p90=after['edge_p90'])

places=['Cais do Âmbar','Vale de Nacre','Farol das Garças','Arquipélago do Sal','Jardim de Vidro','Fornalha do Norte','Portão da Lua','Biblioteca Submersa','Ponte das Nuvens','Observatório Azul','Mercado das Horas','Bosque de Pedra','Tanque das Marés','Estação Boreal','Moinho de Bronze']
objects=['a bússola','a carta','a chave','a semente','a lâmina','a coroa','a estrela','a caixa','a lanterna','a máscara','a ampulheta','a pérola','a inscrição','a vela','a concha']
names=['Lira','Ivo','Maíra','Davi','Ravi','Dora','Celina','Téo','Jaci','Ari','Cora','Gael','Bia','Yara','Tom']
motives=['A maré leva um degrau da escada por noite.','As sombras começaram a andar à frente dos donos.','Os barcos voltam vazios e com os sinos tocando.','O mapa da cidade perdeu uma rua inteira.','As pontes tremem a cada badalada.','Uma centelha mantém o último barco aquecido.','Ninguém consegue lembrar o caminho de volta.','A água está apagando os nomes nos livros.','O nevoeiro guardou as vozes dos moradores.','Todas as estrelas sumiram, menos uma.','Os relógios amanheceram com uma hora a menos.','A floresta está virando pó de vidro.','As comportas cederam antes do inverno.','O último trem não encontrou os trilhos.','O vento parou e a farinha está acabando.']
def family(genre):
    g=genre.lower()
    for i,rx in enumerate(['stealth|furtiv|terror|horror|dedução','corrida|kart|runner|veículo|ritmo|esporte|bola','defesa|tower|rts|auto batt|4x|moba','gestão|fazenda|tycoon|constru|idle|economia|sandbox|simulação|automa','carta|baralho|deck|paciência|poker|tcg|ccg|truco|freecell|buraco|bridge|rummy|spades|hearts','merge|fusão|evolução|combinação|incremental','tiro|shooter|bullet|fps|tps|nave|shoot','romance|visual novel|drama|mistério|investiga|história|point|walking|narrativ|fmv','puzzle|lógica|sudoku|xadrez|nonograma|enigmas|ordena|go /|peças|mahjong|raciocínio','captura|criatur|monstr|treino|coleç|cozy|vida|animais']):
        if re.search(rx,g):return i
    return 10
def plot(index,mode,seed):
    p=index%15;q=index//15
    place=places[p];item=objects[q];lead=names[(p+q)%15];ally=names[(p+q+4+mode)%15]
    inc=motives[(p+mode*4)%15]
    texts=[inc+f' {lead} traz {item} até você. {ally} quer levá-la ao conselho antes do anoitecer.',
       f'{ally} abriu a passagem dos mensageiros. Para manter a rota, alguém terá de deixar provisões no caminho.',
       f'{lead} aponta uma trilha sem guardas. Se vocês se perderem, ninguém saberá onde procurar.',
       f'Uma balsa encalhou. {ally} reconheceu as famílias a bordo. É possível salvá-las, mas o conselho terá de esperar.',
       f'O sino de alarme tocou. {lead} encontrou uma segunda pista presa sob o lacre. O conselho escondeu parte da mensagem.',
       f'{ally} distribuiu as provisões e trouxe todos de volta. {lead} levou {item} à praça, onde todos poderiam examiná-la.',
       f'{lead} manteve a promessa. O conselho recebeu {item} antes do toque final. {ally} partiu ao amanhecer para procurar os desaparecidos.']
    if mode==1:texts[0]=f'{ally} deixou um pedido dentro de uma garrafa. '+texts[0]
    if mode==2:texts[0]=f'O selo do conselho é falso. '+texts[0]
    paths=[]
    for a,b,c in [(a,b,c) for a in [1,2] for b in [3,4] for c in [5,6]]:
        path=[]
        for j,k in enumerate([0,a,b,c]):
            path.append(dict(id=str(k),text=texts[k],goal='destino',time=j,place=place,intro=[lead,ally] if not j else [],
               cast=[lead,ally] if j in (0,3) else [ally if k in (1,3) else lead],
               needs=['pista'] if j==3 else [],set=['pista'] if j==2 else [str(k)] if j==3 else [],remove=[],
               promise=['destino'] if j==0 else [],resolve=['destino'] if j==3 else [],tags=['escolha','acao'] if j<3 else [],tension=[2,4,8,2][j]))
        paths.append(path)
    rng=np.random.default_rng(seed)
    edges=[[i,j,int(rng.integers(1,4)),int(rng.integers(1,8)),int(rng.integers(0,3))] for i in range(5) for j in ([1,2] if i==0 else [3,4] if i<3 else [5,6])]
    edges.extend([[5,7,0,0,0],[6,7,0,0,0]])
    return place+' · '+item.capitalize(),texts,paths,edges

def main():
    (web/'materials').mkdir(exist_ok=True)
    material_report=[material(i) for i in range(10)]
    profiles={};stats=collections.Counter();total=collections.Counter();logs={}
    for index,(ref,info) in enumerate(catalog.items()):
        for mode in range(3):
            key=f'{ref}-{mode}';origin=web/'atlas_local/lote'/(key+'.json')
            recipe=json.loads(origin.read_bytes())['recipe']
            seed=recipe['seed']
            native=web/'atlas_local/quadro'/(key+'.png')
            path=native if native.exists() else origin.with_suffix('.jpg')
            image=Image.open(path).convert('RGB').resize((24,24))
            t=inspect('textura',{'rgb':np.asarray(image).tolist()})
            title,texts,paths,edges=plot(index,mode,seed)
            story=inspect('historia',{'paths':paths})
            g=inspect('complexidade',dict(n=8,edges=edges))
            if any(x['alerta'] for x in story.values()):raise ValueError((key,story))
            if any(g[k]['alerta'] for k in ['becos','ciclos','economia','gargalos','dominancia','redundancia']):raise ValueError(key)
            # Se um salto de risco foi encontrado, introduzir um teto para a segunda etapa.
            if g['dificuldade']['alerta']:
                for e in edges:
                    if e[0] in (1,2,3,4):e[3]=min(e[3],4)
                g=inspect('complexidade',dict(n=8,edges=edges))
            color=['#498F89','#84B2CD','#C77750','#AC7AD2','#B3A15F','#538F67'][seed%6]
            design=chroma.analyze(dict(estilo=['natureza','luxo_real','retro'][mode],tokens=dict(surface='#0D222B',ink='#FFF2D8',accent='#77D9C1',primary=color,warm='#EDB46F',success='#ACD878')))
            assert not design['bloqueado']
            pal=design['alternativas'][design['sugestao'] or 'atual']
            alerts=[k for k,v in {**t,**story,**g}.items() if v['alerta']]
            stats.update(alerts);total.update([*t,*g,*story])
            material_id=(seed+int(t['direcao']['coerencia']*6))%10
            profiles[key]=dict(seed=seed,title=title,text=texts,edges=edges[:10],family=family(info['genero']),material=material_id,
             color=pal,energy=max(6,g['reserva']['reserva']+2),danger=g['risco']['pico'],alternatives=round(g['ramificacao']['efetivas'],2),
             grain=round(.13+t['periodicidade']['variacao']+t['costura']['mescla']*.18+t['bandas']['dither']*.01,3),
             angle=round(t['direcao']['angulo']),rough=round(t['rugosidade']['rugosidade'],3),bump=round(t['normais']['relevo'],3),
             detail=round(t['microdetalhe']['nitidez'],2),aniso=t['subamostragem']['anisotropia'],saturation=round(t['cromatismo']['saturacao'],3),
             exposure=round(t['recorte-tonal']['exposicao'],3),alerts=alerts)
            logs[key]=dict(source='jogo' if native.exists() else 'estudo',alerts=alerts,contrast=design['contrastes'][0]['razao'],palette=design['sugestao'] or 'atual',
               route=g['risco']['rota'],endings=story['consequencias']['finais'])
        if index%25==0:print(index,flush=True)
    report=dict(profiles=len(profiles),games=sum(v['source']=='jogo' for v in logs.values()),checked=dict(total),alerts=dict(stats),materials=material_report)
    (web/'data/pilares.js').write_text('window.PILARES='+json.dumps(profiles,ensure_ascii=False,separators=(',',':'))+';\n',encoding='utf8')
    for name,data in [('pilares_resumo',report),('pilares_aplicacao',logs)]:
        (root/'experiencias'/(name+'.json')).write_text(json.dumps(data,ensure_ascii=False,indent=2)+'\n',encoding='utf8')
    print(report['profiles'],report['games'])
if __name__=='__main__':main()
