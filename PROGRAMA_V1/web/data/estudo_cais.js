window.EstudoCais={
  "fontes": [
    {
      "url": "https://threejs.org/docs/pages/MeshStandardMaterial.html",
      "regra": "Separar a cor sRGB dos dados lineares. A rugosidade usa o verde. Normais alteram a luz, sem alterar a silhueta."
    },
    {
      "url": "https://threejs.org/docs/pages/Texture.html",
      "regra": "Ao mudar anisotropia de textura já enviada, sinalizar needsUpdate."
    },
    {
      "url": "https://threejs.org/docs/pages/MathUtils.html",
      "regra": "Suavizar transições de postura usando tempo decorrido em segundos."
    }
  ],
  "diagnostico": "O kit anterior tem uma trama de cor com relevo derivado da própria cor. Separar os fios da cor e variar o brilho por tipo de material. Modelar punhos e solas com volume.",
  "parametros_experimentais": {
    "trama": 512,
    "anisotropia": 8,
    "tecido": 0.81,
    "couro": 0.48,
    "borracha": 0.74,
    "guarda": 19
  }
};
