using System;using System.Collections;using System.IO;using System.Linq;using UnityEngine;using HarmonyLib;using Pathfinding;
namespace RipMod {
internal static class Q44NativeTest{
 public static IEnumerator Run(Arena a){
 if(!Arena.Ativa||!Arena.SomenteConstrucao||!Q34ArenaScope.Fresh(SavesIsolados.Pasta)){a.Prova(false,"QA44 arena guard","not fresh");yield break;}
 if(!a.Quiescencia(Game.Instance.heroes.Count(h=>h!=null),0,"QA44 expansion no actors"))yield break;
 var g=Salas.Chao;var p=Player.Instance.research;var rooms=Dungeon.Instance.objects.rooms.Select(r=>new{r,r.guid,r.buildPosition,pos=r.transform.position,sz=r.size}).ToArray();
 var oldCell=g.cells[0,0];Game.Instance.gameMode=Game.GameMode.BUILD;
 Q44Expansion.Align(p);bool one=g.gridWidth==100||Q44Expansion.Apply(100);
 a.Prova(one&&g.gridWidth==100&&g.gridHeight==100&&g.cells.GetLength(0)==100,"QA44 expansion one actual",Q44Expansion.Failure);
 a.Prova(p.completedResearchIDs.Count(i=>i==Q44Expansion.First)==1&&Pooling.ResearchNodes.byID[Q44Expansion.First].isResearched,"QA44 first already researched","native ID present once");
 var rg=p.researchMapGenerator.researchObjects.FirstOrDefault(r=>r.myNode.id==Q44Expansion.Second);
 a.Prova(rg!=null&&rg.myNode.cost==20&&rg.myNode.isVisible&&!rg.myNode.isResearched,"QA44 second native research card","cost 20 visitor progress");
 a.Prova(!p.completedResearchIDs.Contains(Q44Expansion.Second)&&!Q44Expansion.Apply(50),"QA44 no third/no direct downgrade","native list only first");if(!one)yield break;
 a.Prova(rooms.All(r=>r.r!=null&&r.r.guid==r.guid&&r.r.buildPosition==r.buildPosition&&r.r.transform.position==r.pos&&r.r.size==r.sz)&&g.cells[0,0]==oldCell,"QA44 existing room/cell identity","same objects and positions");
 var c=g.cells[99,99];bool again=Q44Expansion.Apply(100);
 a.Prova(again&&g.cells[99,99]==c&&g.IsInGrid(new Vector2Int(99,99))&&!g.IsInGrid(new Vector2Int(100,100)),"QA44 idempotent/bounds","real 100 cells");
 foreach(int id in new[]{910014,910016}){var m=Pooling.GridObjects.byID[id];a.Prova(m.info.price==2&&p.unlockedGridObjectIDs.Contains(id)&&m.size.x<=100&&m.size.y<=100,"QA44 full footprint price "+id,$"size {m.size} price {m.info.price} (fit only, not build)");}
 var preId=p.completedResearchIDs.ToArray();if(rg==null)yield break;
 p.ActivateResearch(rg.myNode);a.Prova(p.activeResearch==rg.myNode&&p.researchVisitors.y==20,"QA44 native activation","actual visitor cost");p.researchVisitors.x=p.researchVisitors.y;
 p.ValidateResearch();yield return Arena.Pausa(2.5f);
 Q44Expansion.Align(p);bool two=g.gridWidth==200||Q44Expansion.Apply(200);
 a.Prova(two&&g.gridWidth==200&&g.gridHeight==200&&g.cells.GetLength(0)==200,"QA44 expansion two actual",Q44Expansion.Failure);
 a.Prova(p.completedResearchIDs.Count(i=>i==Q44Expansion.Second)==1&&preId.All(i=>p.completedResearchIDs.Contains(i)),"QA44 native research completion","prior IDs retained");
 if(two){var gr=AstarPath.active.data.graphs[0] as GridGraph; a.Prova(gr!=null&&gr.width==250&&gr.depth==280&&g.cells[99,99]==c&&g.IsInGrid(new Vector2Int(199,199))&&!g.IsInGrid(new Vector2Int(200,200)),"QA44 200 bounds and graph","real 40000 cells 70000 A* nodes");}
 a.Prova(!Pooling.ResearchNodes.byID.ContainsKey(944103),"QA44 exactly two nodes","no third");
 }
}}
