# PLAYER Dungeon Tycoon — QA45 proteção contra repetição após falha de expansão

**Candidata compilada, não instalada; não é aprovação da masmorra.** Base QA44 [53ade9a](https://github.com/douglascorreacavasso/PLAYER---criar-jogos/tree/53ade9a7e19d0af1507e5aa137fbafe065f776e7/experiencias/dungeon-tycoon-qa44-source-only), cuja prova Unity anterior 103/103 permanece histórica.

## Lacuna nova
Em `Q44Expansion.Apply`, a falha no rollback registra STOP mas deixa Pending=true; `Tick` tenta a expansão a cada dois segundos quando o terreno está abaixo do objetivo, sem consultar esse erro. Uma geometria não suportada/estado incoerente também pode gerar tentativas repetidas. Isso não foi medido como falha real de jogo: é um caminho demonstrável na fonte e merece proteção antes de gameplay prolongado.

## Candidata QA45
- Gate sem dependência Unity guarda o primeiro motivo de rejeição determinística por identidade da instância do chão, sem reter mundos antigos (ConditionalWeakTable). Espera por atores/quiescência, indisponibilidade temporária e escopo inválido não congelam a recuperação.
- Se a transação falhar e o rollback retornar, futuras mutações daquele chão são impedidas. Se o rollback também falhar, o processo inteiro da candidata rejeita qualquer nova expansão até reiniciar; não repetir silenciosamente a operação. `Apply` e `Tick` consultam a mesma proteção. Novo mundo pode avançar após bloqueio local, não após bloqueio global.
- A modificação não amplia escopo, não altera arte, preço, pesquisa, tamanho 50→100→200, saves, nem dados do usuário. Exceções inesperadas fora do trecho transacional não receberam nova cobertura nativa.

## Teste realizado
**Windows físico: 11/11 testes C# puros**, validação de identidade, primeira causa preservada, recuperação em outro mundo, bloqueio global e reinício. 6.300 consultas a dois segundos simulados (210 minutos lógicos, não duração real de gameplay): 900 esperas transitórias não comprometem a recuperação, 1.800 tentativas bloqueadas no mundo rejeitado, 3.600 bloqueadas globalmente entre três mundos. O plugin inteiro compilou com .NET SDK 10.0.301 e assemblies já disponíveis na cópia isolada: 0 erros/15 avisos de API obsoleta ou campos sem uso. 54 fontes antigas idênticas, só Q44Expansion.cs alterado, uma classe nova. SHA-256 DLL QA44 inalterado c4f4fcc8…; DLL QA45 candidata 45d22675… . Consulte [provas e hashes](proof.json). Não executamos Unity nem abrimos saves.

## Reprodução
Base autora QA44 fixada; copie apenas os dois arquivos de `src/` à cópia de teste do projeto QA44. O teste puro em `tests/` usa o mesmo código Q45ExpansionRetryGate.cs: `dotnet restore tests/GateTests.csproj --configfile tests/NuGet.Config` e `dotnet run --project tests/GateTests.csproj -c Release --no-restore`. Compilação do plugin requer assemblies legais da cópia isolada, modelo e configuração originais; não distribuídos aqui.

**Próximo gate:** Unity em arena sintética isolada sob o protocolo de backup/restauração já autorizado, forçar layout temporariamente incompatível e provar que Tick não tenta de novo; validar retomada após mundo novo, sessão prolongada e revisão estética. Não induzir rollback corrompido em save real. Nenhuma instalação ou promoção automática.
