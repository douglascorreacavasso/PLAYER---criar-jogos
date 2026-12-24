# PLAYER / ARTESÃO — regularização têxtil R2 (candidata experimental)
R1 preservada integralmente, base 82f57b7b2478875041fd40a4dfe00c0e99f733f1. Nenhum APK, ativo proprietário, áudio ou arquivo do Windows utilizado. A prova usa a mesma malha autoral em UV, com triangulação em grades diferentes; não calibra tecido real nem comprova mimetismo de jogo.
## Duas hipóteses comparadas
1. **Campo angular limitado:** θ(r)=amount*[2π(1−0,5/1,6)−1,15 ln((r+0,04)/(0,5+0,04))]. Preserva raio e reduz a derivada angular local; |r θ'(r)|≤1,15|amount| no contínuo. Não é solver físico.
2. **Solver local/global:** projeção de comprimento de arestas sobre restrições com sistema esparso, peso 0,001, oito estágios de continuação da torção, 48 iterações por estágio; backtracking impede área de triângulo inferior a 8% do repouso. Mantido como hipótese reprovada quando sacrifica torção diferencial ou cruza o contorno. Não mascara falha por deformação pequena.
## Protocolo e resultado
16 configurações inéditas (semente 202612241248, grade, centro, sinal e amplitude), 7 critérios por caso, mais 8 regressões de estabilidade e aplicação de pigmento. Critérios congelados: mediana R1 reduzida ≥20%; p95 reduzido ≥25%; diferencial centro/periferia com mesmo sinal, ≥50% do R1; zero inversões; zero cruzamentos de borda não-adjacente; produto escalar normalizado do movimento alvo ≥0,8. Esse último pode exceder 1 por overshoot; separado do retenção diferencial, não é porcentagem de fidelidade de imagem.
| Métrica | R1 | Campo limitado | Solver |
|---|---:|---:|---:|
| Mediana de medianas de strain no holdout | 35,83% | 22,31% | 1,44% |
| Casos atendendo todos os 7 gates | controle | 16/16 | 0/16 |
| Mediana da razão de diferencial | 100% | 60,88% | 6,66% |
| Cruzamentos de contorno ausentes | — | 16/16 | 13/16 |
| Regressões de identidade/estabilidade/dye/entradas | — | 8/8 | — |

Referência R1 original, grade 41, amount 0,7: mediana de strain pelo mesmo cálculo (que inclui arestas repetidas) 37,49% → 25,55% campo (queda relativa 31,9%); máximo 211,23% → 45,89%; p95 de arestas únicas 134,48% → 43,52%; diferencial 85,49° → 52,23°. Solver mediana 2,27% mas diferencial 7,93° e um cruzamento de borda; reprovado. O [SVG de diagnóstico](comparacao.svg) representa a própria geometria calculada, borda e amostra das arestas internas, cores discretizadas por strain.
## Reproduzir
Python, NumPy e SciPy (execução de referência NumPy 2.3.5 / SciPy 1.17.0). A partir desta pasta: `python qa.py` imprime JSON com todos os casos; `python qa.py --svg > comparacao.svg` gera o gráfico. `regularizer.py` utiliza `textile_model.py` da bancada R1 preservada (o driver configura o caminho).
O teste visual adicional OTA nativo não pôde executar no cloud porque OpenCV não está instalado; integração RIP/OCROTA/VOTRA nova também não verificada. R1 mantém as provas originais. Não há colisões 3D/autocontato, gravidade, dobra, tecido físico validado, controle interativo em Unity, câmera calibrada ou homologação visual/jogabilidade final. Próxima candidata: solver 3D com flexão e autocontato, comparando retenção angular e dinâmica por sequência de gestos. Não promover R2 para instalação estável.
