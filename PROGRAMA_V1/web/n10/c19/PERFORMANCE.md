# C19 desempenho opt-in; C19 pleno preservado
A cor fotográfica 4K da pintura desktop não é reduzida nem alterada; normal GL e ARM
usam seus próprios mapas nativos 2048 do mesmo material admitido. No mobile todos
os materiais continuam 2K. Metal escovado, aço e concreto conservam fontes e UV.
Os quatro JPEGs do escovado continuam verificados. A versão desempenho **só** evita
a amostragem da metalness quando todos os pixels decodificados são RGB 255:
nesse caso o escalar 1 é equivalente. Valor não uniforme ou ausência de prova mantém mapa.
Reutilização de texturas idênticas por referência entre modos C19, com descarte ao fim
da sessão; não muda a licença, o normal, o albedo ou os outros canais.
O perfil é escolha explícita, sem reduzir a referência C19 automaticamente.
Nenhuma física/geometria ou operação do adereço alterada. C18 fallback continua.
A estimativa de armazenamento GPU dos mapas C19 é aritmética RGBA8+mips, não VRAM medida
nem FPS físico. Comparação em contextos Chromium separados, câmera idêntica, 10 frames de
aquecimento +24 medidos, modo pleno restaurado, imagem A/B e rota de extração reais.
Não afirmar ganho de velocidade antes do resultado; imagens requerem avaliação estética.
