# PLAYER — QA46: contrato independente de ressurreição

**Resultado:** 13 métodos unittest aprovados, incluindo matriz de 48 cenários (quatro facções, três modos, quatro localizações). Prova sintética em Python, não é o código Unity, não confirma integração nem atualiza a instalação.

## Requisitos representados
- Dois checks exclusivos: Masmorra inteira e Vínculo de sala; ambos desligados retornam ao fluxo nativo.
- Masmorra inteira: qualquer facção em qualquer sala da mesma masmorra.
- Vínculo de sala: primeira morte na sala da plataforma cria vínculo individual; mortes seguintes em outras salas da mesma masmorra mantêm esse destino. Sair da masmorra limpa o vínculo.
- Eventos duplicados são ignorados e uma morte válida causa uma única relocação síncrona do mesmo ator. A mera passagem pela sala não vincula.

## Hipóteses propostas, não homologadas
Prioridade entre várias plataformas elegíveis: vínculo já ativo > plataforma da sala > global; desempate por identificador estável. Desmarcar o modo de vínculo invalida os vínculos daquela plataforma. O modelo não representa posição 3D, animação, pooling, cooldown, inventário, recompensas, callbacks Unity reais, persistência em save ou integração visual.

## Evidências e pendências
A fonte da QA46 que compilou localmente contra DLLs reais (0 erros, 15 avisos preexistentes, conforme checkpoint) não foi recuperada nesta sessão. PC offline; não foi substituída ou reconstruída. Nenhuma DLL, jogo, save ou instalação acessada ou alterada. A QA45 de gameplay (commit c28bd8900bfc26387bce7616a2589f3b5317dc17) continua reprovada, 29/31, zero visitas observadas aos módulos; não é corrigida por este modelo.

Quando o PC voltar: recuperar fonte QA46 e revisar diff; validar eventos nativos Entity/Hero/Enemy, mesmo objeto/facção, teleporte real no pedestal, preservação de loot/XP originais, checks nativos padrão portas, várias plataformas, modo individual e global, saída e retorno, salvar/recarregar (GUID/identidade do ator e escopo), cooldown conforme regra aprovada, gameplay e rollback integral. Não entregar como versão final antes de QA real.

Executar: PYTHONDONTWRITEBYTECODE=1 python3 test_respawn_contract.py
