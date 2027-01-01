from memoria_cumulativa import build,root,json
def memory(name):
 return json.loads((root/f'PROGRAMA_V1/web/data/memoria_{name}.js').read_text(encoding='utf8').split('=',1)[1].split(';\nif(typeof')[0])['aplicacao']
d=build('experiencias/estudo_estuario.json')
d['aplicacao']=memory('vale')
d['aplicacao']['motores']+=['Alfaiataria','Relevo facial anatômico']
d['aplicacao']['evidencias']=[x['origem'] for x in d['indice'] if len(x['tags'])>=4]
from statistics import median
photos=[x for x in d['estudo']['fontes'] if 'ratio' in x]
d['aplicacao']['luz']=dict(ratio=median(x['ratio'] for x in photos),contrast=median(x['contrast'] for x in photos))
print(d['aplicacao']['luz'])
print(len(d['indice']),len(d['fontes_novas']),len(d['fontes_acumuladas']))
(root/'PROGRAMA_V1/web/data/memoria_estuario.js').write_text('const MemoriaEstuario='+json.dumps(d,ensure_ascii=False,indent=2)+';\nif(typeof module==="object")module.exports=MemoriaEstuario;\n',encoding='utf8')
