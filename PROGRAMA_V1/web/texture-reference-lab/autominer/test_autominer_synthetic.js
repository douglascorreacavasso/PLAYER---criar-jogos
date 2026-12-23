"use strict";
const fs=require("node:fs"),path=require("node:path"),os=require("node:os"),crypto=require("node:crypto"),assert=require("node:assert/strict");
const local=path.join(__dirname,"native"),web=path.resolve(__dirname,"../.."),core=fs.existsSync(path.join(local,"texturas_core.js"))?local:web,eng=core===local?local:path.join(web,"engines");
const nativePaths={"texturas_core.js":path.join(core,"texturas_core.js"),"texture_reference.js":path.join(eng,"texture_reference.js"),"inverse_material.js":path.join(eng,"inverse_material.js"),"texture_png.js":path.join(eng,"texture_png.js")};
const T=require(nativePaths["texturas_core.js"]),q=fs.mkdtempSync(path.join(os.tmpdir(),"player-miner-synthetic-"));process.env.PLAYER_MINER_WORKSPACE=q;
const obs={id:"synthetic",kind:"brick",level:5,region:"wall"};
fs.writeFileSync(path.join(q,"synthetic-train.rgba"),Buffer.from(T.render(T.normalize({...T.preset("brick",5,42),color:"#785735"}),64,"albedo")));
fs.writeFileSync(path.join(q,"synthetic-hold.rgba"),Buffer.from(T.render(T.normalize({...T.preset("brick",5,43),color:"#785735"}),64,"albedo")));
fs.writeFileSync(path.join(q,"inputs.json"),JSON.stringify({observations:[obs],references_total:1,diagram_or_ui:0,native_hashes:Object.fromEntries(Object.entries(nativePaths).map(([n,p])=>[n,crypto.createHash("sha256").update(fs.readFileSync(p)).digest("hex")]))}));
const A=require("./auto_texture_lab"),f=A.fit(obs);assert(f.promoted);assert(f.chosen.train<f.baseline.train&&f.chosen.holdout<f.baseline.holdout);assert(!f.chosen.recipe.reference&&!f.chosen.recipe.voxel);assert.equal(f.chosen.recipe.level,5);
const feedback=A.fit(obs,{adjustment:"more_detail"});assert(feedback.feedbackApplied&&feedback.attempts.length===f.attempts.length+1);
console.log(JSON.stringify({checks:6,synthetic:true,baseline:[f.baseline.train,f.baseline.holdout],selected:[f.chosen.train,f.chosen.holdout],feedbackAttempts:feedback.attempts.length}));

