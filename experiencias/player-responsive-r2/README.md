# PLAYER F6 · Design + Mobile R2 — navegação responsiva (candidata)

Base congelada: `640fb66b91de70b6da561c95a9d715161f82d306` (cumulativa Design Mobile R1). O R1 já provava 42 rotas via alteração programática de hash a 1440px e o motor do jogo 2D. Esta prova aborda links reais, abertura e fechamento da operação, e barra responsiva. Não repete o teste de vitória 2D ou as baterias ARM/APK.

## Correção isolada
A barra original era uma linha flexível sem quebra e escondia Aulas/Manual em telas <=430px. A 320px ela cortava Testar, PC e Celular. A 390px cortava Celular. `responsive-overlay.css` acrescenta somente layout: quebra de linhas, grade de controles, manual/aulas visíveis, altura automática da barra e rail rolável. Nenhum arquivo do produto está modificado nesta branch; o harness aplica o complemento CSS em cópia descartável, valida e restaura. Não dispara workflow de instalador. Aplique apenas em cópia candidata da base exata, nunca no instalado sem revisão:
```python
from pathlib import Path
import hashlib
p=Path('PROGRAMA_V1/web/player-rip42/player.css')
b=p.read_bytes()
assert hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest()=='bb49f275a5fabbfb78d637f97caff79eb8759a0b'
p.write_bytes(b+b'\n'+Path('experiencias/player-responsive-r2/responsive-overlay.css').read_bytes())
```

## Prova final
[CI real Windows 2022 / Edge 159.0.4402.55](https://github.com/douglascorreacavasso/PLAYER---criar-jogos/actions/runs/51789112591), head `513c52824d33c5ca6f048379ea2d573ee9d71791`. Python 3.12.10, Playwright 1.56.0, loopback. 182 blobs Git verificados byte a byte a partir da base antes de testar, incluindo HTML/JS/CSS. ZIP final 1.085.493 bytes SHA-256 `e7692a4b98e8238a989247078139addb7dfcf31ef44003dcc4446af9630c5297`, [artefato](https://github.com/douglascorreacavasso/PLAYER---criar-jogos/actions/runs/51789112591/artifacts/17850460096). Recibo e capturas permanentes em `proof/`.
- Baseline **44/52**; candidata **52/52** (13 gates por largura). Quatro gates de barra inacessível ou ações não exercitáveis a 320 e 390; nenhum fracasso a 810/1440; não somar gates das rodadas anteriores.
- 42 links reais filtrados da gaveta, clique, rota identificada, única gaveta de operação, abrir/fechar sem duplicidades em cada uma das quatro larguras: 168 navegações por braço.
- Título/objetivo autorais sobrevivem a troca de mesa; modo PC/Celular preservado entre rotas e retorno; link da bancada Mobile e manual visíveis.
- 8 controles da barra acessíveis, hit-test real, área de trabalho na janela. 52 HTTP locais por largura/arm, zero failed requests/HTTP >=400/JS exceptions/externas observadas no navegador. CSS e motor carregados por gate computado. Não é auditoria geral de egressos do sistema.
- 12 capturas reais de Central e mesa 39, 320/390/1440. Capturas desktop, duas duplas baseline/candidata, bytes idênticos. Candidata 320/390 inspecionada visualmente. Arte autoral da bancada; nenhum projeto privado, APK, vídeo externo ou mídia copiada.

## Contraprovas preservadas
1. [51788595450](https://github.com/douglascorreacavasso/PLAYER---criar-jogos/actions/runs/51788595450) reproduziu barra cortada a 320/390 e rotas operáveis, parou em seletor ambíguo PC/Celular (mesa 29 também contém botão); corrigiu seletor do harness para .mode.
2. [51788761324](https://github.com/douglascorreacavasso/PLAYER---criar-jogos/actions/runs/51788761324) relatou 44/44 candidata, porém inspeção de screenshot revelou CSS ausente a 320 e native status faltando; baseline 390 também perdeu Hud por falha intermitente de recurso. Isto **não é evidência aprovada** nem prova de que a correção CSS corrigiu JS. Em `proof-negative-run2/` preservados o recibo e as capturas sem CSS. Somente harness alterado: backlog HTTP 128, observação requestfailed e gate de CSS/nativo. Candidata final 52/52 e imagens reais estilizadas; não se presume causa exata da intermitência no produto.

Escopo: prova de navegação e layout da **prévia** PLAYER F6, não 42 motores individualmente homologados, não jogo Android/Unity, não boot ARM, não estado persistente após fechar navegador, não aplicação instalada/PC físico nem design integral aprovado. Demais fluxos seguem nos recibos originais. Main e versões instaladas não alterados.
