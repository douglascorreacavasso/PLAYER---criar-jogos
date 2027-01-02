# NEW-040 · Defesa abstrata e dois jogos próprios
Fonte primária do publisher Ninja Kiwi https://store.steampowered.com/app/960090/Bloons_TD_6/ : gênero 3D tower defense, combinação de torres, melhorias e ondas de invasores. Regras genéricas implementadas independentemente, sem personagens, ativos, áudio, código ou parâmetros do produto.
- Sentinelas do Orvalho: três ondas, seis posições de cristais abstratos, Pulso e Prisma, melhorias independentes de força e alcance, dissipação por camadas em trajetória discreta, recompensas fictícias e integridade do portal. Avanço de 1/5 passos e relógio opcional. Não reproduz heróis, camuflagem, tipos ou mapas, metaprogressão, coop, economia ou física comercial.
- Canais de Quartzo: orçamento de quatro barreiras removíveis para alterar o caminho mínimo BFS entre entrada e saída. Sucesso apenas quando a rota passa pelo coletor.
- Revezamento das Colmeias: seis dias de clima anunciado, três colmeias e quatro reparos de energia, todas devem sobreviver.
SGCore, SGWorkspace, SGGame, SGRenderer com geometria própria e materiais existentes; seletor, Enter, replay, desfazer, reinício. Sem benchmark comercial, pesos ou instalação.

## Recibo de execução
CI native 53312753618 job 165103419828, artefato 18470314700, commit 444dc937c88a322dd46f8a6709f4e7f25048a7db. Vitória e derrota reais nos três jogos, persistência, replay e captura WebGL. Windows installer 53312753644: success. Aprendizado cumulativo sem alteração de pesos; candidato não promovido.
