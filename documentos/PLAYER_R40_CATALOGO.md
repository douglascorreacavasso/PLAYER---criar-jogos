# PLAYER R40 — Biblioteca procedural ampliada

14 novas superfícies com receitas independentes, padrões periódicos, níveis N1–N10 e mapas por nível. Integração à Oficina de Texturas, JSON, ZIP, editor de malhas e prévia WebGL2 via pipeline existente. As sete famílias anteriores permanecem. Novos materiais são hipóteses procedurais, sem fotografia, scan, medição ou certificação de ultrarrealismo. O acervo CC0 anterior é preservado; não foram adquiridos novos arquivos externos. Transparência continua limitada aos materiais ópticos anteriores.

- Mármore (marble): natural
- Granito (granite): natural
- Ardósia (slate): natural
- Casca de árvore (bark): natural
- Cortiça (cork): natural
- Couro (leather): orgânico
- Jeans (denim): têxtil
- Borracha (rubber): industrial
- Cobre (copper): metal
- Latão (brass): metal
- Aço oxidado (rusted_steel): metal
- Alumínio escovado (brushed_aluminum): metal
- Porcelana (porcelain): industrial
- Fibra de carbono (carbon_fiber): industrial

Teste V8 com adaptador de assert: 140 combinações, 98 mapas a 64 px, periodicidade, importação e 119 mapas legados idênticos. Sintaxe UI aprovada. Não executado teste visual dos novos materiais, GPU física, 4K/8K ou instalador. Sem treinamento neural.

Correção de compatibilidade após CI R40: o contrato histórico `kinds` conserva sete famílias; `allKinds` lista 21 opções e é utilizado pela oficina e validação de receitas. O benchmark e os testes antigos permanecem intactos. Verificados pincéis, matriz de níveis e fingerprints antigos em V8. CI completo da correção ainda pendente.
