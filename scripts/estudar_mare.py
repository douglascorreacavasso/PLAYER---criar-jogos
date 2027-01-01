from memoria_cumulativa import build,read,root,json
d=build('experiencias/estudo_mare.json')
cases=read('experiencias/cronicas.json')
sizes=sorted({row['width'] for row in read('experiencias/palco.json') if not row['overflow']})
routes=max(len(v['valid']) for v in cases.values())
depth=max(len(path['order']) for v in cases.values() for path in v['valid'])
d['aplicacao']=dict(larguras=sizes,rotasMinimas=min(routes,2),pistasPorCaso=depth,origens=['cronicas.json','palco.json','grafo#player_asa','grafo#player_ilha'],motores=['Painel','Resposta'])
print(len(d['indice']),sum(bool(x['tags']) for x in d['indice']),len(d['fontes_novas']),len(d['fontes_acumuladas']),d['aplicacao'])
(root/'PROGRAMA_V1/web/data/memoria_mare.js').write_text('const MemoriaMare='+json.dumps(d,ensure_ascii=False,indent=2)+';\nif(typeof module==="object")module.exports=MemoriaMare;\n',encoding='utf8')
