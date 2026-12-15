'use strict';
require('../web/motor.js');const Motor=globalThis.Motor,assert=require('node:assert/strict');let n=0;const ok=v=>{assert.ok(v);n++;};
function make(map,genero='plataforma'){return Motor.criar(null,{genero,dimensao:'2d',tile:24,faseAtual:0,fases:[{mapa:map}],fisica:{subpassos:1,folgaQuina:0,degrau:0},regras:{vidas:3,meta:{tipo:'chegada'}}},{headless:true,semSom:true});}
for(const genre of ['plataforma','labirinto','nave']){const a=make(['P.#....F','########'],genre);const j=a.estado.j;a.acoes.mover(150);ok(j.x+j.w<=48+1e-6);ok(j.x+j.w>=48-1e-6);a.acoes.mover(-150);if(genre!=='nave')ok(j.x>=0);}
const floor=make(['P......F','........','########','........']);floor.acoes.moverPara('baixo',200);ok(Math.abs(floor.estado.j.y+floor.estado.j.h-48)<1e-6);
const platform=make(['P......F','........','========','........']);platform.acoes.moverPara('baixo',200);ok(Math.abs(platform.estado.j.y+platform.estado.j.h-48)<1e-6);platform.estado.j.y=60;platform.acoes.moverPara('cima',50);ok(platform.estado.j.y===10);
const wall=make(['....F','..P..','#####','.....']);wall.acoes.moverPara('baixo',500);ok(wall.estado.j.y+wall.estado.j.h<=48+1e-6);
console.log(n+' verificações de varredura de sólidos 2D aprovadas');