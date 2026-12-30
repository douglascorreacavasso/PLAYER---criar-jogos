'use strict';
const M=require('../web/engines/atlas_logic.js'),assert=require('node:assert/strict');
function solve(kind,mode,seed){
 const s=M.create(kind,mode,seed);
 const snap=()=>kind===2?[s.at,[...s.boxes]]:s.a.map(a=>[...a]);
 function restore(v){if(kind===2){s.at=v[0];s.boxes=[...v[1]]}else s.a=v.map(a=>[...a])}
 const key=v=>kind===2?v[0]+':'+v[1].slice().sort().join():v.map(a=>a.join('')).sort().join('/');
 const moves=kind===2?M.dirs.map(d=>[d]):M.seq(6).flatMap(i=>M.seq(6).map(j=>[i,j]));
 const q=[[snap(),[]]],seen=new Set([key(snap())]);
 for(const [state,path] of q){
  for(const move of moves){
   restore(state);if(!s.input(...move))continue;
   if(s.won())return [...path,move];
   const v=snap(),id=key(v);if(seen.has(id))continue;seen.add(id);
   q.push([v,[...path,move]]);
  }
  if(seen.size>70000)break;
 }
 throw Error('Sem solução '+[kind,mode,seed]);
}
for(let mode=0;mode<3;mode++){
 for(let seed=0;seed<5;seed++){
  const sudoku=M.create(0,mode,seed);
  assert.equal(M.countSudoku(sudoku.a.slice()),1);
  sudoku.solution.forEach((n,i)=>{if(!sudoku.fixed[i])sudoku.input(i,n)});assert.ok(sudoku.won());
  const weave=M.create(1,mode,seed);
  weave.picture.forEach((n,i)=>{if(n&&(mode!==1||i%8<4))weave.input(i)});assert.ok(weave.won());
  for(const k of [2,3]){
   const path=solve(k,mode,seed);const g=M.create(k,mode,seed);
   for(const step of path)assert.ok(g.input(...step));assert.ok(g.won());
   if(!seed)console.log(k,mode,path.length);
  }
 }
 for(let seed=0;seed<500;seed++){
  const cards=M.create(4,mode,seed);
  assert.equal(new Set(cards.cards.concat(cards.deck)).size,52);
  assert.equal(cards.open(0),false);
  for(const play of cards.solution)assert.ok(cards.input(...play));
  assert.ok(cards.won());
 }
}
