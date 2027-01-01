'use strict';
const TidesHouse=(()=>{
 const N=typeof module==='object',E=N?require('./mare'):{discovery,guide},memory=N?require('../data/memoria_mare'):MemoriaMare;
 const places=['Cais da Lua','Oficina de Bento'];
 const spots=[
 ['Correio',8,53],['Lia',25,48],['Barco',63,71],['Lampião',93,30],['Corda',81,89],
 ['Luneta',15,37],['Relógio',46,25],['Mapa',63,28],['Bento',79,51],['Baú',53,74]];
 const rooms=i=>i<5?0:1;
 // Local, condições, item necessário, descoberta, anotação, pista indireta.
 const cases=[
 ['A carta de amanhã','Lia recebeu uma carta com a data de amanhã. Descubra de onde ela veio antes que o último barco parta.',[
 [1,0,-1,'Carta selada','Lia diz “A caligrafia é da minha mãe. Mas ela sumiu no inverno passado.”','Alguém no cais espera uma resposta.'],
 [2,0,-1,'Chave de latão','Uma chave presa entre as tábuas. A cabeça tem o desenho de uma onda.','Procure entre as tábuas de uma embarcação.'],
 [3,1,0,'Marca d’água','Contra a luz, a carta revela uma torre e três traços.','Papel fino guarda segredos quando iluminado.'],
 [9,2,1,'Livro de bordo','A chave gira. A última página registra uma partida para a ilha às três horas.','O metal dourado combina com uma fechadura na oficina.'],
 [5,4,-1,'Sinal triplo','Na torre, alguém repete três clarões. A janela está aberta.','A torre está longe demais para ser vista a olho nu.'],
 [8,24,-1,'Assinatura','Bento diz “É o código de Amélia, a mãe de Lia. Ela sempre data os avisos pela maré que vem, não pela que passou.”','Um artesão conhece os sinais do mar.']],
 'De onde veio a mensagem?', ['Do barco','Do farol','Do correio'],1,
 ['Levar Lia à ilha','Responder por sinais'],['Na luz da manhã, Lia salta do barco. A mãe a esperava no primeiro degrau.','Lia acende o lampião três vezes. Do outro lado, três clarões devolvem o abraço.']],
 ['O minuto roubado','O sino toca antes da hora e as canoas encalham na vazante. Quem mexeu no relógio?',[
 [4,0,-1,'Fio de cobre','Entre as voltas da corda, há um fio fino cortado com alicate.','Uma fibra metálica se esconde entre fibras de cânhamo.'],
 [8,0,-1,'Lente de bolso','Bento diz “Dou corda ao relógio toda noite. Examine o mecanismo com isto.”','Converse com quem cuida das horas.'],
 [6,2,1,'Dente serrado','Pela lente aparece um dente serrado. Há pó vermelho na engrenagem.','Observe de perto os ponteiros.'],
 [0,1,0,'Recibo de reparo','O fio pesca um recibo pela abertura. Lia pagou por um alicate e tinta vermelha.','Um gancho fino alcança o fundo de uma caixa no cais.'],
 [1,12,-1,'Confissão','Lia diz “Adiantei o sino para impedir a saída. Há um recife novo na rota antiga!”','Pergunte a quem pagou pelo alicate.'],
 [7,16,-1,'Rota de emergência','No mapa, Lia marcou a passagem segura ao norte. As pedras ficam ao sul.','Confira se a história bate com a carta náutica.']],
 'Por onde as canoas podem sair?', ['Pelo norte','Pelo sul','Pelo recife'],0,
 ['Reparar o relógio','Mudar o sinal'],['Bento repõe o dente. Lia entrega a cada família uma cópia do novo mapa.','Agora duas badaladas significam perigo. Nenhuma canoa volta a encalhar.']],
 ['A ilha apagada','Uma ilha desapareceu dos mapas. Reconstitua a rota antes que os moradores percam a última balsa.',[
 [0,0,-1,'Postal antigo','No verso do postal, um menino desenhou duas ilhas ligadas por uma ponte.','Uma paisagem viajou pelo correio.'],
 [9,0,-1,'Espelho de mão','O baú está aberto. Há um pequeno espelho entre ferramentas de navegação.','O artesão guarda seus instrumentos junto da bancada.'],
 [7,1,0,'Costa raspada','O postal coincide com a linha apagada do mapa. Um risco aponta para a luneta.','Compare dois desenhos da mesma costa.'],
 [5,2,1,'Inscrição invertida','No reflexo, lê-se uma frase gravada no tubo. “Siga a sombra do lampião.”','A gravação de um instrumento óptico está ao contrário.'],
 [3,12,-1,'Seta na pedra','A sombra recorta uma seta no chão. Ela aponta para o casco do barco.','Uma fonte de luz projeta o caminho no cais.'],
 [2,16,-1,'Bilhete da balsa','Sob o banco, o bilhete informa que a passagem emerge apenas na maré baixa.','O casco indicado pela seta esconde um documento.']],
 'Quando a ponte reaparece?', ['À meia-noite','Na maré cheia','Na maré baixa'],2,
 ['Publicar a rota','Guiar a balsa'],['A ponte volta ao mapa com um aviso de maré. A ilha recupera seu nome.','Você conduz a primeira travessia em anos. Na outra margem, uma mesa está posta.']]
 ];
 function init(m){return {m,state:0,room:0,item:-1,requests:0,ending:-1,solved:false}}
 function hint(s){
  const rows=cases[s.m][2],r=E.guide({state:s.state,needs:rows.map(a=>a[1]),goal:63,requests:s.requests});
  if(r.action<0)return 'Confira as pistas e responda à pergunta.';
  s.requests=Math.min(2,s.requests+1);
  const [i,,item,,,text]=rows[r.action];
  return [text,places[rooms(i)]+' · '+spots[i][0],item<0?'Examine '+spots[i][0]+'.':'Selecione '+rows[item][3]+' e toque em '+spots[i][0]+'.'][r.level];
 }
 function act(s,id){
  const rows=cases[s.m][2],j=rows.findIndex(a=>a[0]===id);
  if(rooms(id)!==s.room||s.solved)return '';
  if(j<0)return ['A portinhola está fechada.','Lia separa cartas por destino.','O casco balança na água escura.','A chama resiste à brisa.','A corda cheira a sal.','A lente reflete a lua.','Os ponteiros avançam.','A tinta desbotou nas bordas.','Bento limpa as ferramentas.','O fecho não cede.'][id];
  const [,need,item,title,note,clue]=rows[j],bit=1<<j;
  if(s.state&bit)return note;
  const r=E.discovery({state:s.state,bit,need});
  if(!r.ready)return 'Falta uma pista. '+rows[Math.log2(r.missing&-r.missing)][5];
  if(item!==s.item)return item<0?'Guarde o objeto selecionado para investigar.':clue+' Escolha um objeto da bolsa.';
  s.state=r.next;s.item=-1;s.requests=0;
  return title+' · '+note;
 }
 return {cases,places,spots,rooms,init,hint,act,goal:memory.aplicacao.pistasPorCaso};
})();
if(typeof module==='object')module.exports=TidesHouse;
