# PLAYER N10 C19 — materiais independentes / candidato, sem homologação visual
C18 foi reprovado visualmente por padrão repetitivo. C19 não reutiliza sua máscara de
desgaste nos objetos marcados. Alternância explícita **N10 materiais independentes** no
Galpão 06.14; C18 intacto como comparação. Nenhuma componente de jogabilidade alterada;
adereço ficcional apenas cosmético, mesma geometria e controles, sem mecanismo real.

## Admissão CC0 / escala
- [Rusty Metal 02 / Rob Tuytel, Poly Haven](https://polyhaven.com/a/rusty_metal_02)
  foto de pintura e corrosão; 1 m por textura informado pelo autor. Albedo, normal GL,
  ARM independentes, 4096/2048 segundo perfil. Recoloração linear explícita para
  faixa laranja, sem substituir variação espacial da foto ou inventar metalness.
- [Metal Plate 02 / Rob Tuytel, Poly Haven](https://polyhaven.com/a/metal_plate_02)
  já admitido pelo N10 base. 2 m por textura; foto 2048 para estruturas distantes,
  vigas, fixadores, trilhos e folhas de teto. Tom aço neutro pela luminância da foto,
  AO/roughness/metalness originais, normal moderada; sem máscara aleatória.
- [Metal012 / ambientCG](https://ambientcg.com/view?id=Metal012), 2048, quatro mapas:
  color/normalGL/roughness/metalness. Material procedural PBR autorado pelo fornecedor,
  **não** scan. Acabamento escovado sem grade; UV do casco cosmético em .72 unidade
  de render por repetição (escala artística, não dimensão física), roughness real
  remapeada para acabamento menos especular, luz de leitura direcional e ambiente
  só no adereço. Mapa não adulterado em disco.
- Concreto hangar, HDRI e paredes de chapa azul previamente admitidos e preservados.
  Não acrescentamos poeira geométrica nem alegamos medição de materiais.
- [Licença Poly Haven CC0](https://polyhaven.com/license);
  [licença ambientCG CC0 1.0](https://docs.ambientcg.com/license/).
- [Admissão com bytes e dimensões exatos](https://github.com/douglascorreacavasso/PLAYER---criar-jogos/actions/runs/53052012924);
  manifesto contém SHA256/MD5/tamanho de cada JPEG e ZIP original ambientCG, CDN observado
  e nome exato de membro. O provisionador só usa URL oficial e arquivo/membro pinado;
  sem API de rede no jogo, sem conteúdo de arquivos blend/usd/tres baixados executado.
- 7 mapas C19 carregados por perfil (3 pintura + 4 escovado). Aço 2K e concreto existentes
  reaproveitados. 4K real somente pintura desktop, 2K escovado/estrutura e mobile;
  2048/.72=2844 texels/unidade de render no casco. Não é ampliação artificial.
- Coerência: bevels C17, 36 apoios de contato C18, luz direcional diferenciada exclusivamente
  no adereço, mapa AO real, mip/anisotropia; folha de teto separada (mesma geometria base).
  Não alegar GI real, Cycles, render físico medido ou aprovação de realismo.

## Preparação e prova
`python PROGRAMA_V1/web/n10/c19/prepare.py --profile all` com Pillow.
`--verify-only` recusa ausência ou divergência. Não sobrescreve ficheiros diferentes.
No runtime, cada JPEG e dimensões são validados antes de ativar C19; falha conserva C18.
Comparativo pareado da verdadeira viewport 1440×1000 e de uma posição mais próxima
obtida por teclado, recortes sem retoque, timeline móvel real, restauração e fallback.
O HUD e rota de extração continuam os mesmos. CI mede CPU/RAF em SwiftShader
(software, não GPU do usuário), triângulos e draw calls. **Nenhuma aprovação estética
ou instalação local; aguarda inspeção humana.**
