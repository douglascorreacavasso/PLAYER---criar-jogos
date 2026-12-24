using System;using System.Linq;using System.Collections;using System.Collections.Generic;using UnityEngine;using System.IO;
namespace RipMod{
internal static class Q44Persistence{
 public static IEnumerator Run(Arena a){
  yield return Q44NativeTest.Run(a);var p=Player.Instance.research;if(Salas.Chao.gridWidth!=200||!p.completedResearchIDs.Contains(Q44Expansion.Second)){a.Prova(false,"QA44 persistence prerequisite","expansion not verified");yield break;}
  var d=Salas.PorId[910016];var m=Pooling.GridObjects.byID[910016];
  var one=Q44Rooms.Build(d,m,out var detail);a.Prova(one!=null&&one.isBuilt,"QA44 persistence large room",detail);if(one==null)yield break;
  yield return Arena.Pausa(4f);
  var two=Q44Rooms.Build(d,m,out var detail2,q=>{
   var hi=d.Tamanho-Vector2Int.one;return new[]{Vector2Int.zero,new Vector2Int(hi.x,0),new Vector2Int(0,hi.y),hi}.Any(v=>{var c=q.Cell+Salas.Gira(v,q.Angle);return c.x>=100||c.y>=100;});});
  a.Prova(two!=null&&two.isBuilt,"QA44 persistence room beyond 100",detail2);if(two==null)yield break;
  yield return Arena.Pausa(4f);
  var expect=new[]{one,two}.Select(r=>new{r.guid,r.buildPosition,r.size,doors=r.GetComponent<SalaRip>().D.Portas.Select(q=>{var s=r.GetComponent<SalaRip>();var w=s.Parede(q);return new{cell=s.Cel(q),guid=w!=null&&w.HasDoor()&&w.myDoor!=null?w.myDoor.guid:Guid.Empty};}).ToArray()}).ToArray();
  if(expect.Any(e=>e.doors.Any(q=>q.guid==Guid.Empty))){a.Prova(false,"QA44 persistence doors before save","no exact door");yield break;}
  bool done=false;SaveLoadUtils.SaveGame("QA44 isolated expansion fixture",false,()=>done=true);while(!done)yield return Arena.Pausa(.25f);yield return Arena.Pausa(1f);
  var saves=SaveLoadUtils.GetSavesOrderedByDate().ToList();if(saves.Count!=1||Directory.GetFiles(SavesIsolados.Pasta).Length!=1){a.Prova(false,"QA44 one synthetic save","unexpected count");yield break;}
  a.Prova(true,"QA44 one synthetic save","isolated arena only");GameManager.Instance.LoadSave(saves[0]);yield return Arena.Pausa(1f);
  while(!(GameManager.state.ToString()=="IN_GAME"&&Game.Instance!=null&&Modelos.SaveCarregado))yield return Arena.Pausa(.25f);
  Game.Instance.gameMode=Game.GameMode.BUILD;yield return Arena.Pausa(3f);Q44Expansion.Tick();
  p=Player.Instance.research;a.Prova(p.completedResearchIDs.Count(i=>i==Q44Expansion.First)==1&&p.completedResearchIDs.Count(i=>i==Q44Expansion.Second)==1&&Salas.Chao.gridWidth==200,"QA44 reload research and terrain","two IDs and real 200 grid");
  foreach(var e in expect){var room=Dungeon.Instance.objects.rooms.SingleOrDefault(r=>r!=null&&r.guid==e.guid);
   a.Prova(room!=null&&room.isBuilt&&room.buildPosition==e.buildPosition&&room.size==e.size,"QA44 reload native room GUID",e.buildPosition.ToString());if(room==null)continue;
   var s=room.GetComponent<SalaRip>();a.Prova(s!=null&&e.doors.All(q=>{var d0=s.D.Portas.FirstOrDefault(k=>s.Cel(k)==q.cell);var w=d0!=null?s.Parede(d0):null;return w!=null&&w.HasDoor()&&w.myDoor!=null&&w.myDoor.guid==q.guid&&Q26DoorOwnership.IsProtected(w.myDoor);}),"QA44 persisted exact doors","GUID+cell+ledger");
  }
 }
}}
