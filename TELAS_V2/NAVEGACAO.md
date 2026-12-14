# PLAYER · Criador de Jogos — mapa de navegação das telas V2

*Desenho do Claude, 16/11/2026. Protótipo de telas (HTML 1440×900, moldura do Windows). Não é o programa pronto.*

Regra geral: toda tela de trabalho tem a mesma **fita** no alto (Início · Cena 2D · Blocos · Cena 3D · Kits · Testar · Exportar | Escanear/Clonar · Base · Professor · Grafo | Instrução · Configurações). Cada item é um link para a tela correspondente. A tela inicial usa uma fita reduzida (Início · Base de conhecimento · Modo professor · O que aprendi · Modo instrução · Configurações).

Legenda: **→ tela** = abre outra tela; **[ação]** = faz algo na própria tela (não troca de tela).

## tela_01_inicio.html — Tela inicial
| Botão | Destino |
|---|---|
| Novo projeto | → tela_02_novo_projeto.html |
| Importar projeto | → tela_03_importar_escanear_projeto.html (aba Importar) |
| Escanear projeto | → tela_03_importar_escanear_projeto.html (aba Escanear) |
| Escanear um jogo | → tela_04_escanear_jogo.html (modo Só escanear) |
| Clonar um jogo | → tela_04_escanear_jogo.html (modo Escanear e clonar) |
| Recente: Gato Foguete | → tela_06_editor_2d.html |
| Recente: Pinguim do Gelo (clone) | → tela_05_clonar_jogo.html |
| Recente: Kart do Quintal | → tela_08_editor_3d.html |
| Recente: Amor Explosivo v27 (cópia) | → tela_03_importar_escanear_projeto.html (pendências de scripts) |
| Continuar lição | → tela_13_modo_professor.html |
| Caixa “O que o PLAYER aprendeu” | → tela_14_grafo_aprendizado.html |
| Continuar de onde parou (miniatura) | → tela_06_editor_2d.html |
| Atalho Testar a última fase | → tela_10_testar.html |
| Atalho Exportar | → tela_11_exportar.html |
| Atalho Kits por gênero | → tela_09_kits_genero.html |
| Atalho Base de conhecimento | → tela_12_base_conhecimento.html |

## tela_02_novo_projeto.html — Assistente de novo projeto (4 passos)
| Botão | Destino |
|---|---|
| Ladrilhos de tipo de jogo (12) | [ação] escolhe o gênero → define o kit e as ferramentas |
| Do zero / Rabisco ou foto / Modelo do kit / Recortes (CIS) | [ação] escolhe o começo |
| Origem do rabisco (meu / de outra pessoa / copiado) | [ação] obrigatório; “copiado” marca o projeto como não exportável |
| Responder (forma de baixa confiança) | [ação] pergunta só as formas abaixo de 60% |
| Escolher outra foto | [ação] abre o seletor de arquivo do Windows |
| Voltar | → tela_01_inicio.html |
| Gerar fase e abrir no editor | → tela_06_editor_2d.html (só libera com início e chegada presentes e robô alcançando) |

## tela_03_importar_escanear_projeto.html — Importar / Escanear projeto
| Botão | Destino |
|---|---|
| Importar projeto / Escanear projeto (só ler) | [ação] alterna as duas abas |
| Formato (HTML5, GDevelop, Scratch, Tiled, Godot, PLY) | [ação] escolhe o leitor |
| Ver código dos scripts | [ação] mostra cada script em quarentena |
| Aprovar 2 scripts seguros | [ação] libera os scripts que não usam disco nem rede |
| Certo / Errado (tipo provável) | [ação] apontamento → episódio douglas_feedback no grafo |
| Salvar relatório do escaneamento | [ação] grava relatório no projeto |
| Ver mecânicas na base | → tela_12_base_conhecimento.html |
| Voltar ao início | → tela_01_inicio.html |
| Abrir no editor | → tela_06_editor_2d.html |

## tela_04_escanear_jogo.html — Escanear um jogo
| Botão | Destino |
|---|---|
| Escanear e clonar / Só escanear | [ação] alterna o modo |
| Endereço web / Arquivo aberto / Janela que você abriu | [ação] escolhe a fonte (o PLAYER nunca executa .exe) |
| F1–F4 (apontamentos ao vivo) | [ação] marca momentos durante a jogada |
| Pausar / Rever trecho | [ação] controla a gravação |
| Certo / Errado / Quase (cada mecânica) | [ação] apontamento → grafo |
| Salvar só na base | → tela_12_base_conhecimento.html |
| Clonar a partir deste escaneamento | → tela_05_clonar_jogo.html |

## tela_05_clonar_jogo.html — Clonar um jogo
| Botão | Destino |
|---|---|
| Escanear mais | → tela_04_escanear_jogo.html |
| Testar a réplica | → tela_10_testar.html |
| Refazer medição | [ação] toca as mesmas teclas no original gravado e na réplica e recalcula as diferenças |
| Abrir réplica no editor 2D | → tela_06_editor_2d.html |
| Nada / Afunda / Não sei (pergunta pendente) | [ação] apontamento → grafo |
| Campo “Escreva ou fale um apontamento” | [ação] apontamento livre |

