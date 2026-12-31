# PLAYER — ciclos 5 a 8: materiais e luz
Base imutável: PR7 / 0a7270e9d54fadd8811a238a3797aad0ae0e7cc3.
- 5: campo de materiais periódico por família, com albedo sRGB, normal tangente, rugosidade e oclusão independentes. Cinza legado não é usado nesses mapas. Metal escovado, placas com juntas e desgaste, pedra, piso mineral e neve.
- 6: fixadores instanciados (geometria decorativa) nos galpões, desligados no Econômico; tiras de contato estáticas e graduais no chão. Não há alteração do colisional, movimentação ou posição do objeto.
- 7: sonda PMREM interna procedural com teto difuso e lóbulo de luminárias. Não equivale a GI calculada, ray tracing, SSR nem render do Blender. Preserva sonda anterior em Cinema anterior.
- 8: comparação no próprio menu: Cinema anterior e Cinema atual, mesmos DPR e câmera, dois ambientes; capturas de parede e piso em recorte sem alteração dos pixels. HUD não é modificado. O modo Original conserva a base sem mapas adaptativos.
## Referências técnicas primárias
- [Blender Principled BSDF](https://docs.blender.org/manual/en/4.5/render/shader_nodes/shader/principled.html)
- [Three MeshStandardMaterial](https://threejs.org/docs/pages/MeshStandardMaterial.html)
- [Three Color Management](https://threejs.org/manual/pages/color-management.html)
- [Three InstancedMesh](https://threejs.org/docs/pages/InstancedMesh.html)
## Validação
Node: campo determinístico, normais unitárias quantizadas, limites, diferenciação e mapas por material, tiras e perfis. Chromium: render nativo em Galpão e Linha da Geada, com mapa independente e sonda interna ativos quando aplicáveis; perfil anterior remove novos mapas e geometria. DPI do Galpão 1; DPI da neve 1,5; diferença em pixels comprova mudança, não melhoria estética. Inclui regressão 57 rotas e CI existente. GPU física e homologação artística não executadas. Não reivindicamos treinamento de pesos nem instalação no computador do usuário.

## Ciclo 9 — revisão visual e preservação
As capturas do ciclo 8 foram visualmente reprovadas: estrias paralelas no piso, neve pastosa, manchas repetidas e interior escurecido. A revisão preserva o sinal albedo autoral em resolução 512, modula no máximo 10%, combina microgradientes originais com a normal independente, mantém mapa linear (sem aplicar sRGB à textura original), reduz o suporte periódico do piso e a oclusão agressiva, suaviza a contribuição do probe interno. A comparação mesma câmera agora exige também luminância média dentro de ±15% e energia de borda acima de 75% do anterior; esses indicadores de preservação não certificam realismo. Nova inspeção visual ainda requerida.

## Ciclo 10 — contraste granular da neve
C9 preservou as imagens, mas o gate de mudança da neve falhou: 0,546% de pixels acima de 12 níveis, inferior ao limite 0,8%. Sem baixar o limite, foi acrescentado microcampo localizado de cristais e crosta de neve, modulação do albedo original limitada a ±16% somente nessa família, menor rugosidade pontual de cristais e normal mais definida. Piso, metal, placa e pedra continuam com limites conservadores de C9. Novos recortes de neve com mesmos pixels e câmera. O objetivo é ganho visual perceptível sem apagar variações originais; ainda exige análise visual.
