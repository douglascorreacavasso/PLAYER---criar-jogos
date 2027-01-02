function upstream({origin}){
 return {level:Math.round(3*origin)};
}
function downstream({target}){
 return {level:Math.round(3*target)};
}
function gravity(d){
 const delta=upstream(d).level-downstream(d).level;
 return {passable:delta>=0,drop:Math.max(0,delta)};
}
function head({fall}){
 return {steps:Math.round(3*fall)};
}
function supplyLine({flow}){
 return {wet:flow===1};
}
function mill(d){
 return {active:supplyLine(d).wet&&head(d).steps>0};
}
if(typeof module==='object')module.exports={gravity,mill};
