# PLAYER F6 · Design + Mobile 3D — candidata cumulativa R1

Origem comum F6 `604935117692465becb8edf7b75707fa676630be`. Base do ramo cumulativo: Mobile R1 `607303954e7f6814ca8f7cf55553b460b79002a7`. Design R1 `0df89a63f6e44565b24cc912aadcce26ff07eb34` incorporada por cópia validada dos arquivos autorais. As duas branches e main seguem intactas. O ramo cumulativo não é um instalador nem uma publicação de release.

## Incompatibilidade real corrigida

A bancada Design cria grade, meta, vidas e tempo nativos. No Mobile R1, o importador descartava `regras` junto de campos arbitrários. Na cumulativa, somente a whitelist `{vidas, meta: {tipo, n}, tempo}` passa com tipos, limites e condições verificadas (meta de moedas <= moedas do mapa, tempo positivo para sobrevivência). Campos executáveis permanecem recusados; nenhum APK é executado por esta banca. A fixture sem regra mantém exatamente o comportamento anterior.

O índice e `functional.js` carregam Design nas mesas 10/13–16; o link 29/39 transfere o rascunho real via sessionStorage para Mobile. Não remove nenhuma das mesas 1–42 e não duplica funções. Para ensaio local, sirva `PROGRAMA_V1/web` somente em loopback e abra `player-rip42/`. Na mesa 10, Operar → Carregar exemplo autoral → Testar e aprender receita → Aplicar. Abra mesa 39, Operar → Abrir bancada Celular 3D → Jogar. O exemplo tem quatro moedas, meta original proveniente da bancada Design; use o controle de movimento à direita. O export HTML é real e editável; APK exige SDK/emulador autorizado separado.

## Evidências locais

| Bateria | Resultado |
|---|---:|
| Node Design | 20/20 |
| Node Mobile | 35/35 |
| Python adaptador Android (somente fixtures, não ADB real) | 7/7 |
| Node ponte Design–Mobile | 8/8 |
| Edge regressão Design cumulativa | 15/15 (42/42 rotas, 5 encaixes, zero JS/HTTP 400/500) |
| Edge regressão Mobile cumulativa | 20/21 (gate rede falhou, 72 requests observados, origem Kaspersky) |
| Edge ponte cumulativa | 11/12 (gate rede falhou, origem Kaspersky) |

70/70 nos testes de núcleo. Nas duas baterias Edge com falha, o único gate reprovado foi zero requests externos: o navegador observou o host `me.kis.v2.scr.kaspersky-labs.com`, origem externa à aplicação, em ambiente protegido. Nenhuma modificação ou tentativa de contorno da proteção. Não reivindicar zero rede nem homologação de produção. O teste Design individual conta erros de HTTP e JS, não egressos.

Ponte comprovada: comparação de labels de 141/144 → 144/144; receita aplicou 3 moedas novas a uma existente. A mesa #39 recebeu grade/regras, toque real fez o motor vencer por **pegou as moedas**, não por bandeira; HTML exportado preservou `meta: {tipo:"moedas", n:4}` e o motor offline venceu após coletar quatro. Mesa #29 mantém entrada alternativa. Sem erros JS nas três baterias. Teste limitado a jogo autoral e navegador Windows, não emulação física de todos os celulares, não Android executado.

Reproduzir com Node e Playwright/Chromium existente (`PLAYER_BROWSER` permite apontar para Edge):
```
node PROGRAMA_V1/tests/design_lab.test.js
node PROGRAMA_V1/web/mobile-lab/tests/test_core.js
python PROGRAMA_V1/web/mobile-lab/tests/test_android.py
node PROGRAMA_V1/tests/design_mobile.test.js
python PROGRAMA_V1/tests/design_lab_browser.py
python PROGRAMA_V1/web/mobile-lab/tests/prove_browser.py PROGRAMA_V1/web <pasta-provas> --chromium <executavel>
python PROGRAMA_V1/tests/design_mobile_browser.py <pasta-provas>
```

Os recibos agregados não incluem imagens, usuários, dados pessoais, arquivos APK, caminhos locais ou binários. Os logs de origem e a contraprova são preservados. A segurança de exportação/Android continua sob as limitações dos ramos individuais. Não instalar, não publicar como release, não substituir projeto original.
