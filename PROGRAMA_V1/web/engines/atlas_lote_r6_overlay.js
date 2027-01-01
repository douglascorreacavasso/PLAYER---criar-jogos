/* R6 only fills unoccupied references; canonical and prior prototypes stay intact. */
(function(G){"use strict";
const base=G.ATLAS_INDEX, next={...base}, routes={};
if(!base||!G.AtlasR6)throw Error("Atlas R6 engine unavailable");
for(const id of G.AtlasR6.ids){const prior=base[id];if(!prior||prior.prototipos.length||prior.aprovados?.length)continue;
 next[id]={...prior,prototipos:[G.AtlasR6.catalog[id].title],regrasR6:true};routes[id]=id;}
G.ATLAS_INDEX=next;G.ATLAS_LOTE_R6=Object.freeze(routes);
})(globalThis);
