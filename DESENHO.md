# 17 – PLAYER

*Pasta criada pelo Claude em 13/11/2026. Texto do Douglas copiado do documento "LISTA DESENVOLVER DOMINGO" (v5) sem mudar palavras; o resto é organização e sugestão.*

**Estado:** projeto novo

## Regras
- Vale o processo geral: ver `00 - LEIA-ME.md` na pasta de cima.
- Bancada própria: 10 atacantes por 50 mil ciclos, 2 milhões de testes nas ferramentas, 50 atacantes por 100 mil ciclos.
- Apagar os arquivos gerados só para teste.
- Saída em nível profissional, com documentação completa.

## Fluxo da ideia (sugestão)
![fluxo da ideia](fluxo_ideia.png)

## Descrição do Douglas

*[+] Descrição do Douglas*
Programa para desenvolvimento de jogos. Ele é estilo Chris, só que para jogos. Basicamente, a pessoa pode fazer um jogo do zero, ela pode desenhar as fases do jogo dela, ela pode importar um jogo dela que esteja em vários tipos de formatos diferentes. Dependendo do jogo, do formato do jogo, ele vai ter que mudar para um padrão de tela diferente, que vai ter que ser desenhado ainda, de acordo com o jogo. Primeiro vai ter que feito uma longa pesquisa sobre tipos de jogos diferentes, online, para computador, para consoles. Levantar a estrutura, como precisaria ser o ambiente para desenvolvimento desse jogo, quais os programas do GitHub atuais para desenvolvimento de jogos, e a gente teria que fazer um desenho de uma arquitetura que a gente deveria planejar ainda para um só programa que vinculasse tudo isso só, com arquivos de saída a nível profissional, com detalhamento e documentação completos para cada um deles. Uma tela inicial básica para desenvolvimento e, é claro, o foco dela é seguir do basicão. Ou eu vou pegar e vou importar um jogo simples e mexer nele, ou, por exemplo, eu vou desenhar, converter uma imagem, que é o mais comum. A pessoa tem uma ideia, ela faz um desenho rabisco que ela quer usar, ou misturar isso com recortes de imagens que ela gosta na internet e quer fazer um jogo. Lembrando que jogos também tem a questão de sons, tá?
Após finalizar o desenho final do programa, você vai rodar uma série de 50 mil ciclos com 10 atacantes que vão atacar a sua ideia do seu design. Cada um especializado em uma região diferente de área em questão de jogos e programas para isso, desenvolvimento disso. Então você vai fazer os ajustes necessários e vai começar o desenvolvimento. Quando terminar o desenvolvimento, você vai rodar uma bateria de 2 milhões de testes nas ferramentas de geração. Então você vai apagar os arquivos que você gerou, né, que foram só para teste. Depois você vai pegar e rodar mais uma bateria de 100 mil ciclos de debate em que vai ter 50 atacantes atacando de vários pontos diferentes, de seja estrutura, seja código, seja qualidade do arquivo de saída, da ideia final que você desenvolveu. E aí você vai fazer os ajustes de acordo com os apontamentos que você não conseguiu rebater dele, né, e melhorias também que foram apontadas e erros, tá? Principalmente erros. Vai ver se você mesmo detecta por último algum erro que você poderia ter deixado passar diferente antes de me entregar ele para eu fazer a lista de testes básicos nele.

## Pesquisas (internet e GitHub)

- [GDevelop](https://github.com/4ian/GDevelop) – motor de jogos 2D/3D/multijogador sem código, MIT; exporta para web, celular e PC. Melhor base para o "basicão".
- [Godot](https://github.com/godotengine/godot) – motor aberto (MIT) para jogos 2D e 3D profissionais.
- [FlowKit para Godot](https://gamefromscratch.com/flowkit-visual-programming-language-for-godot/) – programação visual por eventos dentro do Godot (novo, ainda incompleto).
- [htdt/godogen](https://github.com/htdt/godogen) – gera jogos de forma autônoma para Godot, Bevy, Babylon.js e three.js a partir de pedidos.
- Observação – não achei nada aberto que transforme rabisco em fase jogável; esse passo (detectar formas e virar blocos/objetos) teria de ser criado.

## Próximos passos (processo geral)
1. Pesquisa completa (net + GitHub) e mimetismo das ferramentas.
2. Desenho da arquitetura detalhada nesta pasta.
3. Bancadas de ataque (50 mil/15 agentes; 1 milhão de cenários; 100 mil/30 agentes) ou as do projeto.
4. Revisão final e entrega para teste do Douglas.