"use strict";
const fs=require("fs"),path=require("path"),T=require("./native/texturas_core");
let levels={};for(let l=4;l<=8;l++){let role=[4,6].includes(l)?"left":"floor",kind=role==="left"?"concrete":"stone";levels[l]={choices:{[role]:{recipe:T.normalize({...T.preset(kind,l,42),color:role==="left"?"#8e7962":"#8c7c6b",rough:.55,detail:.78,relief:.14})}}};}fs.writeFileSync(process.argv[2],JSON.stringify({levels},null,2));
