# PLAYER — Plano diretor de engenharia e desenvolvimento
Data: 15/12/2026. Base auditada: 8f6299fd8541397ce770c270b98ad7f8c943f1a9.
Status deste documento: plano proposto com evidências de código; itens não marcados como concluídos não são entregas.
 
## 1. Objetivo de produto e decisão de arquitetura
PLAYER é uma fábrica local de jogos editáveis, para criar a partir de ideia, desenho, imagem, recursos próprios/autorizados ou observação. Não é ferramenta para quebrar jogos nem mera coleção de geradores. O resultado deve ser um projeto reaberto, alterado, testado e exportado, com recursos independentes (corpo, materiais, animação, física, lógica, cenário, som, interface). O modo básico deve ocultar complexidade; o profissional deve expor parâmetros, dependências e evidências. Pixel, 2D, 3D e voxel são fluxos distintos sobre um contrato de projeto comum. N1–N10 são perfis de capacidade e custo, não certificados visuais nem licença para quebrar a física. A fonte de verdade é o projeto PLAYER, não uma imagem, arquivo de demonstração ou arquivo de saída.
 
Arquitetura proposta: interface local existente → comandos transacionais → modelo de projeto versionado → biblioteca de recursos → compilador/adaptadores → runtime de prévia e runtime profissional → validação e evidências. Motores especializados devem ter entradas/saídas, unidades, invariantes, versão, testes e modo de falha documentados. Compartilhar contratos e validações; não confundir número de motores com capacidade do produto. A geometria e o estado físico não podem ser contornados por um editor, NPC, animação ou importador. Não reimplementar por princípio um motor profissional completo. Avaliar Godot como backend 3D/2D profissional, Blender como ferramenta externa de modelagem/baking e glTF 2.0/GLB como intercâmbio, preservando o runtime leve do PLAYER para ensino e prévia. Prova de integração e licença antes de declarar suporte. Outras engines só entram por contrato e teste comparativo.
 
## 2. Diagnóstico técnico (inspeção da versão base)
| Achado | Evidência | Severidade / consequência |
|---|---|---|
| Caminho 3D incompleto | app.js mesaInicial retorna m3d; testar chama Mundo3D.jogar; index.html não registra script/módulo correspondente; generos.js já gera mundo3d.objetos | P0: projeto 3D nasce sem fluxo de jogo funcional |
| Exportação incompatível | App.salvarArquivo envia caminho/texto/base64 a /api/salvar; servidor.py trata a rota como salvamento de projeto | P0: arquivos de saída não são entregues conforme contrato e podem virar projeto sem nome |
| Identidade por nome | servidor salva/abre arquivo nome_seguro(nome).json; app gera id separado | P0: nomes iguais/renomeação podem sobrescrever, duplicar ou confundir arquivos |
| Concorrência e durabilidade | servidor ThreadingHTTPServer e temporário fixo .tmp; estado read-modify-write sem trava; app autosave usa projeto global e marca limpo após await | P0: risco de perda ou estado antigo; exige teste de corrida, não afirmo perda ocorrida |
| Falta integração de testes | 29 arquivos *.test.js na base; sem .github/workflows na árvore | P0: testes dispersos não garantem fluxo completo ou regressão a cada commit |
| Física 3D parcial | solid_guard, swept_surface, volume_guard, solid_contact, capsule_collision; AABB estática e diagnósticos de rig | P1: colisão de malha, rotação, espessura e contato físico geral ainda parciais |
| Rig desconectado do mundo | rig_npc_mesa e arena em grade; eventos/timeline e NPCs separados | P1: corpo, comportamento e equipamento não compõem jogo 3D completo |
| Aparência e malha | graficos_core, texturas_core, malhas_core, materiais_faces, Blender adapter | P1: render e mapas procedurais presentes; N9/N10 não demonstrados com scans/render profissional |
| Mimetismo | captura autorizada, grade e reconhecimento por exemplos, observação e física aparente | P1: hipóteses úteis; não há equivalência automática, integração direta dos auxiliares não confirmada |
| Persistência de recursos | grandes arrays/data URLs em JSON e baú compartilhado | P1: memória/duplicação, necessidade de referência, versionamento e migração |
| Instalação e ciclo de vida | desktop.py tenta WebView, modo app e navegador; thread servidor não daemon | P1: falta comprovação de encerramento, instalador e portabilidade |
| Evidência histórica | relatórios de testes e documentação por módulo | P1: não há evidência de execução completa em desktop/GPU ou dos milhões de ciclos solicitados originalmente |
 