## tela_06_editor_2d.html — Editor de cena 2D
| Botão | Destino |
|---|---|
| Ferramentas da barra (Selecionar … Física) | [ação] troca a ferramenta (cada uma tem balão no modo instrução) |
| Fase 1 / 2 / 3 / + | [ação] troca ou cria fase |
| Testar (F5) | → tela_10_testar.html |
| Diminuir vão 0,5 bl / Deixar (fase difícil) | [ação] resposta ao robô de teste |
| Responder 2 dúvidas | [ação] casa formas novas do rabisco reimportado |
| Avançado… | [ação] mostra gravidade, atrito e força em números |
| Evento do objeto (“ver em Blocos”) | → tela_07_blocos.html |

## tela_07_blocos.html — Blocos de lógica
| Botão | Destino |
|---|---|
| Blocos da paleta | [ação] arrastar e encaixar |
| Desfazer | [ação] |
| Ver como texto | [ação] mostra o roteiro em texto (somente leitura) |
| Testar | → tela_10_testar.html |
| Trocar para “começa a tocar” | [ação] corrige o laço detectado |
| Frase da lista de eventos | [ação] destaca o objeto na cena |

## tela_08_editor_3d.html — Editor de cena 3D
| Botão | Destino |
|---|---|
| Ferramentas (Mover … Física) | [ação] |
| Testar | → tela_10_testar.html |
| Visão / Grade | [ação] |

## tela_09_kits_genero.html — Kits por gênero
| Botão | Destino |
|---|---|
| Ladrilho de kit (ativar) | [ação] acrescenta ferramentas, blocos, modelos e lições |
| Procurar ferramenta | [ação] busca nas 12 caixas |
| Usar no editor 2D | → tela_06_editor_2d.html |
| Lições deste kit | → tela_13_modo_professor.html |

## tela_10_testar.html — Testar
| Botão | Destino |
|---|---|
| Pausar / Quadro a quadro / Gravar jogada | [ação] |
| Voltar ao editor (Esc) | → tela_06_editor_2d.html (volta no ponto exato) |
| Ver caminho do robô | [ação] desenha o caminho do robô de teste |
| Exportar esta versão | → tela_11_exportar.html |
| Pedir ao professor para comentar a jogada | → tela_13_modo_professor.html |

## tela_11_exportar.html — Exportar
| Botão | Destino |
|---|---|
| Web / Windows / Android / GDevelop 5 | [ação] escolhe o destino |
| Testar de novo | → tela_10_testar.html |
| Abrir pasta | [ação] só aparece ativo com a marca “terminado” |
| Exportar | [ação] começa a exportação (Android entra na fila pesada) |

## tela_12_base_conhecimento.html — Base de conhecimento de jogos
| Botão | Destino |
|---|---|
| Procurar / listas de gêneros e mecânicas | [ação] abre o verbete |
| Aprender isto no modo professor | → tela_13_modo_professor.html |
| Usar nos blocos | → tela_07_blocos.html |
| Ver no grafo | → tela_14_grafo_aprendizado.html |

## tela_13_modo_professor.html — Modo professor
| Botão | Destino |
|---|---|
| Lições da trilha | [ação] abre a lição |
| Tentar com 0 s | → tela_10_testar.html |
| Trocar para 0,1 s | [ação] muda o bloco da lição na fase do aluno |
| Conferir | [ação] confere o exercício pelo registro de eventos do teste |
| Verbete “Tempo de coiote” | → tela_12_base_conhecimento.html |

## tela_14_grafo_aprendizado.html — Grafo de aprendizado
| Botão | Destino |
|---|---|
| Filtros (projeto, período) | [ação] |
| Nós do grafo | [ação] mostra variáveis e episódios do nó |

## tela_15_configuracoes.html — Configurações
| Botão | Destino |
|---|---|
| Seções (Desempenho, Salvar, Privacidade, Pastas, Ensino, Formato) | [ação] |
| Chaves liga/desliga | [ação] |
| Voltar | → tela_01_inicio.html |
| Restaurar padrão / Aplicar | [ação] |

## tela_16_ajuda_instrucao.html — Ajuda e modo instrução
| Botão | Destino |
|---|---|
| Desligar balões | [ação] (o mesmo que a chave em Configurações) |
| Voltar ao editor | → tela_06_editor_2d.html |
| Ajuda em outras telas: Blocos, Cena 3D, Escanear/Clonar, Exportar, Lições | → telas 07, 08, 04, 11, 13 |

## Caminhos principais
1. **Do zero ou de rabisco:** 01 → 02 → 06 ⇄ 07 → 10 → 11
2. **Importar o que já existe:** 01 → 03 → 06
3. **Escanear um jogo (só aprender):** 01 → 04 → 12 → 13
4. **Clonar um jogo:** 01 → 04 → 05 → 06 → 10
5. **Jogo 3D:** 01 → 02 (Aventura 3D ou Corrida) → 08 → 10 → 11
6. **Aprender:** qualquer tela → 13 (professor) ou 16 (balões) ou 12 (base)

Toda tela leva de volta ao Início pela fita. Não há botão que leve a tela inexistente (conferido por script: 16 telas, todos os links resolvem).
