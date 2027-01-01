/* Reconcile proven candidate engines without overwriting occupied Atlas records. */
(function (G) {
 "use strict";
 const engines=[G.PlayerGenreRules,G.PlayerGenreRulesR2,G.PlayerGenreRulesR3,G.PlayerGenreRulesR4];
 const base=G.ATLAS_INDEX;
 if(!base||engines.some(e=>!e))throw Error("Atlas engines unavailable");
 const index=engines.reduce((o,e)=>e.overlayAtlas(o),base);
 const added=Object.keys(index).filter(id=>!base[id].prototipos.length&&index[id].prototipos.length);
 G.ATLAS_RECONCILIACAO=Object.freeze({base:Object.freeze(base),added:Object.freeze(added),source:"PR17–20",approval:"pending"});
 G.ATLAS_INDEX=index;
})(globalThis);