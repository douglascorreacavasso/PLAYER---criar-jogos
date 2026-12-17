# R42 — compatibilidade e limites

WebGL2: tentativa padrão, em caso de falha tentativa reduzida (sombra 512, cubemap 8, materiais 64); em caso de nova falha fallback Canvas existente. O tamanho máximo de textura e número de unidades são consultados; FBO de sombra incompleto desativa sombras após tentativa reduzida. A UI informa a qualidade efetiva. Contexto perdido entra no mesmo fallback. O modo padrão anterior continua Canvas; nenhum requisito de GPU foi imposto para abrir projetos.

ZIP: limite deliberado de 1024 px/mapa, até 128 MiB, formato ZIP32 armazenado e importador estrito. Uma textura RGBA 8192×8192 ocupa 256 MiB descomprimida; sete mapas ocupam 1,75 GiB antes de mipmaps. A exportação PNG individual por worker da R41 é a alternativa de 4K/8K. Remover o limite sem reestruturar a escrita/leitura em fluxo poderia provocar alocações excessivas, e quebraria a compatibilidade. O pacote atual não é um pacote 8K. Todos os materiais novos são procedurais, não scans.
