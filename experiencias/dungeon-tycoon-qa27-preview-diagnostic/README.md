# QA27 – Diagnóstico nativo da prévia (REPROVADO)
Continuação exclusiva do candidato QA26 fddbb3ffeb79d38c22d2ae1dcde1afe0d8c4cc21.
O candidato não foi instalado nem promovido. O jogo integral conserva 47 requisitos não aprovados e 0 homologações integrais. QA25 amplo: 144/173; QA26 limitado: 39/39.

## Resultados reais
- Compilação: 0 erros, 14 avisos preexistentes. Uma única execução em Arena nova e própria com as duas configurações originais, sem construir, apagar ou salvar.
- 37/75 verificações aprovadas, 38 reprovadas. 30 observações. Todos os 10 casos tinham célula/ângulo pedidos no instante inicial. Os 20 registros de frame1/frame2 mudaram a célula, de modo que a validade posterior mediu outra posição. Não se conclui que a posição compartilhada original era inválida.
- Café e corredor compartilhados inicialmente válidos. Corredor a 90 graus apresentou distância de alinhamento 16,647 quadrados no instante; ainda não se distingue highlight atrasado de erro real de malha.
- Sobreposição/fora da grade foram recusados nos quatro casos instantâneos. Porta incorreta do café recusada; corredor é observacional.
- Terreno livre do corredor no ponto observado recusado mesmo com a pose exata. Não resolvido. Café Encaixe=true tem contrato pendente; não se altera para obter aprovação.
- Sem screenshot da prévia: a captura inicial da partida existe apenas localmente, e inserir captura assíncrona prejudicaria a medição instantânea. Nenhuma imagem ou recurso proprietário é publicado.
- Candidato, DLL anterior, dois arquivos temporários próprios e saves foram verificados; DLL restaurada, arquivos criados removidos, seis saves de teste e seis de produto sem alteração. Quatro preferências Unity alteradas pela execução restauradas com igualdade de bytes original. Sem aprovação do jogo geral.

## Reproduzir somente em ambiente autorizado
A partir do fonte QA26 exato, adicionar Q27Preview.cs e inserir a única linha em arena-hook.txt imediatamente antes da entrada opt-in -ripQA26Door em Arena.cs; manter os demais 34 arquivos idênticos. Compilar com dependências locais lícitas, sem instalar. Entrada exclusiva: -ripArena <pasta-nova-vazia> -ripConstrucao -ripQA27Preview. Não executar em produção, não manipular saves reais. Preregistro preserva expectativas originais; proof contém agregados técnicos sanitizados, não logs integrais/paths.
