using System;
using System.Collections;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Reflection;
using UnityEngine;
using HarmonyLib;
using Pathfinding;
namespace RipMod{
 internal static class Q45NativeGateTest{
  static FloorGrid armed;static bool hard;static int firstFaults,rollbackFaults;
  static bool Scope()=>Arena.Ativa&&Arena.SomenteConstrucao&&Q34ArenaScope.Fresh(SavesIsolados.Pasta)&&Environment.GetEnvironmentVariable("PLAYER_QA44_ENABLE")=="1"&&Environment.GetCommandLineArgs().Any(a=>a=="-ripQA45Local"||a=="-ripQA45Rollback"||a=="-ripQA45Hard");
  internal static void AfterNativeScan(FloorGrid g){if(Scope()&&ReferenceEquals(armed,g)&&firstFaults==0){firstFaults++;throw new InvalidOperationException("QA45 synthetic fault after native scan");}}
  internal static void BeforeRollbackScan(FloorGrid g){if(Scope()&&ReferenceEquals(armed,g)&&hard&&rollbackFaults==0){rollbackFaults++;throw new InvalidOperationException("QA45 synthetic rollback scan fault");}}
  static bool MatchCell(Cell c,FloorGrid g)=>ReferenceEquals(g.cells[0,0],c);
  static string StopReason(object g){var f=typeof(Q44Expansion).GetField("RetryGate",BindingFlags.Static|BindingFlags.NonPublic);return ((Q45ExpansionRetryGate)f.GetValue(null)).GetObstruction(g);}
  public static IEnumerator Run(Arena a){
   if(!Scope()){a.Prova(false,"QA45 scope","fresh isolated arena only");yield break;}
   if(!a.Quiescencia(Game.Instance.heroes.Count(h=>h!=null),0,"QA45 no actors"))yield break;
   var args=Environment.GetCommandLineArgs();bool local=args.Contains("-ripQA45Local");hard=args.Contains("-ripQA45Hard");
   Game.Instance.gameMode=Game.GameMode.BUILD;var g=Salas.Chao;var p=Player.Instance.research;Q44Expansion.Align(p);
   if(g.gridWidth!=100&&!Q44Expansion.Apply(100)){a.Prova(false,"QA45 prerequisite 100",Q44Expansion.Failure);yield break;}
   a.Prova(g.gridWidth==100&&p.completedResearchIDs.Count(i=>i==Q44Expansion.First)==1,"QA45 native first stage","100 grid and one research");
   var cell=g.cells[0,0];var oldCells=g.cells;var native= AstarPath.active.data.graphs[0] as GridGraph;
   var oldW=native.width;var oldD=native.depth;var oldCenter=native.center;var rc=g.GetComponent<MeshRenderer>().bounds;
   var cv=Traverse.Create(CameraController.Instance);float xmax=cv.Field("xMax").GetValue<float>(),zmax=cv.Field("zMax").GetValue<float>(),zoom=cv.Field("maxZoom").GetValue<float>();
   var rooms=Dungeon.Instance.objects.rooms.Where(r=>r!=null).Select(r=>new{r.guid,r.buildPosition,r.size}).ToArray();
   var graphBefore=new Dictionary<Int3,Tuple<uint,uint,bool,bool,int>>();
   native.GetNodes(n=>{if(n is GridNode q){int flags=0;for(int i=0;i<8;i++)if(q.HasConnectionInDirection(i))flags|=1<<i;graphBefore[n.position]=Tuple.Create(n.Tag,n.Penalty,n.Walkable,q.WalkableErosion,flags);}});
   UnityEngine.GameObject invalid=null;
   if(local){invalid=new UnityEngine.GameObject("QA45_TEMP_UNSUPPORTED_CHILD");invalid.transform.SetParent(g.transform,false);}else armed=g;
   var second=Pooling.ResearchNodes.byID[Q44Expansion.Second];p.ActivateResearch(second);p.researchVisitors.x=p.researchVisitors.y;p.ValidateResearch();
   Q44Expansion.Tick();yield return Arena.Pausa(.35f);
   string reason=Q44Expansion.Failure; a.Prova(p.completedResearchIDs.Count(i=>i==Q44Expansion.Second)==1,"QA45 native second researched","synthetic visitor progress, not gameplay");
   a.Prova(g.gridWidth==100&&g.gridHeight==100&&MatchCell(cell,g)&&ReferenceEquals(oldCells,g.cells),"QA45 terminal grid and previous cells","kept 100");
   if(local){
    a.Prova(reason.Contains("unsupported native world layout")&&!Q44Expansion.Pending&&StopReason(g)==reason,"QA45 deterministic stop","real layout check");
    UnityEngine.Object.Destroy(invalid);yield return Arena.Pausa(7f);
    a.Prova(g.gridWidth==100&&Q44Expansion.Failure==reason&&!Q44Expansion.Pending,"QA45 actual host interval no retry","7 seconds after removing incompatible child");
    a.Prova(!Q44Expansion.Apply(200)&&g.gridWidth==100&&StopReason(g)==reason,"QA45 native direct Apply blocked","same local latch");
    bool done=false;SaveLoadUtils.SaveGame("QA45 isolated retry fixture",false,()=>done=true);while(!done)yield return Arena.Pausa(.25f);
    var saves=SaveLoadUtils.GetSavesOrderedByDate().ToList();if(saves.Count!=1||Directory.GetFiles(SavesIsolados.Pasta).Length!=1){a.Prova(false,"QA45 isolated save count","expected exactly one fixture");yield break;}
    a.Prova(true,"QA45 isolated synthetic save","exactly one");GameManager.Instance.LoadSave(saves[0]);yield return Arena.Pausa(1f);
    while(!(GameManager.state.ToString()=="IN_GAME"&&Game.Instance!=null&&Modelos.SaveCarregado))yield return Arena.Pausa(.25f);
    Game.Instance.gameMode=Game.GameMode.BUILD;yield return Arena.Pausa(3f);Q44Expansion.Tick();
    a.Prova(!ReferenceEquals(g,Salas.Chao)&&Salas.Chao.gridWidth==200&&StopReason(Salas.Chao)==null,"QA45 fresh native floor after synthetic reload","new reference, 200 terrain");
    a.Prova(Player.Instance.research.completedResearchIDs.Count(i=>i==Q44Expansion.Second)==1&&Player.Instance.research.completedResearchIDs.Count(i=>i==Q44Expansion.First)==1,"QA45 preserved research IDs","one each");
   }else if(hard){
    a.Prova(firstFaults==1&&rollbackFaults==1&&reason.Contains("ROLLBACK")&&!Q44Expansion.Pending,"QA45 injected native and rollback fault","actual catch path, candidate fixture only");
    a.Prova(StopReason(new object())==reason,"QA45 process latch cross-identity","same native gate on fresh object");
    yield return Arena.Pausa(7f);
    a.Prova(firstFaults==1&&rollbackFaults==1&&g.gridWidth==100&&Q44Expansion.Failure==reason&&!Q44Expansion.Pending,"QA45 host no retry after failed rollback","7 seconds, no more injection");
    a.Prova(!Q44Expansion.Apply(200)&&StopReason(g)==reason,"QA45 direct Apply cannot retry fault","scope latch");
    a.Prova(Directory.GetFiles(SavesIsolados.Pasta).Length==0,"QA45 hard-fault fixture did not save","do not save failed graph");
   }else{
    a.Prova(firstFaults==1&&rollbackFaults==0&&reason.Contains("synthetic fault after native scan")&&!reason.Contains("ROLLBACK")&&!Q44Expansion.Pending,"QA45 actual scan fault and successful rollback","one injection");
    a.Prova(native.width==oldW&&native.depth==oldD&&native.center==oldCenter&&g.GetComponent<MeshRenderer>().bounds==rc,"QA45 native graph and bounds restored","exact dimensions, center, render bounds");
    int count=0;bool exact=true;native.GetNodes(n=>{if(!graphBefore.TryGetValue(n.position,out var v)||!(n is GridNode q)){exact=false;return;}int flags=0;for(int i=0;i<8;i++)if(q.HasConnectionInDirection(i))flags|=1<<i;if(v.Item1!=n.Tag||v.Item2!=n.Penalty||v.Item3!=n.Walkable||v.Item4!=q.WalkableErosion||v.Item5!=flags)exact=false;count++;});
    a.Prova(exact&&count==graphBefore.Count,"QA45 exact native graph restoration","node fields and direction masks "+count);
    a.Prova(cv.Field("xMax").GetValue<float>()==xmax&&cv.Field("zMax").GetValue<float>()==zmax&&cv.Field("maxZoom").GetValue<float>()==zoom&&rooms.All(r=>Dungeon.Instance.objects.rooms.Any(q=>q!=null&&q.guid==r.guid&&q.buildPosition==r.buildPosition&&q.size==r.size)),"QA45 camera and native rooms restored","prior GUIDs untouched");
    yield return Arena.Pausa(7f);a.Prova(g.gridWidth==100&&Q44Expansion.Failure==reason&&firstFaults==1&&!Q44Expansion.Pending,"QA45 native host does not replay successful rollback","7 seconds");
    a.Prova(!Q44Expansion.Apply(200),"QA45 local Apply stop after rollback","same floor");
   }
  }
 }
}
