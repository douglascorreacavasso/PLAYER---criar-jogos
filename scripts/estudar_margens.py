from memoria_cumulativa import build,read,root,json
d=build('experiencias/estudo_margens.json')
ramal=read('experiencias/ramal.json')
past=read('experiencias/mare.json')
cais=json.loads((root/'PROGRAMA_V1/web/data/estudo_cais.js').read_text(encoding='utf8').split('=',1)[1].strip().rstrip(';'))
d['aplicacao']=dict(larguras=sorted({row['width'] for row in read('experiencias/palco.json') if not row['overflow']}),
 rotasMinimas=max(x['paths'] for x in ramal)+1,finaisMinimos=max(len(x['endings']) for x in ramal)+1,
 decisoes=min(x['ordens'] for x in past),resposta=cais['parametros_experimentais']['guarda'],
 origens=['ramal.json','mare.json','estudo_cais.js','palco.json','grafo#player_ramal'],motores=['Painel','Olhar','Transição','Vínculo'])
print(len(d['indice']),sum(bool(x['tags']) for x in d['indice']),len(d['fontes_novas']),len(d['fontes_acumuladas']),d['aplicacao'])
(root/'PROGRAMA_V1/web/data/memoria_margens.js').write_text('const MemoriaMargens='+json.dumps(d,ensure_ascii=False,indent=2)+';\nif(typeof module==="object")module.exports=MemoriaMargens;\n',encoding='utf8')
