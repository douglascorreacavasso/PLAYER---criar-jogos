from memoria_cumulativa import build,root,json
def memory(name):
 return json.loads((root/f'PROGRAMA_V1/web/data/memoria_{name}.js').read_text(encoding='utf8').split('=',1)[1].split(';\nif(typeof')[0])['aplicacao']
d=build('experiencias/estudo_sal.json')
island=memory('ilha')
old=memory('margens')
d['aplicacao']=dict(modelo=island['modelo'],tecido=island['tecido'],passo=island['passo'],resposta=old['resposta'],larguras=old['larguras'],motores=['PlayerRig','Palco','Atuação','Olhar','Transição'])
print(len(d['indice']),len(d['fontes_novas']),len(d['fontes_acumuladas']))
(root/'PROGRAMA_V1/web/data/memoria_sal.js').write_text('const MemoriaSal='+json.dumps(d,ensure_ascii=False,indent=2)+';\nif(typeof module==="object")module.exports=MemoriaSal;\n',encoding='utf8')
