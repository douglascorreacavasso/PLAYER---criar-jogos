"use strict";
const fs=require("node:fs"),T=require(process.argv[2]);
const levels={};
for(const l of [1,3,5,8,10]){
 const p=T.normalize({...T.preset("stone",l,123),color:"#b6a88f",detail:.72,cols:7,rows:10});
 levels[String(l)]={level:l,reference_id:"synthetic-fixture",choices:{floor:{id:"fixture-stone-"+l,recipe:p,source_id:"synthetic-fixture",review_status:"synthetic QA only"}}};
}
fs.writeFileSync(process.argv[3],JSON.stringify({schema:"player-corridor-review-plan-v1",levels,scope:"synthetic fixture, no private references or user-derived parameters",private_reference_images_embedded:false},null,2));

