# PLAYER — R23: contrato genérico de movimento e chegada física

**Estado:** candidato experimental aprovado somente nos dois cenários nativos testados; não instalado, não promovido, sem aprovação global do jogo.

## Método desenvolvido

1. Conservar a identidade da rota e impedir que uma solicitação concorrente substitua o retorno de uma ação nativa em curso. Recuperação legítima não é fabricada.
2. Validar a abertura normal da passagem, sua direção e a geometria física. Alterações de colisão são restritas ao par autorizado e reversíveis; nenhuma camada global foi desativada.
3. Diferenciar cômodo armazenado de posição física. Solicitar atualização nativa apenas quando a geometria identifica um único cômodo e conferir o resultado.
4. Validar a chegada pelo retorno nativo, distância real, cômodo único e piso físico. A sondagem de piso deve distinguir a colisão do próprio ator da superfície externa; nenhum obstáculo ou outro ator pode ser descartado indevidamente. Precisão extra somente durante a rota autorizada, com restauração.
5. Registrar resultados negativos sem convertê-los em aprovações, testar microcontratos antes de uma sessão integrada e conservar recibos anteriores sem repetir trabalho.

## Provas da R23 (2026-12-25)

- 26/26 microtestes dirigidos; compilação sem erros.
- Uma sessão nativa: **77/77** verificações (42/42 cenário de divisão, 35/35 cenário de transporte), zero erros ou bloqueios de execução.
- Três chegadas físicas e três ciclos de divisão, sete registros duráveis; acertos, dano, recompensas e regeneração verificados no cenário.
- Transporte real de três atores entre dois cômodos, percurso 9,86 m; 3/3 controles restaurados e entrega confirmada, sem ataque antecipado; ataque posterior observado.
- Causa observada: a sondagem de chegada atingia a própria esfera de colisão, em altura incompatível com o limite de piso. Separar a própria colisão do piso real resolveu a rejeição sem relaxar o limite.
- Preferências, saves e arquivos originais verificados intactos após a sessão isolada.

## Limites e próximas etapas

Os demais requisitos e outras geometrias requerem provas independentes. A metodologia de aceleração organiza hipóteses e reutiliza recibos; não estabelece ganho de aprendizado neural ou homologação geral. Próximas fases: capacidade de armazenamento e recompensa em combate de maior dificuldade; percurso físico pelos seis módulos; comportamentos focais restantes. Não inclui ativos, arquivos do jogo, dados pessoais, saves ou código de terceiros.