Referências: documentos/DESENHO.md, PEDIDOS_DO_DOUG_02DEZ.md, LIGACAO_MOTOR3D.md, ARQUITETURA_MALHAS.md, OFICINA_TEXTURAS.md, REGRA_SOLIDEZ.md; árvore e código base. O DESENHO propõe baterias muito extensas de ataque; não tratá-las como realizadas. Documentos antigos de estado não representam automaticamente o estado atual.
 
## 3. Regras que nenhuma ferramenta pode ignorar
R01 identidade imutável de projeto/recurso; nomes de exibição editáveis. R02 comandos atômicos e rollback; nada inválido salvo como aprovado. R03 versões e migração não destrutivas, backups recuperáveis. R04 unidades explícitas: metros no mundo, Y vertical, coordenadas e transformações documentadas; pixel em 2D e conversão declarada. R05 superfície aberta não é sólido; espessura, orientação, topologia, cavidade e tipo de colisor explícitos. R06 nenhum atravessamento não autorizado de sólidos, incluindo caminho, contatos, animação e importação. R07 contato legítimo permitido; sensores/gatilhos e camadas de colisão declarados, não exceções ocultas. R08 volume por componente e massa/densidade/espessura quando aplicável; não impor conservação a modelagem intencional. R09 tempo de simulação fixo e determinismo quando suportado; limitar passo e rejeitar estados não finitos. R10 recursos externos e mimetismo somente com direitos/autorização; provenance e licença por item. R11 hipóteses de imagem, física e reconstrução não viram verdade sem validação. R12 eventos não podem disparar duas vezes indevidamente; objetivos e regras separados de poses. R13 módulos externos isolados, sem execução arbitrária de arquivos importados, rede local explícita. R14 orçamento de memória, CPU/GPU e tempo; cancelar sem corromper projeto. R15 não aumentar nível gráfico às custas de regressão física. R16 testes/relatórios com versão, seed, casos, resultado, limites e reprodução; sem fabricar screenshots, treinamento ou ciclos. R17 modo aula isolado. R18 acessibilidade, teclado, feedback claro e preservação de projetos aprovados.
 
## 4. Backlog detalhado e dependências
Prioridade P0 = bloqueador; P1 = fluxo central; P2 = expansão; P3 = pesquisa. Ordem por dependências, não pela contagem de funções. Cada pacote abaixo exige revisão de contrato, teste unitário, integração, cenário de regressão e documentação. Os 96 itens numerados são propostas, não conclusão.
 
### A. Fundação e qualidade (P0; antes de qualquer release)
A01 inventário automático de mesas, scripts, motores e referências ausentes; A02 runner de todos os testes existentes em processos isolados; A03 CI em cada mudança e relatório JSON; A04 fixtures pequenas reproduzíveis e seeds fixas; A05 teste E2E criar→editar→salvar→reabrir→jogar→exportar; A06 smoke browser com captura real e erros JS; A07 baseline de desempenho e limites; A08 matriz de compatibilidade projeto/versão/motor.
Aceite: nenhum script faltante, relatório de falhas legível, regressões reprodutíveis; não promover release com P0.
 
### B. Projeto, persistência e segurança (P0; depende A)
B01 contrato de schema v2 e migração v1; B02 ID imutável e índice nome/ID; B03 gravar por arquivo temporário exclusivo e replace atômico; B04 travas/controle de revisão, rejeitar escrita stale; B05 autosave associado a snapshot e projeto; B06 checkpoints, recovery e backup; B07 corrigir rota de exportação e travessia de caminhos, tipos/tamanho; B08 transação de recursos e baú; B09 importador com validação, limites e quarantine; B10 isolamento aula/export/telemetria.
Aceite: dois projetos com mesmo nome coexistem, renomear não duplica, falha durante gravação recupera anterior, concorrência sem perda silenciosa, arquivo exportado byte a byte.
 
