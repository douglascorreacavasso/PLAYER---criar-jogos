from memoria_cumulativa import build,root,json
d=build('experiencias/estudo_trinca.json')
web=root/'PROGRAMA_V1/web/data'
a=json.loads((web/'memoria_farol.js').read_text(encoding='utf8').split('=',1)[1].split(';\nif(typeof')[0])['aplicacao']
a['motores']+=['Vigia do farol','Tiro de área']
a['evidencias']=[x['origem'] for x in d['indice'] if len(x['tags'])>=4]
a['regras']=json.loads((root/'experiencias/revisao.json').read_bytes())['aprendizado']
a['passo']=1/60
d['aplicacao']=a
print(len(d['indice']),len(d['fontes_novas']),len(d['fontes_acumuladas']))
(web/'memoria_trinca.js').write_text('const MemoriaTrinca='+json.dumps(d,ensure_ascii=False,indent=2)+';\nif(typeof module==="object")module.exports=MemoriaTrinca;\n',encoding='utf8')
