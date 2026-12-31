# PLAYER — ciclos de atenção visual
Base: PR #6, separada do trabalho dos demais projetos e dos instaladores homologados. Implementação original Three/WebGL, **inspirada** em técnicas do Blender; não incorpora código do Blender nem executa Eevee ou Cycles.

## Ciclo 1 — diagnóstico e câmera
O render de Linha de Retorno já usa materiais Standard, mapas de relevo, PCF e névoa. A qualidade era fixa e não tinha teste explícito da distância visual. O novo módulo calcula a interseção de um raio da câmera com envelopes de arquitetura (não usa posição de objetivos, entidades, informação oculta ou regras de jogo). O alvo é suavizado no tempo. Não há rastreamento ocular real, foco involuntário ou mudança de controles. Não simulamos desfoque óptico: o efeito reduz apenas a contribuição do microrelevo afastado da região de atenção, mantendo um piso perceptual e a geometria nítida.

## Ciclo 2 — luz e superfície
Um panorama procedimental LDR de 128 × 64 representa céu, chão e fontes amplas aproximadas. O PMREM do Three gera uma reflexão ambiental pré-filtrada para materiais PBR, quando WebGL2 oferece suporte. Se não, retorna à luz direta da cena. Não se trata de GI dinâmica, HDRI medido, SSR, ray tracing ou reflexo geométrico de objetos reais. A exposição direcional delimitada usa orientação e tema, não medição do olho ou luminância por pixel. ACESFilmic do Three é opção de tone mapping; **não** é AgX. Os materiais têm anisotropia limitada à capacidade reportada pelo dispositivo. O efeito ambiental não altera as entidades ou simulação.

## Ciclo 3 — operação e comparação
A mesma entrada retorno.html permite Original, Equilibrada (padrão), Cinema e Econômica. Original restaura a política anterior de pixel ratio, anisotropia e exposição, sem sonda ambiental ou redução de detalhe. Econômica limita resolução e anisotropia, sem prometer FPS. A tela mostra foco, estado da sonda e informa que não há eye tracking. O HUD e os controles permanecem. A prova de navegador captura a mesma câmera e cena em estado pausado e registra diferenças de pixels; nenhuma aprovação estética é inferida por uma diferença numérica. As capturas são reais da execução Chromium SwiftShader, não imagens geradas.

## Referências oficiais e transferência
* [Blender Cameras](https://docs.blender.org/manual/en/latest/render/cameras.html) — foco por distância/objeto, inspira a distância derivada da arquitetura.
* [Blender Principled BSDF](https://docs.blender.org/manual/en/latest/render/shader_nodes/shader/principled.html) — separação de rugosidade, metal e transmissão; mantém materiais físicos existentes, sem alegar vidro/transmissão novos.
* [EEVEE Raytracing](https://docs.blender.org/manual/en/4.4/render/eevee/render_settings/raytracing.html) — estratégias de sondas e limites de técnicas screen-space. O candidato usa apenas ambiente procedimental aproximado.
* [Blender Color Management](https://docs.blender.org/manual/en/4.5/render/color_management.html) — exposição e transformação de visualização. ACES do Three não equivale a AgX.
* [MDN anisotropy](https://developer.mozilla.org/en-US/docs/Web/API/EXT_texture_filter_anisotropic) — filtragem em superfícies oblíquas.

Experiência: regras e testes reproduzíveis, sem treino neural ou atualização de catálogo externo. O teste real deve confirmar a compilação do shader e a sonda; caso contrário não declarar homologação. Próximos ciclos: mapas separados de roughness/normal, probe local de ambientes, benchmark RTX 3060, ampliação para demais bancadas, DOF opcional com testes de conforto. Instalação física, GPU real e comparação com referências privadas permanecem pendentes.

## Ciclo 4 — microestrutura física e validação do olhar
Texturas independentes de rugosidade de 64 × 64 sintetizam metal escovado, placa, pedra, piso e neve a partir de receitas determinísticas, sem extrair rugosidade do mapa de cor. Cada canal linear é usado como roughnessMap do material PBR; o modo Original remove os mapas e restaura a rugosidade original. O teste de grão verifica repetibilidade, faixas, opacidade e distinção de materiais. A prova browser passa a girar a câmera pelo controle existente, exigir arquitetura interceptada, redução da distância alvo e transição suavizada. O teste inicial havia provado apenas o horizonte (32 m); não era prova suficiente de reação à mudança de olhar.
