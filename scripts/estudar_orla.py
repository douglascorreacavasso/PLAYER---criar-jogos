from memoria_cumulativa import build,root,json
def memory(name):
 return json.loads((root/f'PROGRAMA_V1/web/data/memoria_{name}.js').read_text(encoding='utf8').split('=',1)[1].split(';\nif(typeof')[0])['aplicacao']
d=build('experiencias/estudo_orla.json')
d['aplicacao']=memory('sal')
d['aplicacao']['motores']+=['Máscara 3D','Duelo']
d['aplicacao']['evidencias']=[x['origem'] for x in d['indice'] if len(x['tags'])>=4]
print(len(d['indice']),len(d['fontes_novas']),len(d['fontes_acumuladas']))
(root/'PROGRAMA_V1/web/data/memoria_orla.js').write_text('const MemoriaOrla='+json.dumps(d,ensure_ascii=False,indent=2)+';\nif(typeof module==="object")module.exports=MemoriaOrla;\n',encoding='utf8')
