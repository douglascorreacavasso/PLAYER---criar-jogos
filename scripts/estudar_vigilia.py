from memoria_cumulativa import build,root,json
def memory(name):
 return json.loads((root/f'PROGRAMA_V1/web/data/memoria_{name}.js').read_text(encoding='utf8').split('=',1)[1].split(';\nif(typeof')[0])['aplicacao']
d=build('experiencias/estudo_vigilia.json')
d['aplicacao']=memory('orla')
d['aplicacao']['motores']+=['Relevo de superfície','Reação em grupo']
d['aplicacao']['evidencias']=[x['origem'] for x in d['indice'] if len(x['tags'])>=4]
print(len(d['indice']),len(d['fontes_novas']),len(d['fontes_acumuladas']))
(root/'PROGRAMA_V1/web/data/memoria_vigilia.js').write_text('const MemoriaVigilia='+json.dumps(d,ensure_ascii=False,indent=2)+';\nif(typeof module==="object")module.exports=MemoriaVigilia;\n',encoding='utf8')
