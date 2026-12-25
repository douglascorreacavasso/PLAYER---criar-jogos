# PLAYER — Diagnóstico nativo R26–R27 (25/12/2026)

Candidatas experimentais não instaladas, sem promoção. R26: 33/33 microtestes de observação; 6/8 gates nativos (dois mundos bloqueados antes do nascimento dos chefes por requisito de gerador não demonstrado). R27: 24/24 novos microtestes, 27/35 gates nativos (dois mundos de chefe 3/4 cada; módulos 21/27). Não houve validação de combate, divisão ou recompensas dos chefes. A rota da pesquisa nativa de chefes foi identificada, mas a identidade do gerador compatível continua sem prova; não se deve contornar o desbloqueio nem confundir um gerador genérico com o específico.

## Prova de movimento de módulos

Todos os seis módulos foram construídos, 12 portas preservadas, seis destinos profundos com caminhos no grafo. Um ator independentemente admitido percorreu 11,15 unidades e entrou fisicamente no primeiro módulo, com leitura nativa e piso validados. Outro ator, também independentemente admitido, manteve destino solicitado (sem substituição) mas parou na borda externa: velocidade desejada 1,5, real zero, raio 0,33; sobreposição/capsulecast identificaram parede externa nativa e barreira da porta de entrada fechada. A evidência não demonstrou defeito na malha visual do módulo. Quatro destinos restantes não receberam atores independentes em tempo, não aprovados. Próximo candidato deve usar caminho real para ponto inicial interior seguro antes do destino e progresso nativo de visitantes, sem alteração de parede, barreira ou teleporte.

## Integridade e limites

R26: 44,58 s, RAM mínima 14,74 GiB; R27: 254,54 s, mínima 14,64 GiB, uma instância por rodada, três mundos separados na segunda. Ambos concluíram com hashes de instalação e saves originais intactos, quatro preferências restauradas exatamente, sem concorrência nem exceções; código de teste compilou sem erros. Experiência negativa retida. Resultados anteriores aprovados não foram repetidos desnecessariamente. Não há homologação integral, aprendizado neural provado nem garantia de navegação autônoma. Os recibos completos permanecem locais e privados; este documento contém somente metodologia e resultados agregados autorais.
