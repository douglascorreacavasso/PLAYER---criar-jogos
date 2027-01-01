/* A single original game may serve multiple references, without replacing prior games. */
(function(G){"use strict";const base=G.ATLAS_INDEX, next={...base}, routes={};
for(const [id,m] of Object.entries(G.PlayerTrilhasR7.meta))for(const ref of m.refs){const prior=base[ref];if(!prior||prior.prototipos.length||prior.aprovados?.length)continue;next[ref]={...prior,prototipos:[m.title],regrasR7:true};routes[ref]=id;}
G.ATLAS_INDEX=next;G.ATLAS_TRILHAS_R7=Object.freeze(routes);
})(globalThis);