### C. Mundo 3D mínimo e integração (P0; pode iniciar sobre v1, sem migração destrutiva)
C01 contrato existente mundo3d.objetos e validação; C02 mesa m3d, seleção/edição e undo; C03 runtime Mundo3D.jogar com lifecycle compatível; C04 câmera e renderização de prévia; C05 controlador de movimento/gravidade/pulo e colisão AABB; C06 moedas/chegada/vitória/derrota, pausa e reinício; C07 importação de exemplos existentes e saneamento de chãos/blocos sobrepostos, sem reescrever originais; C08 editor→F5→resultado→retorno, teste com fase simples e usuário.
Aceite: exemplo 3D abre e joga, sólidos não atravessam paredes, teste encerra listeners, mudanças persistem, sem conversão silenciosa para 2D. Prévia não equivale à engine profissional.
 
### D. Núcleo 2D e gêneros (P1; A/B)
D01 catálogo de contratos por gênero; D02 tilemap, camadas e colisores sólidos/sensores; D03 varredura para entidades, projéteis e obstáculos móveis; D04 HUD, som e eventos unificados; D05 blocos visuais compilados com validação; D06 campanhas e transições de fases; D07 editor de sprites e animações com playback; D08 6 jogos de referência com vitória observada, export e reimport.
Aceite: plataforma, labirinto, aventura, corredor, nave e demais gêneros cobertos conforme contrato; colisão e objetivos reproduzíveis.
 
### E. Geometria e física (P1; A/C)
E01 representação de sólido/casca/cavidade/sensor; E02 BVH reutilizável e atualização incremental; E03 CCD para faces incidentes e rotação, limites numéricos; E04 contato legítimo entre malhas e separação; E05 cápsulas/convexos/caixas orientadas; E06 massa, inércia, gravidade, restituição e atrito; E07 restrições, juntas e solver profissional; E08 espessura e resistência/material; E09 booleanas e reparo explícito; E10 tecido e autocolisão; E11 stress determinístico com barreiras finas, concavidade, encaixes, escala, deformações.
Aceite: zero interpenetração acima da tolerância declarada nos casos certificados; testes de contato/repouso e comparação de solver, rejeições conservadoras registradas, sem alegação universal.
 
### F. Personagens e rig (P1; B/E)
F01 formato canônico de esqueleto e bind pose; F02 importar GLB/OBJ e preservar materiais; F03 rig alinhável com seleção 3D, gizmos e simetria; F04 mãos/dedos, pés, face e tipos não humanoides; F05 pesos por região e seleção oclusa corretamente; F06 IK com pole vector, limites e alvo; F07 DQ/linear e preservação de volume local; F08 retargeting e biblioteca de clipes; F09 blend tree, root motion, estados e transições; F10 eventos de animação ligados a acessórios e ações; F11 testes de poses, contato, deformação e import/export em personagem humanoide e criatura.
Aceite: corpo real importado, ajuste esqueleto, três clipes modificáveis, sem cruzamento detectado e export reaberto com skin/animação; não afirmar animação pré-treinada sem fonte.
 
### G. NPC e comportamento (P1; C/E/F)
G01 schema declarativo de objetivos, pré-requisitos e prioridade; G02 editor de árvore/estado; G03 navegação NavMesh/waypoints com raio; G04 planejamento de caminho e replanejamento; G05 interação e coleta com confirmação; G06 locomotion→pose→evento; G07 estados de jogo e ações fictícias ligadas a equipamento; G08 feedback, timeouts e cancelamento; G09 cooperação/evitação de multidão; G10 testes de vários NPCs, obstáculos e objetivos sem travar.
Aceite: NPC alcança item, coleta uma vez, interrompe objetivo impossível com motivo e transita entre estados. Mecânicas de combate são abstrações de jogo, não instruções para uso real.
 
### H. Recursos visuais e N1–N10 (P1/P2; B/E)
H01 contrato de malha/material/UV/LOD; H02 importação e canais de textura com color space; H03 normal/height e baking; H04 PBR e iluminação em backend real; H05 pintura por face/objeto/instância com histórico; H06 editor procedural por nós e parâmetros; H07 atlas, compressão, mip/streaming; H08 scans fotogramétricos autorizados e confiança; H09 níveis N1–N10 com cenas iguais, perfis reais de recursos e custo; H10 relatório de erro visual, silhueta, memória, FPS e arquivo.
Aceite: a mesma cena percorre níveis sem mudar regras físicas, mapas validados, comparação real, recursos indisponíveis identificados.
 
