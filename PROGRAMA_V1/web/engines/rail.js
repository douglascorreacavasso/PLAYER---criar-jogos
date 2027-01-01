'use strict';
const Ramal=(()=>{
 const decide=typeof module==='object'?require('./ramal').consequence:consequence;
 const cast=[['Celina','Telegrafista'],['Dário','Maquinista'],['Iara','Fotógrafa']];
 // Cada par contém a fala seguinte para as duas respostas anteriores.
 const stories=[
 {
 title:'O fio da serra',facts:['Código da ponte','Canal livre'],voices:[0,1,2,0,1],
 intro:'O último trem espera sua autorização. A linha da serra está muda há seis horas. Agora o telégrafo bateu três vezes. É a senha do meu pai. Ele morreu em julho.',
 beats:[
 [['Decifrar as batidas com Celina',1,1],['Exigir a fita do telégrafo',-1,1]],
 ['O pai dela ensinava esse código aos operários da ponte. Três batidas pedem uma inspeção. Posso mandar o ajudante, se você ficar com a máquina.','Você arrancou a fita, mas deixou a moça tremendo. Está escrito aqui, em pontos e traços. Inspecionar o vão central.'],
 [['Assumir a cabine e mandar o ajudante',1,0],['Usar a linha de serviço para pedir socorro',0,2]],
 ['Vi o ajudante sair com a lanterna. Na minha chapa, a ponte tem uma sombra onde devia haver uma coluna. Quer ver?','O fio de serviço chega à pedreira. Na foto que fiz de lá aparece uma rachadura. Se o trem passar, a pedra cede.'],
 [['Levar a foto ao chefe',-1,0],['Pedir a Iara que sinalize da pedreira',1,2]],
 ['O chefe trancou a foto na gaveta. Já tirou o relógio do bolso duas vezes. Você vai assinar a partida?','Iara respondeu com dois clarões. Ela encontrou o cabo reserva do meu pai. Dá para falar com os dois lados da ponte.'],
 [['Dividir a decisão com a equipe',1,0],['Assinar a ordem sem ouvir ninguém',-2,0]],
 ['O primeiro passageiro deixou o vagão e veio ajudar. Os outros estão esperando sua palavra.','Sua assinatura está no papel. Minha mão continua no freio. O que vai ser?']],
 ends:[['Fechar a linha até o amanhecer','Vigília','A coluna cede às quatro. Na plataforma, cento e duas pessoas acordam com o barulho. Celina escreve o nome do pai na ficha de inspeção.'],
 ['Mandar o trem voltar ao vale','Bilhete de volta','O trem recua devagar. Quando o sol aparece, o vale inteiro sabe que a ponte está quebrada. O chefe perde o cargo. O ramal fecha por um ano.'],
 ['Coordenar duas equipes pelo cabo reserva','Vozes na pedra','Celina marca o ritmo das escoras pelo telégrafo. Às seis, um carrinho de inspeção cruza o vão. Do outro lado, vinte martelos repetem as três batidas.']]
 },
 {
 title:'A passageira de papel',facts:['Negativo intacto','Nome verdadeiro'],voices:[2,0,1,2,0],
 intro:'Fotografei o embarque. Esta mulher aparece em todas as janelas, mas não consta na lista. O fiscal quer levar meu filme. Posso esconder a câmera com você?',
 beats:[
 [['Guardar a câmera sob o casaco',1,1],['Pedir que ela entregue o filme',-1,0]],
 ['A câmera ainda está seca. Olhe a borda do negativo. A figura está do lado de fora, refletida no vidro.','O fiscal levou o rolo. Iara ficou com uma cópia de teste. A figura tem o uniforme das bilheteiras antigas.'],
 [['Pesquisar os nomes na folha de pagamento',0,2],['Revelar a cópia de reserva no laboratório',1,1]],
 ['Alzira. Ela vendia bilhetes aos domingos. Depois da greve, apagaram o nome dela do quadro. Não quero perder meu emprego também.','Na cópia aparece um broche de latão. Era das mulheres que organizavam a caixa de auxílio. Tenho um igual no bolso.'],
 [['Prometer sigilo e examinar o broche',1,2],['Chamar o fiscal para ouvir Dário',-1,0]],
 ['No verso está gravado “Alzira, tesoureira”. Encontrei a mulher na sala de espera. Ela quer que a estação devolva o dinheiro das famílias.','Dário não disse nada na frente do fiscal. Encontrei a mulher sozinha. Ela quer provar que trabalhou aqui.'],
 [['Perguntar o que ela autoriza publicar',1,0],['Decidir por ela',-2,0]],
 ['Ela aceita mostrar o rosto se os nomes das famílias ficarem em segredo. A edição da manhã fecha em cinco minutos.','O editor já compôs o título. Ainda podemos trocar a primeira página.']],
 ends:[['Publicar só a denúncia','Sem retrato','O jornal circula sem foto. Três antigas bilheteiras aparecem para depor. A quarta manda um bilhete pedindo tempo.'],
 ['Entregar o material à passageira','Álbum de família','Ela guarda o envelope no vestido. Meses depois, a estação recebe uma caixa com cartas de todas as famílias.'],
 ['Publicar a prova com autorização','A janela','No domingo, Alzira abre o guichê da nova cooperativa. Iara faz outro retrato. Desta vez, a janela está aberta.']]
 },
 {
 title:'O vagão das sementes',facts:['Chave do porão','Mapa dos desvios'],voices:[1,2,0,1,2],
 intro:'O rio já cobriu a estrada. Só temos força para puxar um vagão serra acima. Num estão as sementes da próxima safra. No outro, os instrumentos da banda. Meu filho toca lá.',
 beats:[
 [['Inspecionar o porão da locomotiva',0,1],['Ouvir o plano do músico',1,0]],
 ['Achei um espaço entre as ferramentas. Cabem seis sacos, se tirarmos o banco. Há uma chave pendurada na porta.','Seu filho sugeriu usar o desvio antigo. Ele desenhou o caminho no verso da partitura.'],
 [['Pedir uma cópia da chave',1,1],['Seguir o traçado da partitura',0,2]],
 ['O porão está aberto. Mas o banco é onde Dário dorme nos turnos duplos. Alguém perguntou se ele concorda?','O desvio termina no armazém alto. Se soltarmos um vagão ali, a água não o alcança. Precisamos saber onde fica a agulha.'],
 [['Pedir a Dário o mapa e a permissão',1,2],['Desmontar o banco sem consultar',-2,0]],
 ['Tome o mapa. E pode tirar o banco. Meu filho vai reclamar quando descobrir que terá de carregar a tuba no colo.','Tiraram meu banco. Podiam ter pedido. A água já bate no primeiro degrau.'],
 [['Organizar um mutirão na plataforma',1,0],['Mandar todos saírem do caminho',-1,0]],
 ['Há gente suficiente para soltar os engates e levar a carga menor à mão. Qual é a ordem?','A banda se afastou da linha. O rio não vai esperar outra votação.']],
 ends:[['Levar as sementes','Primeira chuva','O milho nasce em novembro. No coreto vazio, as crianças inventam uma bateria com latas de sementes.'],
 ['Levar os instrumentos','Concerto de domingo','A banda toca em sete cidades. A renda compra sementes para metade das famílias. As outras dividem as mudas.'],
 ['Guardar a banda no desvio e levar as sementes','Duas viagens','O vagão dos instrumentos espera no alto. As sementes sobem com a locomotiva. Quando as águas baixam, Dário encontra um banco novo na cabine.']]
 }];
 function read(m,path){
  const story=stories[m];
  let state={trust:0,mask:0,unlocked:false},text=story.intro;
  const history=[];
  for(const [i,choice] of path.entries()){
   if(!Number.isInteger(choice)||choice<0||i>4||choice>(i===4&&state.unlocked?2:1))throw Error('Escolha inválida');
   const options=i===4?story.ends:story.beats[i*2],option=options[choice];
   history.push({speaker:cast[story.voices[i]][0],text,choice:option[0]});
   if(i===4)return {...state,history,end:option[1],text:option[2],actor:story.voices[i],options:[]};
   state=decide({...state,delta:option[1],add:option[2],threshold:2,need:3});
   text=story.beats[i*2+1][choice];
  }
  const i=path.length;
  return {...state,history,text,actor:story.voices[i],options:(i<4?story.beats[i*2]:story.ends.slice(0,state.unlocked?3:2)).map(a=>a[0])};
 }
 return {cast,stories,read};
})();
if(typeof module==='object')module.exports=Ramal;
