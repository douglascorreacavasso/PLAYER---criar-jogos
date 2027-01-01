# R12 · matriz de fidelidade mecânica e variantes originais

**Estado inicial:** R10 é prova nativa de mecânicas introdutórias, não recriação integral dos jogos comerciais. R12 acrescenta duas experiências próprias por referência com mecânicas ampliadas. Nenhum título comercial usado como nome de jogo, nenhum asset, música, código, personagem, mapa ou texto comercial reproduzido. A comparação usa descrição factual de mecânicas nas fontes oficiais.

| Referência Atlas | Mecanismo de gênero | R10 | R12 | Limite explícito |
|---|---|---|---|---|
| GAP-006 (Subnautica) | Exploração subaquática e profundidade | Fundo marinho horizontal | Fendas de Nácar: três níveis de profundidade com troca de cena nativa pelo mergulho/subida no acesso | Não é oceano contínuo nem movimento vertical volumétrico |
| GAP-006 | Oxigênio, retorno e refúgio | Reserva e regresso ao cais | Recarga na superfície; Habitat das Correntes recarga após construir habitat, exigida para leitura final | Modelo abstrato por ação, sem fisiologia ou pressão reais |
| GAP-006 | Recolher, fabricar equipamentos e construir bases | Escanear módulos | Dois minerais -> fabricação -> instalação de módulo cilíndrico sólido -> recarga e leitura ambiental | Sem livre modularização de corredor, fauna, fome/sede, narrativa ou biomas infinitos |
| WEB-018 (Minecraft) | Coleta/mineração e mundo editável em blocos | Recolher três objetos e erguer três blocos em bases | Refúgio de Âmbar: mineração remove bloco sólido; pedra exige ferramenta fabricada; madeira/pedra viram paredes. Arquitetura dos Terraços: colocação/removal livre por coordenadas de grid | Grid limitado 5×3×2; não geração de chunks, mundo aberto, mineração subterrânea, multiplayer ou ecossistema |
| WEB-018 | Ferramentas, receitas e sobrevivência | Estoque simples | Receita própria consume madeira para ferramenta e madeira+pedra para cada parede; prazo de tempestade e objetivo de abrigo | Sem receita, itens, monstros, aparência ou regras específicas de propriedade alheia; survival simplificado |
| WEB-018 | Construção criativa | Três bases fixas | Grid livre com máximo oito blocos, recusa sobreposição, exige base para bloco em altura e impede retirar sustentação; objetivo próprio de três módulos superiores conectados | Não modo criativo ilimitado; estabilidade discreta, não engenharia real |

## Quatro variantes jogáveis originais

- Fendas de Nácar: navegação entre estratos, escaneamento e recarga; retorno e entrega. Replay conserva profundidade, dados e reserva.
- Habitat das Correntes: recolher, combinar, instalar e abastecer módulo antes de leitura; exige recursos e posição adjacente.
- Refúgio de Âmbar: minerar, fabricar ferramenta e paredes e construir refúgio antes do prazo. A mineração realmente retira geometria sólida e construção acrescenta sólidos no runtime.
- Arquitetura dos Terraços: construção e remoção pela seleção X,Z,nível; suporte, orçamento de blocos e objetivo estrutural distinto. Geometry nativa, sem imagens estáticas.

Utilizam SGCore, SGWorkspace, SGGame e SGRenderer nativos; materiais procedurais próprios existentes, câmera configurável, WebGL real. Sem áudio. Testes Node negativos/positivos e Chromium com comparação A/B a geometria/câmera fixa, vitórias/derrotas, persistência/undo e screenshots. Não certificar N10, equivalência comercial, simulação física real ou aprovação humana.

## Fontes primárias (mecânicas, não conteúdo)
- Minecraft: https://www.minecraft.net/en-us/article/what-minecraft ; https://www.minecraft.net/en-us/article/how-minecraft ; https://help.minecraft.net/hc/en-us/articles/360058743992-Minecraft-Differences-Between-Creative-Survival
- Unknown Worlds: https://unknownworlds.com/en/games ; https://unknownworlds.com/en/news/subnautica-seabases-released ; https://unknownworlds.com/en/news/hanging-stingers . As notícias históricas dão contexto de desenvolvimento, não servem para alegar paridade atual.

Rota independente: atlas_variantes_r12.html#fendas | #habitat | #refugio | #terracos. Nenhum novo título de referência contado; são variantes de GAP-006 e WEB-018. Integração futura deve acrescentar versões aos dois títulos preservando as rotas anteriores. Primeira fidelidade total segue não comprovada pelas lacunas acima.
