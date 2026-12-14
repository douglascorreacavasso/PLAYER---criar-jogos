# Mimetismo por observação — PLAYER

Três fluxos: criar do zero; editar projeto existente; reconstruir por observação (inspirado no CIS). O novo fluxo observa janela escolhida pelo usuário ou imagens importadas. Captura a cada 1,5 s, guarda cenas distintas por diferença visual aproximada, permite captura manual, anotação e marcação de grade, converte grade em fase 2D editável e exporta registro. Não lê memória do jogo, executáveis, arquivos protegidos nem contorna DRM. Utilize jogos próprios, licenciados ou autorizados; distribuição exige direitos sobre os recursos. A imagem é evidência, não uma réplica jogável.

## Integração planejada com projetos existentes
- GRAVA-TELA: captura local de janela/região e vídeo; API identificada em core/captura_tela.py, CapturaTela.grab retorna BGR. O PLAYER usa getDisplayMedia nesta versão, com importação manual alternativa. A integração direta com GRAVA-TELA ainda não foi executada.
- OTA: análise visual de cenas e grafo em ota/pipeline3d.py; a função process_frame exige fonte física e não aceita captura de jogo como medida física. É necessário adaptador específico para imagens virtuais, sem inventar distância métrica.
- OCROTA: OCR e análise de regiões. ocr_camadas.recognize recebe imagem RGB e usa Tesseract local; pipeline3d requer pares estéreo calibrados. Integração por adaptador ainda pendente.
- Base do jogo: somente recursos e metadados disponibilizados legitimamente (projeto-fonte, exports, SDK e formatos públicos). Nenhuma extração de arquivos protegidos.

## Evolução
Importar vídeo e separar quadros; rastrear objetos e HUD; construir inventário de comportamentos e hipóteses; reconstrução 3D por observação multiângulo; adaptar recursos N1–N10, comparar referência/resultado e editar/misturar componentes; testar regras com ações repetíveis. Não é possível garantir reprodução integral de código ou lógica invisível apenas a partir de imagens.

## Validação
582 asserções executadas no núcleo JS: assinatura visual, diferenças, grade, unicidade de início, chegada e conversão de fase. A interface e a captura de janela não foram executadas no desktop; o WebView pode não oferecer getDisplayMedia. Limite inicial: 30 cenas, miniaturas de 480 px, grade de 32×18.
