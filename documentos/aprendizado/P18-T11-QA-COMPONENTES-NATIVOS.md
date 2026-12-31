# P18-T11 — aprendizado de QA e homologação do PLAYER

Nota de aprendizado de candidato separado. Não altera o código principal nem promove uma versão.

## Contratos nativos observados
No recorte pinado do PLAYER, foi demonstrado reuso de `motor.js`, `gameplay_audit.js`, `gameplay_smoke.js`, `canonical_project.js` e `project_session.js`. Não foi criado motor substituto.

Dez casos sintéticos com referência independente foram executados: mapa 2D simples com chegada observada; parede bloqueando a chegada no limite de 180 passos; grade inválida recusada; entrada preservada; modo/unidades de cena; revisão conflitante recusada; ciclo de hierarquia recusado; roundtrip do modelo canônico; sessão de save com revisão coerente; backup e restauração de fixture por hash exato. 10/10 passaram. Um segundo run obteve o mesmo recibo; comparação detectou uma regressão sintética injetada e rejeitou recibo adulterado. Os originais permaneceram intactos.

## Consequência arquitetural
Uma mesa de homologação deve manter projeto/versão/cenário vinculados à expectativa independente, separar observação, regressão, aprovação humana e rollback. O digest de recibo mede integridade, não autentica autoria ou aprovação. Mudança de versão requer novos pins e revalidação, não aceitação automática.

A prova é limitada a fixtures sintéticas e headless; não demonstra as 11 mesas do P18, jogo 3D integral, FPS, render/export ou aprovação global. Nenhuma fonte real foi modificada e nenhuma instalação realizada. O módulo candidato segue local para revisão do responsável.
