# WEB-032 — Expedições por turnos (R20)

Fonte: manual oficial NetHack 5.0 https://www.nethack.org/v500/Guidebook.html e licença NGPL https://www.nethack.org/common/license.html. Motor escrito independentemente, sem copiar fonte, nível, arte, música, personagens, nomes ou mídia. As mecânicas de turno, movimento, exploração, inventário, fome, avanço e retorno são documentadas. **Núcleo parcial**: há lacunas enormes de classes/raças, objetos, magia, interações, IA, mundo, persistência e aleatoriedade, combate simplificado abstrato, visão por raio e sem oclusão. Sem equivalência numérica ao original nem treinamento até observações nativas separadas.

- Santuário de Quartzo: cavernas de três pisos geradas por seed, oito direções e cantos bloqueados, estados dos pisos preservados, mapa revelado, itens de pilha e capacidade12, comer/tônico/equipar/descartar, guardiões abstratos, prisma e retorno à origem.
- Biólogo da Névoa: observação e amostras em três habitats, sem adversários, limite de energia/fome.
- Correio do Relógio: entrega de três selos só na fase de quatro turnos correta, gestão de comida, voltar.

Entrada inválida não gasta turno, estado terminal não mutável, vitória/derrota, replay determinístico, save local por ID. Testes Node e Chromium de teclado e botões, três partidas completas, três perdas por fome, persistência e mobile, provas no artefato CI. Não confundir observações próprias com referência original; aguardar benchmark do aprendizado independente.
