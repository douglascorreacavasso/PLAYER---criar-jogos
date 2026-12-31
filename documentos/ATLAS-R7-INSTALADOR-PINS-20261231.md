# PLAYER — recuperação de pins no candidato Atlas R7 (31/12/2026)

## Diagnóstico verificável

O workflow [53010794199](https://github.com/douglascorreacavasso/PLAYER---criar-jogos/actions/runs/53010794199) compilou o candidato 5.45.5 (SHA-256 `7ACEF87B7CD7FB88186A65299D00FDD705D5FABA02975E2AA6BB8F142A43F092`), mas o teste `test-install.ps1` ficou silencioso até o limite de 30 minutos. O runner encontrou um PLAYER órfão. Não houve aprovação da instalação, artefato enviado ou execução do upgrade/rollback.

A auditoria direta dos blobs do commit `42004179458a26342237f78075745f85bd2bb4a1` confirma uma incompatibilidade preexistente de proveniência: 11/12 fontes não correspondem aos pins em LF e 4/12 continuam diferentes na conversão integral CRLF típica do Windows. A verificação estrita do motor .NET (`VerifyPins`) recusa esses bytes, e uma exceção não capturada no modo `--windowed --self-test` pode gerar diálogo invisível no CI. A janela órfã é compatível com esse mecanismo; a causa exata da espera não foi observada diretamente.

## Recuperação sem re-pinning

Restauradas as terminações históricas byte a byte e verificado SHA-256 contra o manifesto **existente**, sem modificar `source-pins.json`, alterar texto C#, recalcular SourceDigest, reescrever grafo ou substituir experiência. A diferença normalizada LF de cada fonte restaurada é zero. `.gitattributes` protege somente os 12 arquivos verificados contra novas conversões automáticas.

| Fonte | SHA-256 original recuperado | Terminação confirmada |
|---|---|---|
| Q17Rules.cs | `bb2ae3dac6e5a87f347f0f81ea9cf608c98011492ec21928c19f51dde749da0e` | CRLF integral |
| EnderRule.cs | `f5a941496113eb27702547b2aa17c37ff610be126cc31edfaf616a9f1de76964` | CRLF somente na última linha |
| EnderRoute.cs | `8cf58feffb47fa44c28fe6acec70cc8cf8292c81c2706e29ea219dfa074e77ef` | CRLF somente na última linha |
| Q79Contract.cs | `0292b79966b6958a4b485e8a657fa53706e775c3f4cfea4636c48ffc340454a9` | Sem LF/CRLF a alterar |
| Program.cs | `b975d7753120b7631e96a5ec1903383c8881335a73b7d89b8e8d1277f4131e2f` | CRLF integral |
| HayWorld.cs | `e0ddb094004764155c0ff9e431c207986e431dfac6450d97ebfe421f98c9375b` | CRLF integral |
| Q77LineageRules.cs | `b672f85fd77436e9723ea6a2e83ce3355d6f561d591c4d583ebd17da252320bb` | CRLF integral |
| GridWorld.cs | `d0578520a6bf9c90119ebd9232a45ea512d4e98fd2566ea71b40e94a0a5bf4ef` | CRLF integral |
| TrainWorld.cs | `46231cd4d197ff4cfd749c1f47df7894af07de1c60a347dc0033f039fc5b5256` | CRLF somente na última linha |
| DragonWorld.cs | `454c1d74638ba6f70cace2c073f2b7f1b359733d796bd7a0bc0b752411510e22` | CRLF integral |
| Q18Rules.cs | `aef73f4aa20b27a9556823dc16a04792baf6acd155472c840b0dcbcb37dd490d` | CRLF nas linhas 8, 18 e 21; demais LF |
| provenance.json | `b15e1f930a4a7ebcf7b5e824a99f0a69f78c74ed2e6cdf54c704573af58c48af` | CRLF integral |

## Gates mantidos

- Pré-verificação dos 12 pins antes de compilar e depois do staging; os pins do worker continuam obrigatórios.
- `--self-test` inválido retorna erro; falhas retornam JSON e código não zero, sem abrir GUI.
- Testes Windows de instalação, reinstalação, desinstalação, preservação do projeto, upgrade RC1 e rollback preservam todas as asserções existentes. Cada comando tem espera de descendentes limitada e identificação da etapa (180 s para instalação, 120 s para prova/desinstalação).
- Novos testes de regressão verificam os 12 bytes exatos, erro de path explícito e argumentos inválidos. Teste isolado do retorno da entrada Python: 3/3. Nova CI Windows real é necessária; nenhum resultado físico alegado.

A recuperação não ativa nem altera a branch principal; não aprovar o instalador até sucesso integral dos gates.
