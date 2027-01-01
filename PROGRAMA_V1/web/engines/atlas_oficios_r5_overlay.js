/* A single original game may serve multiple references, without replacing prior games. */
(function(G){"use strict";const base=G.ATLAS_INDEX, next={...base}, routes={};
for(const [id,m] of Object.entries(G.PlayerOficiosR5.meta))for(const ref of m.refs){const prior=base[ref];if(!prior||prior.prototipos.length||prior.aprovados?.length)continue;next[ref]={...prior,prototipos:[m.title],regrasR5:true};routes[ref]=id;}
G.ATLAS_INDEX=next;G.ATLAS_OFICIOS_R5=Object.freeze(routes);
})(globalThis);