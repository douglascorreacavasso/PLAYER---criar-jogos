# Atlas R7 — progresso real por campanha

Base: `biblioteca/atlas-r7` ca83371a; preserva os jogos, 225 fichas, 675 campanhas, perfis, ativos, biblioteca e Linha de Retorno existentes.
- Só registra uma rota ao alcançar seu epílogo após as duas etapas, no fluxo já existente.
- Contador único por ID/modo e melhor saldo verificável pelas arestas e energia da ficha (medalha opcional de +1).
- Indicadores ✓ e saldo são localStorage deste navegador, não sincronizados entre contas/dispositivos. Sem registro falso quando storage indisponível.
- Estados legados de perdas e medalhas não são interpretados como conclusões. Não há migração inventada, aprovação gráfica ou pesos neurais novos.
- Registros por rota têm chave separada para evitar sobrescrever rotas concluídas em outras abas; registros inválidos são ignorados.

**Provas cloud:** contrato em 675 campanhas e 1.350 etapas do solver Expedition, zero falhas; sintaxe JS ok. Teste Playwright de desktop/toque aprovado na CI 53010020318. Chromium do ambiente cloud sem binário e CDN de instalação retornou 403.

O gate amplo 53010020181 encontrou dois problemas anteriores: checkout sem experiencias/atlas_r7.json e tentativa de iniciar motor de receitas opcional sem opt-in (HTTP 503). Esta revisão acrescenta a pasta ao checkout e exige verificar a recusa real do worker desativado em QA de fonte, sem alegar microteste. Teste instalado/congelado ou opt-in explícito permanece estrito. CI ampla deve ser revalidada antes de homologação.
