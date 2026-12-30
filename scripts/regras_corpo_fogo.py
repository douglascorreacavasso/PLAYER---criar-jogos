"""Confronta medições de jogo com regras explícitas. Não infere anatomia de espécies desconhecidas."""
import subprocess
from motriz_brasa import root, rules, mmc, json, Path
obs=json.loads(subprocess.check_output(['node','PROGRAMA_V1/tests/brasa.test.js'],cwd=root))
sources={
 'figura':'https://www.proko.com/course-lesson/human-proportions-average-figure',
 'marcha':'https://pmc.ncbi.nlm.nih.gov/articles/PMC10113840/',
 'bracos':'https://pubmed.ncbi.nlm.nih.gov/21945656/',
 'equino':'https://pubs.extension.wsu.edu/product/beginning-horsemanship-mm/',
 'agua':'https://www.usgs.gov/water-science-school/science/evaporation-and-water-cycle',
 'fumaca':'https://www.fs.usda.gov/pnw/pubs/pnw_gtr887.pdf#page=84'}
report=dict(fontes=sources,medidas=obs,regras=[],escopo='Heurísticas artísticas e unidades de simulação. Sem validação física ou biológica.')
def test(key,references,facts):
    r=rules.Regra(key,(tuple((name,True) for name in facts),),'passou_'+key)
    obs=[rules.Observacao(name,bool(value),'brasa.test.js') for name,value in facts.items()]
    machine=rules.MotorRegras()
    result=machine.avaliar(r,obs).value
    assert result=='verdadeiro'
    assert machine.avaliar(r,obs[:-1]).value=='desconhecido'
    conflict=rules.Observacao(obs[0].chave,False,'contraprova')
    assert machine.avaliar(r,[*obs,conflict]).value=='conflitante'
    report['regras'].append(dict(id=key,regra=r.texto(),fontes=references,resultado=result))
for role in ('knight','guardian','runner'):
    test(role,['figura','marcha','bracos'],dict(proporcao_adulta=7<obs[role]['heads']<8.4,
        quadril_central=.47<obs[role]['pelvis']<.56,apoio_60=obs['stance']==60,
        bracos_alternados=obs['alternating']))
test('equino',['equino'],dict(passo_quatro=obs['horseWalk']==4,trote_diagonal=obs['horseTrot']==[['LH','RF'],['RH','LF']]))
test('fogueira',['agua','fumaca'],dict(gelo_derrete=obs['ice']['ice']==0,
    resposta_diferida=0<obs['water']['off']<obs['ice']['off'],
    vapor_e_fumaca=all(obs[k]['evaporated'] and obs[k]['residual'] for k in ('water','ice')),
    luz_cessa=all(obs[k]['intensity']==0 for k in ('water','ice'))))
path=root/'experiencias/regras_corpo_fogo.json'
path.write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n',encoding='utf8')
memory=mmc.Memory(Path.home()/'.mmc29'/'player_motriz_r7.sqlite')
memory.add(mmc.analyze(path))
memory.close()
print(len(report['regras']),'regras verificadas com ausência e conflito de evidência')
