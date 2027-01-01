from memoria_cumulativa import build,read,root,json
d=build('experiencias/estudo_ramal.json')
past=read('experiencias/mare.json')
cais=json.loads((root/'PROGRAMA_V1/web/data/estudo_cais.js').read_text(encoding='utf8').split('=',1)[1].strip().rstrip(';'))
d['aplicacao']=dict(larguras=sorted({row['width'] for row in read('experiencias/palco.json') if not row['overflow']}),
 minimoDeRotas=min(x['ordens'] for x in past),resposta=cais['parametros_experimentais']['guarda'],
 origens=['mare.json','estudo_cais.js','palco.json','grafo#player_mare'],motores=['Painel','Resposta','Transição'])
print(len(d['indice']),sum(bool(x['tags']) for x in d['indice']),len(d['fontes_novas']),len(d['fontes_acumuladas']),d['aplicacao'])
(root/'PROGRAMA_V1/web/data/memoria_ramal.js').write_text('const MemoriaRamal='+json.dumps(d,ensure_ascii=False,indent=2)+';\nif(typeof module==="object")module.exports=MemoriaRamal;\n',encoding='utf8')
