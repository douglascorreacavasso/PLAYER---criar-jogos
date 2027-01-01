# PLAYER R14 · Núcleos de mecânicas de referência, implementação original

Dois candidatos novos de núcleo mecânico, independentes dos protótipos R10 e variantes A/B R12. Não substituem esses itens até verificação. Nomes, mapas, modelos, arte, receitas abstratas e código próprios; sem música, personagens, marca visual ou ativos comerciais. Não se declara paridade comercial, fidelidade integral ou lançamento final.

## GAP-006 — Oceano de Âmbar

- **Exploração volumétrica:** jogador cinemático em SGGame/SGCore; deslocamento contínuo em X/Y/Z por sweep de volume SGSolid, em passos de 1 unidade e 0,25 s de relógio nativo. Limites e colisões reais; subida/descentida na mesma cena, não troca de estrato. Câmera em primeira/terceira/orbital; luz anexada ao ator acompanha altitude e posição.
- **Oxigênio:** consumo por ação submersa (mais profundo consome mais); surfacing recupera reserva; esgotamento perde. Ventilação fictícia como risco de reserva. Não é fisiologia, pressão ou hidrodinâmica física.
- **Recursos/fabricação:** coleta dois tipos e consome ambos para fabricar kit de habitat; exige superfície. Instalação cria corpo sólido nativo se não colidir. Reabastecimento no habitat habilita leitura profunda; retorno à superfície conclui.
- **Escopo faltante:** oceano vasto contínuo/biomas/ecossistema/fauna, velocidade analógica e natação física, pressão, veículos diferentes, modularidade livre de habitats, fome/sede, progressão extensa, exploração narrativa e multiplayer. Teste comprova núcleo reduzido, não o jogo de referência completo.

## WEB-018 — Terras de Argila

- **Mundo de blocos editável gerado:** distribuição por semente, área 9×9 de piso e elevações geradas, composição de blocos madeira/pedra/solo/frutas; entidades geométricas reais no SGCore. Mineração remove o bloco e em sobrevivência agrega estoque; recolocação cria corpo sólido, impede duplicação e sobreposição com ator. Ferramenta exigida para pedra.
- **Receitas e inventário:** ferramenta de madeira, painéis próprios por madeira e alimento por fruta; estoque finito, alcance, consumo e rejeição sem material. Não copia receitas, itens ou personagens do original.
- **Sobrevivência:** fome/energia, saúde e transição dia/noite; risco fora do abrigo após noite, derrota se saúde zerar. Abrigo exige 7 blocos concretos (seis paredes, um teto) e ator dentro; mineração/recolocação livre no grid, não só pontos de construção predefinidos. Salto com sweep e assentamento limitado.
- **Criativo:** edição sem estoques, voo tridimensional e mesma geometria gerada por semente, sem fome/noite/dano. Objetivo opcional de apresentação após três blocos; continuar por undo ou reiniciar. Limite deliberado ao grid 9×9 e seis alturas editáveis; não é mundo infinito.
- **Escopo faltante:** chunks expansivos, cavernas e escavação profunda, ecossistema/multiplayer, tempo contínuo, física de salto realista, centenas de blocos/receitas, criaturas, biomas e progressão completa. O objetivo e a física são de jogo, não validação de construção real.

## Evidências exigidas

Node: determinismo por semente, XYZ e colisão/retirada, oxigênio de superfície/profundidade, perda de oxigênio, inventário e receitas, sólidos nativos, fome/noite, sobrevivência, modo criativo separado, replay íntegro e rejeições. Chromium WebGL real: leitura de pixels A/B material/luz com geometria e câmera invariantes; fluxo UI de dois loops completos vitória/derrota, teclado/mouse, replay/undo e modo criativo separado, capturas. Materiais procedurais nativos e câmera 3D; não render N10, nem prova desempenho de GPU físico. Em R14 nenhuma instalação ou modificação de índice/base. Rota `atlas_nucleos_3d_r14.html#ocean` e `#voxel`.

## Fontes primárias para comparação de mecânicas (não expressão)

- Unknown Worlds: https://unknownworlds.com/en/games ; https://unknownworlds.com/en/news/hanging-stingers ; https://unknownworlds.com/en/news/subnautica-seabases-released .
- Minecraft: https://www.minecraft.net/en-us/article/what-minecraft ; https://www.minecraft.net/en-us/article/how-minecraft ; https://help.minecraft.net/hc/en-us/articles/360058743992-Minecraft-Differences-Between-Creative-Survival .

R14 avança os núcleos-alvo, mantém lacunas explícitas e não conta novos títulos confirmados.
