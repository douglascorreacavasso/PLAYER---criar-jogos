# PLAYER — Desafio Dungeon Tycoon QA20 (candidato isolado)

Este é o desafio de desenvolvimento do PLAYER, com código autoral assistido manualmente pelo agente e registro no ProjectStore real do PLAYER em perfil isolado. **Não foi instalado nem executado em Unity.** O executável e o save pessoal continuam intocados. A árvore anterior dos oito itens segue preservada no candidato `135d195e`. Sem criatividade CAIN: a rede é uma camada densa logística pequena, não o CAIN.

## Regras implementadas e limites

| Capacidade | Prova disponível | Limite de integração |
|---|---|---|
| Cornetas 200 e 500 | Pesquisa normal comum inicial, distante lendária, pré-requisito 200. IDs próprios 940200/940500, registro nativo opt-in e controle de `estresse` compilados. | Visibilidade e coordenadas reais da árvore, realm básico 0 e colisões de IDs precisam teste Unity. Habilitação por desenvolvimento avançado candidato (15 pesquisas básicas, **hipótese a validar**, nenhum ID injetado no save). |
| Auto-organização sagrada | SoulNode 940035, 35 almas **uma vez**. Layout por troca de slots compatíveis, IDs/tipos/dimensões conservados, ocupação legal, conectividade desde entrada, acesso a cada interativo, score de diversão **proxy**. Até 3 por dia, nova disposição inédita com score não pior; se só existe ótimo atual no espaço exato de trocas, abster. Busca limitada 50k/até 256 peças, abstenção conservadora em budget. Diário persistente com reserva anterior e fail-closed se interrupção/corrupção. | Não rearranja cômodos, paredes e portas fixas nem compra/remove. Falta API transacional verificada para mover objetos sem alterar GUID, estado, economia e navegação da partida. **Não** usa DeleteObject/BuildObject para simular mover. Único ótimo é comprovado apenas no espaço de swaps enumerado, não em todo universo. |
| Mente coletiva | ID 940004, pesquisa normal, 4 energia por ativação, até fim do dia (assunção). Modelo de equipe único de vivos, não cobra duplicado. Partilha conhecimento observado por membro vivo; recusa alvos não alcançáveis, não existentes, ambíguos ou de observador estranho. | Host nativo de energia e rotas não validado; não aciona alvo real nem muda grupos do jogador. |
| Mesa de 4 | Regra de 4 atores sem equipe, vivos, distintos, ID estável; candidato verifica ocupante/camping/grupo nos assentos da estrutura composta. | API Group.AddMember tem efeitos nativos de energia/pânico e contador; apenas **proposta** até provar transação nativa isolada. O ID do composto/descanso deve ser confirmado em execução. |
| Aprendizado | Banco independente layout/herói/monstro. Treino real de rede 4→1, limitação de pesos e recompensa, train/reserve separados, rejeição de amostra inválida e regressão; sobreviventes herdam média, sem sobrevivente não inventa. Recomendação só entre ações legais já fornecidas pelo host. | Só teste sintético de previsão; nada treinado com visitantes/monstros reais, não ligado à trajetória do jogo ou à score real do layout. |
| Oito itens QA18/19 | Oficina PLAYER base rodou 741 checks, 8 modelos; QA19 anterior implementou só Eco-Orbe e Fonte de Agilidade em fonte candidata, não Unity. | Guardião Prisma, Tesoureiro Pedra, Relógio Vivo, Cofre, Biblioteca e Alambique aguardam APIs nativas. Não declarar os seis aplicados. |

## Provas reais

- QA20: **1272/1272 checks C#**; holdout sintético 400 amostras separadas, MAE 0.281157 → 0.040531. Os três bancos repetiram o teste; regressão não promovida.
- Layout sintético de 24 permutações: score 318 → 324; segunda fixture com quatro ornamentos + porta, três arranjos inéditos, quarta tentativa recusada, 5/5 IDs e tipos preservados. Rollback exato quando host falha; se rollback não verificável, desabilita.
- Journal: reabertura nova instância 3/3, quarta recusada, novo dia reinicia, corrupção e reserva pendente desabilitam (fixture temporária).
- Edge headless real: 17 verificações, quatro hashes de estágio distintos incluindo original, quarto bloqueado, reset, zero erros JS; `index.html` navega pelos resultados C# **pré-computados**, não recalcula nem controla o jogo.
- ProjectStore real salvo/readback/lista em armazenamento isolado, revisão 2. A geração do código não foi autônoma do PLAYER.
- C# nativo compilado contra referências locais arquivadas, 0 erros / 14 avisos legados; hash da DLL candidata E2BAEB7ACBC822DF20D70D77153A574F3DFCF03AE80DBE0B6985233F33133DE8. QA15 instalado mantém SHA 2894119BB5C5368C601503728646AA2E4CBBF4769DE0B9156A8079E97CC3970B, nenhum save lido ou alterado.
- O código opt-in exige variável `PLAYER_QA20_ENABLE=1` em futuro **perfil/VM isolado comprovado**; esta branch não altera o jogo, não traz binário, fonte de jogo ou DLL de terceiro. Antes de executar, provar isolamento complete de PlayerPrefs/persistentDataPath e preservar snapshot. Não modificar perfis de Windows automaticamente.

## Reproduzir a prova pura
No SDK .NET 10: `dotnet run --project tests/qa20-tests.csproj`. A suíte usa apenas fixture; configure TEMP/TMP para uma pasta de QA isolada. Ela cria um pequeno diretório sintético de diário, não apaga dados do usuário. `dotnet run --project tests/qa20-demo.csproj` imprime cenário JSON. Abra o painel `index.html`; as quatro tentativas percorrem a prova pré-computada.
