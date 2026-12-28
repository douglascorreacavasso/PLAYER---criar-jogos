# PLAYER + CAIN R19: criatividade estrutural (5.45.7 candidato, não instalado)

Base fonte PLAYER 5.45.6; nenhuma alteração no checkout sujo, PR #1 ou versão instalada. O motor CAIN R19 creative_briefs.js foi copiado byte a byte da release e conferido contra a instalação real. O adapter usa solve real do CAIN, sem ML, rede, grafo, música protegida ou modelos externos.

## Fluxo real
1. Na mesa Perfis de jogos, combine perfis, escolha aventura/labirinto e informe nome, história e semente.
2. Selecione objetivo chegada/coleta e clique Gerar alternativas com CAIN. Eixos do perfil controlam dimensões e obstáculos. CAIN gera e classifica mapas, não texto.
3. Cada opção é materializada no projeto PLAYER real via PlayerGameProfiles.createProject, com regras, cenário, moedas, chave/porta conforme a composição. Valida geometria e executa Motor.criar em headless com política de percurso.
4. Somente opções com vitória observada aparecem na interface. As demais ficam registradas na receita; uma rodada sem vitória abstém-se. O caminho original de criação continua intacto.
5. Feedback positivo ordena uma opção; negativo bloqueia a opção no mesmo pedido (escopo exato, não apenas hash curto). Banco separado cain_feedback_v1.json, com POST local protegido e registro persistente; sem alteração no grafo/pesos. Alterações de perfil, objetivo, nome ou semente exigem nova geração.
6. Exportar receita JSON ou criar e abrir a opção testada no editor real, testar F5 e salvar/reabrir. O HTML jogável regular utiliza o mapa e regras reais.

## Comparação honesta
Orçamento idêntico de 24 chamadas no mesmo pool CAIN; top 4 por utilidade vs portfólio diverso. Dois pedidos inéditos de teste:
- Jardim das lanternas: utilidade média 0.867398 → 0.864166; diversidade 0.010417 → 0.036905; 4/4 vitórias no baseline e 4/4 no portfólio.
- Arquivo de sementes: 0.888221 → 0.865144; diversidade 0.030128 → 0.044017; 2/4 vitórias em ambos. Registros reais de chave, quatro moedas, porta e vitória. Duas alternativas sem vitória foram bloqueadas em cada seleção.
A diversidade melhorou nesta amostra, com custo de utilidade média; não provar superioridade, gosto humano ou criação original mundial. Prova limitada a dois pedidos.

## Limites explícitos
Fase top-down 2D única. Inimigos móveis não homologados, não são inseridos; número de fases original é substituído por uma fase validada e documentado. Cenários e combinações novas de regras existentes, não um novo motor universal de mecânicas. Falta suporte CAIN nas demais 10 bases. Nenhuma mudança na rede neural/grafo existente. Feedback altera seleção, não treina pesos.
QA de fonte/browser Edge isolado; congelamento seletivo 5.45.7 e instaladores QA/produção compilados. A instalação de produção permanece separada e não comprovada nesta publicação. HTML exportado gerado pelo exportador existente, ainda não reexecutado como arquivo standalone no navegador. GitHub PR #1 e checkout sujo intocados. Próximo gate após autorização: backup e validação de janela real; CI full rebuild e aprovação manual permanecem separados.