### I. Mimetismo e integração de auxiliares (P1/P2; A/B/C/F/H)
I01 autorização/captura de janela e import local; I02 contrato GRAVA-TELA; I03 OTA/OCROTA com dados adequados, sem profundidade métrica inventada; I04 OCR/HUD, segmentação e rastreamento com confiança; I05 biblioteca de observações e referências; I06 reconstrução de componentes editáveis, não cópia binária; I07 hipóteses de física/ações e confirmação; I08 comparação de câmera/cena e métricas; I09 exportar dataset autorizado, proveniência e versão; I10 aprendizado verificável por divisão treino/validação e baseline, sem relatar treinamento não executado.
Aceite: vídeo próprio→observação→fase editável→execução→comparação; discrepâncias e hipóteses registradas.
 
### J. Exportação, distribuição e publicação (P0/P1; B/C/D/F/H)
J01 formatos projeto e bundle com manifest/hash/licença; J02 glTF/GLB e validador; J03 adaptador Blender comprovado; J04 prova Godot 3D com export de cena e controlador; J05 export web 2D independente de editor; J06 empacotamento desktop Windows, ícone e encerramento; J07 Mac/Linux, instaladores e dependências verificadas; J08 índice GitHub com downloads reais; J09 documentação/manual e prints reais; J10 checklist de release e rollback.
Aceite: executável ou bundle realmente aberto em ambiente compatível, saída reimportada, recursos faltantes e licenças detectados.
 
Total: 96 itens (8+10+8+8+11+11+10+10+10+10 = 96). Cada item pode se desdobrar em vários commits. Não é estimativa de prazo.
 
## 5. Caminho crítico e entregas por capacidade
Marco 0: congelar baseline e automatizar validação (A); corrigir P0 de dados/exportação (B); completar o primeiro fluxo 3D (C). Marco 1: fechar criação→jogo→exportação de referência 2D (D/J) e primeira cena 3D. Marco 2: backend profissional de sólidos/contatos e GLB (E/J); migração compatível. Marco 3: corpo importado, rig e animação em mundo real, NPC de coleta (F/G). Marco 4: biblioteca compartilhada e materiais/níveis de qualidade reais (B/H). Marco 5: mimetismo autorizado do início ao fim (I). Marco 6: testes de distribuição, UX e performance, documentação, release (J). Manter módulos experimentais atrás de rótulos; não bloquear todas as bancadas por uma melhoria futura. Primeiro recorte desta rodada: C01–C06 no runtime local, sem pretender entregar os outros marcos; A/B continuam prioritários.
 
## 6. Bancada de testes e critérios mensuráveis
- Testes unitários por função e casos adversariais: índices, NaN, valores extremos, degenera, interpenetração, contenção, travessia, invalidação de referência, volume por componente. Testes de propriedade com seed e contador real.
- Integração: contratos de editor/baú/export, abrir/salvar com ID, alternar projeto, rig→runtime→eventos, import/export e migração. Teste de concorrência e interrupção de gravação.
- Headless: simulação com passo fixo, 10 seeds por exemplo inicialmente; registrar vitória, derrota, limite, eventos, pico de memória. Nenhuma vitória não prova impossibilidade.
- Visual: mesmas câmeras, iluminação e cena; screenshots reais, diferença de silhueta, inspeção humana de falhas. Teste de navegador e desktop Windows, não confundir com sintaxe.
- Desempenho: medir baseline com hardware descrito. Metas propostas (não medidas) prévia 60 FPS em cena simples a 1080p, p95 frame <= 16,7 ms em referência definida; memória GPU respeita orçamento ajustável, objetivo de hardware 12 GB VRAM/32 GB RAM; medir no equipamento real antes de prometer. Operações pesadas em worker/cancelamento.
- Estresse em escala crescente: smoke rápido por commit, 1.000 casos por motor de risco, 10.000 em lote noturno, 100.000/2.000.000 somente após custo e cobertura comprovados. Registrar número de casos únicos, assertivas, seeds, tempo e falhas, não multiplicar contagens por agentes fictícios. Dez/50 especializações de revisão podem ser checklists/revisores reais; não alegar agentes autônomos não executados.
- Gate: P0 sem falhas abertas para release; qualquer teste falho deve impedir aprovação, não apagar caso de regressão. Exceções esperadas verificadas explicitamente. Segurança e solidez falham fechadas. Tratar false positives como problema de usabilidade sem afrouxar regra sem prova.
 
