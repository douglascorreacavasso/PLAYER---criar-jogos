'use strict';
const Archive=(()=>{
const M=typeof module==='object'?require('./cronicas.js'):globalThis;
const modes=['Inquérito','Cronologia','Depoimento'];
const cases=[
 ['O trem das onze','Mara','Estação do Norte','Quando meu pai sumiu, deixei uma carta na bilheteria. Hoje ela voltou com um furo de alicate e um pouco de fuligem. O último trem já tinha partido. Como a carta saiu daqui?',
 [[1345,'O livro de cargas','A mala postal é lacrada, sem a carta de Mara.'],[1392,'A lanterna','Uma luz vermelha cruza a plataforma na direção das oficinas.'],[1380,'O apito','Parte o último trem de passageiros.'],[1396,'O recibo','O maquinista da locomotiva de serviço assina pela carta.']],
 'Qual transporte levou a carta depois do último apito?',['O trem de passageiros','A locomotiva de serviço','A mala postal'],1,[2,3],[3,2],
 'O chefe jura que o maquinista já tinha assinado quando soou o apito.','Na oficina, Mara encontra o pai ensinando um aprendiz a consertar relógios. Ele pede cinco minutos para lavar as mãos. Ela espera há doze anos.','A estação corrige o horário no mural. Outras sete cartas chegam na manhã seguinte.','Mara dobra a carta e a guarda no bolso do pai. Os dois voltam a pé.'],
 ['A voz no intervalo','Davi','Rádio Aurora','Ouve esse chiado? Minha irmã entrou no ar ontem, durante o intervalo. Ela mora do outro lado do oceano. Ninguém aqui sabe como ela conseguiu a senha do estúdio.',
 [[1288,'A bobina','A gravação recebe o carimbo de uma semana atrás.'],[1310,'O corte','A linha externa fica muda até a meia-noite.'],[1313,'A agulha','O toca-fitas automático começa a reproduzir a bobina da irmã.'],[1304,'A chave','O técnico tranca o estúdio vazio.']],
 'Como a voz foi ao ar sem conexão externa?',['Uma fita programada','Uma chamada ao vivo','Uma visita ao estúdio'],0,[1,2],[1,3],
 'O técnico disse que o telefone ficou mudo antes de ele trancar o estúdio.','No fim da fita, a irmã ensina o sobrinho a pronunciar o nome do avô. Davi tira o fone para que o menino escute também.','O programa ganha um intervalo semanal para recados de família.','Davi manda a fita de volta. No lado B, o menino já diz o nome inteiro.'],
 ['A flor sem sol','Inês','Estufa Municipal','Disseram que a última íris azul morreu de frio. Encontrei pólen fresco no avental da minha mãe. Ela deixou de cuidar deste lugar há vinte anos.',
 [[356,'O avental','O tecido sai do armário coberto de pólen.'],[309,'A caldeira','O termômetro da estufa principal cai abaixo de zero.'],[327,'A caixa','Uma muda azul entra na sala de sementes.'],[342,'O sensor','A sala de sementes permanece a dezoito graus.']],
 'Onde a muda encontrou calor?',['Na estufa principal','No armário','Na sala de sementes'],2,[2,3],[0,2],
 'O vigia garante que encontrou o avental antes de a caixa chegar.','Atrás do aquecedor, uma fileira de copos guarda doze mudas. Cada uma tem a data de aniversário de Inês.','O jardim passa a distribuir uma muda por família no início do inverno.','Inês planta a primeira na janela de casa, no copo que traz a data de hoje.'],
 ['Quatro clarões','Bento','Farol da Barra','O cargueiro seguiu quatro clarões e encalhou no banco de areia. Eu apaguei o farol quando a lente rachou. Quem ainda estava sinalizando?',
 [[1196,'A lente','O disjuntor corta a energia da torre.'],[1209,'O convés','O piloto registra quatro clarões baixos a oeste.'],[1192,'O vidro','A lente principal se parte ao meio.'],[1208,'A boia','A boia oeste inicia um ciclo de quatro flashes.']],
 'Qual sinal coincide com a contagem e a direção do piloto?',['A luz da torre','A boia oeste','O reflexo do vidro'],1,[1,3],[0,2],
 'O relatório afirma que a energia foi cortada antes de a lente se partir.','A boia se soltou e derivou três milhas. Bento a encontra presa à rede do próprio filho. Juntos puxam a corrente até o cais.','O mapa novo marca o banco de areia com o nome do piloto.','O filho leva a boia à oficina e pinta nela a profundidade segura.'],
 ['Um livro em branco','Lia','Livraria da Ponte','O diário da fundadora chegou com todas as páginas em branco. Antes de pedir reembolso, olhe para o rodapé. Por que alguém numeraria folhas vazias?',
 [[970,'A cópia','A copiadora registra tinta azul apenas na capa.'],[934,'A entrega','O livro chega dentro de um envelope gelado.'],[993,'O chá','Letras surgem junto à xícara quente.'],[1002,'A janela','Ao esfriar, a página volta a ficar branca.']],
 'O que faz a escrita aparecer e desaparecer?',['A temperatura','A numeração','A impressora'],0,[2,3],[0,1],
 'O vendedor diz que a cópia foi feita aqui antes da entrega do envelope.','Lia aquece a folha de rosto entre as mãos. A dedicatória traz os nomes de todas as balconistas que compraram a livraria juntas.','Uma placa de latão com os nomes substitui o retrato do antigo gerente.','Lia convida as famílias para ler o diário em volta da chaleira.'],
 ['A segunda máscara','Caio','Teatro Real','Eu estava no palco quando alguém com o meu rosto devolveu as chaves ao porteiro. Ele reparou numa rachadura dourada no queixo. Minha máscara está inteira.',
 [[1268,'A portaria','A pessoa de máscara rachada entrega as chaves.'],[1252,'O camarim','O contrarregra empresta a máscara rachada à substituta.'],[1275,'O aplauso','Caio tira a máscara intacta diante do público.'],[1260,'A cortina','Caio entra em cena sem sair até os aplausos.']],
 'Quem levou a máscara rachada até a portaria?',['Caio','O porteiro','A substituta'],2,[0,1],[0,3],
 'O porteiro insiste que recebeu as chaves antes de a cortina abrir.','A substituta queria devolver as chaves do quarto onde dormia escondida. Caio encontra a mala dela atrás de uma lua de papel.','A companhia abre alojamento para quem vem de fora. Ninguém precisa explicar a mala.','Caio deixa a chave do quarto livre em cima da mala. Na manhã seguinte, a lua sumiu.'],
 ['A estrela imóvel','Eva','Observatório da Serra','Quando todas as estrelas começaram a riscar a chapa, uma ficou perfeitamente imóvel. Minha bolsa de pesquisa depende de explicar esse ponto.',
 [[1361,'O motor','O motor da montagem para e as estrelas começam a se alongar.'],[1376,'O giro','A câmera gira. O ponto permanece no mesmo pixel.'],[1352,'A cúpula','A abertura termina e começa a exposição.'],[1382,'A tampa','Mesmo com a lente coberta, o pixel continua aceso.']],
 'O que permaneceu aceso sem receber luz?',['Uma estrela distante','Um defeito no sensor','A luz da cúpula'],1,[1,3],[3,1],
 'O assistente afirma que a lente já estava coberta quando girou a câmera.','Eva apaga o ponto da imagem e encontra por baixo dele o traço fraco de um cometa. Faz uma segunda exposição, só para ter certeza.','A equipe publica a correção e duas escolas recuperam seus telescópios antigos.','O assistente recebe a primeira cópia da foto. No verso, Eva agradece a dúvida.'],
 ['O barco de papel','Rosa','Curva do Rio','Toda tarde um barquinho vermelho chega ao meu banco. O moinho fechou e a corrente corre para o outro lado. Me ajude a descobrir de onde ele vem.',
 [[978,'A ponte','O barquinho passa sob a ponte em direção ao banco.'],[955,'A comporta','A abertura faz a água do canal correr para o banco por meia hora.'],[988,'O moinho','A roda continua parada.'],[961,'O canal','Uma menina lança um barco de papel vermelho no canal lateral.']],
 'Onde e com qual corrente o barco iniciou a viagem?',['No canal com a comporta aberta','Na roda do moinho','Na margem oposta à ponte'],0,[1,3],[0,3],
 'O barqueiro diz que viu o barco sob a ponte antes de a menina soltá-lo.','Dentro do casco, Rosa reconhece uma dobra que ensinou à filha. A menina do canal também sabe fazer pássaros.','No domingo, os vizinhos enchem o canal de barcos com mensagens para os dois lados da família.','Rosa manda um pássaro pela menina. Na outra margem, a filha abre as asas de papel.']
];
function state(k,m,order=[],answer=0){
 const c=cases[k];
 if(!c||![0,1,2].includes(m)||!Array.isArray(order)||order.some(i=>![0,1,2,3].includes(i))||new Set(order).size!==order.length||![0,1,2].includes(answer))throw RangeError();
 return M.verdict({times:c[4].map(e=>e[0]),claim:c[9],required:c[8],correct:c[7],mode:m,order,answer});
}
return {cases,modes,state};
})();
if(typeof module==='object')module.exports=Archive;
