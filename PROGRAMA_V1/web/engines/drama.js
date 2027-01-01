const Drama=(()=>{
 const bond=typeof module==='object'?require('./ramal').affinity:affinity;
 // Each turn has two possible lines keyed by the preceding reply.
 const stories=[
 {title:'A sirene',time:'17h42',turns:[
 ['Lia, o rio já cobriu a régua. Se eu tocar a sirene sem ordem, perdemos a rádio do pai.',null,'Confere a altura comigo, Caio.','Me dá a chave da sirene.'],
 ['A marca vermelha sumiu. Você ainda acha que dá tempo de esperar?','A chave estava no bolso do pai quando ele sumiu. Não consigo girar.','Eu giro. Fala com a ilha.','Guarda a chave. Vou ligar pro prefeito.'],
 ['A ilha ouviu. Dona Lurdes quer saber se pode levar os bichos.','O gabinete desligou na minha cara. A ilha ainda espera uma resposta.','Entra no ar e anuncia os barcos.','Primeiro me ajuda a achar o piloto.'],
 ['Você prometeu dois barcos. Só vejo a lancha azul.','O piloto atende pelo apelido que o pai usava. É ele, Lia?','Escuta a voz comigo.','Corta a linha. É um trote.'],
 ['É o pai. Ele está rebocando a segunda lancha!','A lancha azul deu a volta. Acabamos de perder o contato.','Vamos pedir reforço no ar.','Vou assumir o canal sozinha.'],
 ['Chegaram voluntários. O que eu digo pra eles?','O canal é seu, mas a sirene ainda está na minha mão.','Toca agora, Caio.','Guia a travessia pelo rádio.']],
 ends:['Duas vozes|A sirene soa. Vocês se revezam no microfone até a última família chegar.','Farol de bolso|De rádio em rádio, vocês guiam as lanchas pela curva escura.','Alarme solitário|Caio aciona o alerta e entrega o crachá. Lia faz sozinha o boletim da manhã.','Zona de sombra|Sem o irmão na escuta, Lia perde a ilha por uma hora. A lancha volta ao amanhecer.']},
 {title:'A fita azul',time:'18h06',turns:[
 ['Essa fita tem a letra da mãe, Caio. Por que estava trancada no cofre?',null,'Ela pediu segredo, Lia.','Você mexeu nas minhas coisas?'],
 ['Segredo de família ou da rádio?','O cofre também é meu. Escuta esse chiado.','Vamos ouvir de fone.','Vou abrir o canal no ar.'],
 ['É a mãe lendo os nomes de quem pagou a antena.','Você acabou de transmitir o endereço de três doadores!','Me ajuda a cortar os endereços.','Deixa rodar até o fim.'],
 ['Agora só restam os nomes. Tem um que eu não reconheço.','O telefone não para. Uma menina diz que reconheceu o avô.','Passa a ligação pra mim.','Deixa cair na secretária.'],
 ['A neta mandou uma foto. Foi ele que ergueu a torre.','A mensagem diz que o avô morreu sem ouvir o agradecimento.','Grava uma dedicatória comigo.','Não vamos abrir outra ferida.'],
 ['A dedicatória ficou bonita. E a gravação da mãe?','A fita chegou ao fim. O que fazemos com ela?','Doa ao arquivo com acesso restrito.','Devolve à família do doador.']],
 ends:['Sala de escuta|Os irmãos catalogam juntos a coleção. Só as famílias ouvem os trechos privados.','Correio fluvial|A neta recebe a fita e grava uma resposta para os irmãos.','Número 43|Lia assina o depósito sozinha. Caio nunca pede a chave da cabine.','Pacote sem volta|A neta guarda a fita. A rádio fica com uma caixa vazia e dois relatos incompatíveis.']},
 {title:'Última onda',time:'18h37',turns:[
 ['O comprador chegou, Lia. Daqui a dez minutos a nossa frequência vira propaganda.',null,'Vamos ler juntos a cláusula oito.','Assina logo. A dívida vence hoje.'],
 ['A associação tem preferência, mas precisa cobrir a oferta.','A caneta falhou. Quer mesmo vender a última coisa que era nossa?','Vou chamar os moradores.','Quero negociar direto.'],
 ['Tem quarenta pessoas lá fora com envelopes.','Ele dobrou o preço se a gente sair sem se despedir.','Abre a porta da cabine.','Tranca a porta e conta o dinheiro.'],
 ['O carteiro trouxe um contrato antigo da cooperativa.','Falta exatamente uma parcela. Onde está o contrato antigo?','Procura comigo na gaveta do pai.','Vou conferir sozinha.'],
 ['A cooperativa é dona da torre! Temos margem pra negociar.','O papel está rasgado. Só dá pra ler a palavra cessão.','Vamos dividir a frequência.','Quero as chaves só pra mim.'],
 ['Conseguimos ficar com o horário da noite. Quem estreia?','O comprador saiu. Sobrou uma bateria e uma noite. Quem fala?','Chama o bairro pro microfone.','Lê a carta do pai.']],
 ends:['Rádio da rua|A primeira assembleia vai ao ar. Vocês ganham o turno fixo de domingo.','Herança|A carta pede um minuto de silêncio. Os dois ficam de mãos dadas até a luz voltar.','Porta aberta|O bairro ocupa a cabine. Caio pega o último ônibus sem se despedir.','O eco|Lia lê sozinha. Na outra margem, Caio desliga o rádio antes da assinatura.']}
 ];
 function read(m,path){
  const s=stories[m],i=path.length;
  if(!s||i>6||/[^01]/.test(path))throw Error('Rota inválida');
  let trust=0;
  const journal=[...path].map((n,j)=>{
   if(j<5)trust=bond({trust,delta:(+n===+(m===0&&j===2))?1:-1}).trust;
   return s.turns[j][2+Number(n)];
  });
  const actor=+(m!==1);
  if(i===6){
   const [ending,line]=s.ends[(trust>0?0:2)+Number(path[5])].split('|');
   return {ending,line,trust,journal,actor};
  }
  const [a,b,...choices]=s.turns[i];
  return {line:path.endsWith('1')?b:a,choices,trust,journal,actor};
 }
 return {stories,read};
})();
if(typeof module==='object')module.exports=Drama;
