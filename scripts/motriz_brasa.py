"""Calibra a região do fogo usando o MOTRIZ e as fábricas de Douglas."""
import io, json, os, sys, subprocess, importlib.util, statistics
from pathlib import Path
from PIL import Image
from playwright.sync_api import sync_playwright

root=Path(__file__).resolve().parents[1]
web=root/'PROGRAMA_V1/web'
motriz=Path(os.getenv('MOTRIZ_SRC',root.parent/'MOTRIZ-R7'))
meta=Path(os.getenv('META_SRC',root.parent/'Meta-R7'))
engines=motriz/'motores'
brasa=root/'motriz/brasa/0.1.0'
sys.path[:0]=[str(motriz),str(meta/'app'),str(engines/'aprendiz/0.1.0')]
from motriz import contrato, provas
import fabrica as mmc
import p_plano

def factory(name,path):
    spec=importlib.util.spec_from_file_location(name,engines/path)
    mod=importlib.util.module_from_spec(spec)
    sys.modules[name]=mod
    spec.loader.exec_module(mod)
    return mod

rules=factory('rules_r7','fabricade-regras-mre/0.1.0/fonte/mre.py')
formula=factory('formula_r7','fabricade-formula-engine/0.1.0/fonte/engine.py')
def batch(path,inputs):
    run=contrato.rodar(str(path),[dict(entrada=x) for x in inputs],limite_s=90)
    if 'erro_carga' in run: raise RuntimeError(run)
    outputs=[]
    for row in run['resultados']:
        if not row['ok'] or 'erro' in row['saida']:raise RuntimeError(row)
        outputs.append(row['saida'])
    return outputs

def photometry(samples):
    results=batch(engines/'luz-material-visual/0.1.0',[{'dados':{'grade':g}} for g in samples])
    return [dict(brilho=x['resultado']['luminancia']['media'],branco=x['resultado']['exposicao']['brancos_quase_clipped'],
                 contraste=x['resultado']['contraste']['diferenca_local_media']) for x in results]

def sample(image,box):
    w,h=image.size
    crop=image.convert('RGB').crop(tuple(round(t*n) for t,n in zip(box,(w,h,w,h)))).resize((32,40))
    return [[crop.getpixel((i,j)) for i in range(32)] for j in range(40)]

def plan(blocked=()):
    # Declarar dependências, não a ordem. Uma rota barata sem aferição não entrega evidência.
    dependencies={'guardar':(['validado'],'memoria'),'medir':(['referencia'],'perfil'),
        'renderizar':(['parametros'],'quadros'),'comparar':(['perfil','quadros'],'desvio'),
        'calibrar':(['perfil'],'parametros'),'verificar':(['desvio'],'validado')}
    facts=['referencia']+[f for _,f in dependencies.values()]
    actions=[dict(nome=k,requer=req,acrescenta=[out]) for k,(req,out) in dependencies.items()]
    return p_plano.replanejar(dict(fatos=facts,atual={k:k=='referencia' for k in facts},
       objetivo={'memoria':True},acoes=actions,bloqueadas=list(blocked)))

def capture(configs):
    with sync_playwright() as p:
        browser=p.chromium.launch(channel='msedge',headless=True,args=['--enable-unsafe-swiftshader'])
        page=browser.new_page(viewport={'width':1220,'height':810})
        page.set_default_timeout(15000)
        errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
        original=subprocess.check_output(['git','show','50d96c7a:PROGRAMA_V1/web/cain_atlas.js'],cwd=root).decode()
        samples=[]
        for i,config in enumerate(configs):
            code=original.replace('3.52-pitch*5','2.48-pitch*5') if i==0 else (web/'cain_atlas.js').read_text(encoding='utf8')
            code=code.replace('draw(last);','window.advance=t=>{game.step(t);renderer.render(game.scene,game.camera)};window.advance(0);')
            page.unroute('**/cain_atlas.js')
            page.route('**/cain_atlas.js',lambda route:route.fulfill(content_type='application/javascript',body='window.MOTRIZ_RECIPE='+json.dumps(config)+';'+code))
            page.goto((web/'cain_atlas.html').as_uri())
            page.wait_for_function('!!window.advance')
            for dt in (.1,.42,.51,1.13):
                page.evaluate('t=>advance(t)',dt)
                frame=Image.open(io.BytesIO(page.locator('canvas').screenshot()))
                samples.append(sample(frame,(.694,.535,.946,.865)))
            print('Quadros',i,flush=True)
        browser.close()
        if errors:raise RuntimeError(errors)
        return samples

def run():
    proof=provas.rodar_provas(str(brasa))
    if not proof['aprovado']:raise RuntimeError(proof)
    recipe=plan()
    assert plan(['comparar'])['estado']=='sem_plano_no_modelo'
    report=dict(plano=recipe['passos'],provas=[p['prova'] for p in proof['provas']],aprovacao_visual=False)
    factors='0.74 + 0.46*sqrt(luz)'
    for action in recipe['passos']:
        if action=='medir':
            target=photometry([sample(Image.open(web/'atlas_local/01.01.png'),(.58,.63,.82,.96))])[0]
            report['referencia']=target
        elif action=='calibrar':
            gain=float(formula.evaluate(factors,['luz'],[[target['brilho']]])[0])
            configs=[{},*[dict(gain=round(gain*f,4),illuminance=i,halo=h) for f,i,h in [(.78,16,.14),(1,25,.22),(1.21,36,.31)]]]
            report['formula']=factors
        elif action=='renderizar':
            samples=capture(configs)
        elif action=='comparar':
            profiles=photometry(samples)
            scores=batch(brasa,[dict(alvo=target,quadro=x) for x in profiles])
            report['ensaios']=[]
            for i,c in enumerate(configs):
                rows=scores[i*4:i*4+4]
                report['ensaios'].append(dict(config=c,treino=statistics.mean(x['desvio'] for x in rows[:2]),
                  reserva=statistics.mean(x['desvio'] for x in rows[2:]),branco=statistics.mean(x['branco'] for x in profiles[i*4:i*4+4])))
        elif action=='verificar':
            base,*options=report['ensaios']
            best=min(options,key=lambda x:x['treino'])
            rule=rules.Regra('emissao',((('melhor_treino',True),('melhor_reserva',True),('sem_estouro_adicional',True)),),'candidato')
            obs=[rules.Observacao('melhor_'+k,best[k]<base[k],'BRASA') for k in ('treino','reserva')]
            obs.append(rules.Observacao('sem_estouro_adicional',best['branco']<=base['branco'],'Luz e Material'))
            report['regra']=rule.texto()
            report['resultado']=rules.MotorRegras().avaliar(rule,obs).value
            report['selecionado']=best['config']
        elif action=='guardar':
            steps=recipe['passos']
            graph=dict(nodes=steps,edges=[dict(source=a,target=b) for a,b in zip(steps,steps[1:])])
            report['metacognicao']=mmc.graph_profile(graph)
            db=Path.home()/'.mmc29'/'player_motriz_r7.sqlite'
            db.parent.mkdir(exist_ok=True)
            memory=mmc.Memory(db)
            out=root/'experiencias/motriz_brasa.json'
            out.write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n',encoding='utf8')
            memory.add(mmc.analyze(out))
            memory.close()
            if report['resultado']!='verdadeiro':raise RuntimeError(report)
            (web/'engines/motriz_recipe.js').write_text('window.MOTRIZ_RECIPE='+json.dumps({**best['config'],'etapas':steps})+';\n',encoding='utf8')
            print(report['ensaios'],best)
if __name__=='__main__':run()