## 7. Referências técnicas para avaliação futura
Godot: https://docs.godotengine.org/en/stable/about/list_of_features.html e https://docs.godotengine.org/en/stable/tutorials/assets_pipeline/importing_3d_scenes/available_formats.html
Blender: https://docs.blender.org/manual/en/dev/addons/import_export/scene_gltf2.html
glTF 2.0: https://registry.khronos.org/glTF/ ; validador: https://github.com/KhronosGroup/glTF-Validator
Estas referências apoiam a escolha de formatos e integração; não significam que as ferramentas foram instaladas ou executadas.

## 8. Primeira aplicação — mundo 3D mínimo
C01–C06: núcleo e bancada registrados, formato legado preservado, validação de sólidos/início/chegada, movimentação 60 Hz, gravidade/pulo, sensores de moedas/chegada/inimigo, vidas/tempo, câmera isométrica, edição em rascunho e aplicação explícita, pausa e lifecycle. Novos exemplos gerados sem sobreposição. Teste `node PROGRAMA_V1/tests/world3d.test.js`: 100 seeds e casos de vitória, parede, pausa, pulo, tempo, queda e rejeição de mundo inválido. C07 parcial: exemplos novos válidos; mundo legado inválido exige correção explícita. C08 parcial: contrato ligado ao App, execução visual desktop ainda não verificada. Não integra rig, malhas arbitrárias, NPC, render avançado, exportação 3D ou física de contatos gerais. B01–B10 e A01–A08 permanecem pendentes.

### Evidência de validação da primeira aplicação
- 173 verificações do mundo 3D, incluindo 100 seeds estruturais e 20 mundos distintos efetivamente vencidos por entradas normais de movimento/pulo, todas as sete moedas e sem perder a vida. Não são testes de desempenho nem validação de todos os gêneros.
- 320 verificações do motor de contato sólido reexecutadas.
- Chromium headless via Playwright nesta sessão: quatro arquivos reproduzidos localmente com hashes Git conferidos (commit 8130609); adaptador mínimo de App para isolar a bancada. Edição com spawn dentro do sólido rejeitada; projeto intacto; desfazer; aplicar mundo válido; teclado W, coleta, vitória em 0,6833 s de simulação, 10 pontos, três vidas; callback único; encerramento interrompe o relógio; nenhum erro JS. Capturas reais da bancada e vitória entregues na conversa. O novo teste browser_world3d.py reproduz o cenário, sem afirmar teste do desktop completo. A primeira tentativa file:// foi bloqueada pela política do navegador; foi usado conteúdo de teste local injetado. Também foi corrigido um conflito de nome do adaptador de teste (elemento #game versus objeto game).
- A02 parcial: run_tests.js reúne as baterias JS em processos Node separados e retorna código de falha e relatório. A execução global nativa e CI ainda não confirmadas. Conversão de projeto 2D para 3D requer confirmação explícita.

### Revalidação após confirmação de conversão
Commit eae0bcc: arquivo mundo3d_mesa.js reproduzido com hash Git 614c08461fac5a10ea5e9044529ec171db649648; três outros arquivos idênticos à validação anterior. Chromium repetiu a vitória com 10 pontos, uma moeda e três vidas, sem erros JS; recusa de conversão 2D→3D preservou o projeto. Regressoes adicionais executadas nesta sessão: 12 solidez 2D, 19 jogabilidade, 26 componentes, 582 mimetismo. Total das seis baterias JS desta rodada: 1.132 verificações, sem contar novamente a bateria intermediária de 112. O ambiente local não conseguiu clonar o repositório por DNS; as baterias JS foram executadas no runtime JS com as fontes lidas pelo conector e o teste visual isolado em Chromium com arquivos conferidos por hash. Não se afirma execução do conjunto global, servidor de persistência ou instalador. Próximo P0: B02–B07 (ID, durabilidade, concorrência e contrato de exportação), antes de expandir novas bancadas.
