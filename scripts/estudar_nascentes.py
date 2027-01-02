from memoria_cumulativa import build,root,json
d=build('experiencias/estudo_nascentes.json')
web=root/'PROGRAMA_V1/web/data'
a=json.loads((web/'memoria_neblina.js').read_text(encoding='utf8').split('=',1)[1].split(';\nif(typeof')[0])['aplicacao']
a['motores']+=['Exposição na trilha','Reserva de insumo','Lavra assistida']
a['evidencias']=[x['origem'] for x in d['indice'] if len(x['tags'])>=4]
a['regras']=json.loads((root/'experiencias/revisao.json').read_bytes())['aprendizado']
a['passo']=1/60
d['aplicacao']=a
print(len(d['indice']),len(d['fontes_novas']),len(d['fontes_acumuladas']))
(web/'memoria_nascentes.js').write_text('const MemoriaNascentes='+json.dumps(d,ensure_ascii=False,indent=2)+';\nif(typeof module==="object")module.exports=MemoriaNascentes;\n',encoding='utf8')
