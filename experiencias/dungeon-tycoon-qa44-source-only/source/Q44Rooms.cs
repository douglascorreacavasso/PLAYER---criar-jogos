using System;using System.Collections;using System.Collections.Generic;using System.Linq;using UnityEngine;
namespace RipMod {
internal static class Q44Rooms{
 internal static IEnumerable<Q38Preview.Pose> Poses(SalaDados d){
  var g=Salas.Chao;var walls=new HashSet<Vector2Int>();
  foreach(var r in Dungeon.Instance.objects.rooms.Where(r=>r!=null&&r.isBuilt)){
   for(int x=r.startPosition.x;x<=r.endPosition.x;x++){walls.Add(new Vector2Int(x,r.startPosition.y));walls.Add(new Vector2Int(x,r.endPosition.y));}
   for(int y=r.startPosition.y;y<=r.endPosition.y;y++){walls.Add(new Vector2Int(r.startPosition.x,y));walls.Add(new Vector2Int(r.endPosition.x,y));}
  }
  var unique=new HashSet<string>();var cand=new List<Q38Preview.Pose>();
  foreach(var a in new[]{0,90,180,270})foreach(var q in d.Portas)foreach(var cell in walls.OrderBy(x=>x.x).ThenBy(x=>x.y)){
   if(!g.IsInGrid(cell)||!(g.GetCellFromGridPosition(cell)?.cellObject is Wall wall)||wall.HasDoor())continue;
   var p=cell-Salas.Gira(d.CelLocal(q),a);var hi=d.Tamanho-Vector2Int.one;
   if(new[]{Vector2Int.zero,new Vector2Int(hi.x,0),new Vector2Int(0,hi.y),hi}.Any(v=>!g.IsInGrid(p+Salas.Gira(v,a))))continue;
   if(!unique.Add(p.x+":"+p.y+":"+a))continue;
   if(Salas.PortaEncaixa(d,p,a))cand.Add(new Q38Preview.Pose{Cell=p,Angle=a});
  }
  // Bounded search: all native wall anchors first, no full-terrain giant allocation.
  foreach(var q in cand.Take(350))if(Salas.CabeSala(d,q.Cell,q.Angle,false))yield return q;
 }
 internal static Room Build(SalaDados d,GridObject model,out string note,Func<Q38Preview.Pose,bool> filter=null){
  var g=Salas.Chao;var pv=Dungeon.Instance.objects.preview;note="no legal shared wall pose";
  foreach(var p in Poses(d).Where(q=>filter==null||filter(q)).Take(12)){
   bool ok=false;
   try{
    pv.SetPreview(model,false);var o=pv.previewObject;if(o==null||o.objectPrefab!=model)continue;o.rotation=Quaternion.Euler(0,p.Angle,0);
    if(o.position==p.Cell){
     bool moved=false;foreach(var step in new[]{Vector2Int.right,Vector2Int.left,Vector2Int.up,Vector2Int.down})if(g.IsInGrid(p.Cell+step)&&Q38Preview.Ray(g,o,p.Cell+step,out var shift)){g.OnCursorOver(new GameEventData{Hit=shift});if(o.position!=p.Cell){moved=true;break;}}if(!moved)continue;
    }
    if(!Q38Preview.Ray(g,o,p.Cell,out var hit))continue;g.OnCursorOver(new GameEventData{Hit=hit});
    ok=o.position==p.Cell&&Salas.Ang(o.rotation)==p.Angle&&o.isValid&&Q37Placement.Check(d,p.Cell,p.Angle,out _);
    note="ray native valid="+ok+" pos="+p.Cell+" angle="+p.Angle;
   }finally{pv.ClearPreview(false);}
   if(!ok)continue;
   var room=g.BuildObject(model,p.Cell,Quaternion.Euler(0,p.Angle,0),true) as Room;
   if(room!=null&&!Dungeon.Instance.objects.all.Contains(room))Dungeon.Instance.objects.AddObject(room,true);
   return room;
  }return null;
 }
 public static IEnumerator Run(Arena a){
  if(!Arena.Ativa||!Arena.SomenteConstrucao||!Q34ArenaScope.Fresh(SavesIsolados.Pasta)){a.Prova(false,"QA44 room scope","fresh guard");yield break;}
  if(!a.Quiescencia(Game.Instance.heroes.Count(h=>h!=null),0,"QA44 room construction only"))yield break;
  var g=Salas.Chao;var p=Player.Instance.research;Game.Instance.gameMode=Game.GameMode.BUILD;yield return Arena.Pausa(.65f);
  if(g.gridWidth!=100&&!Q44Expansion.Apply(100)){a.Prova(false,"QA44 room first expansion",Q44Expansion.Failure);yield break;}
  Game.Instance.gameMode=Game.GameMode.BUILD;yield return Arena.Pausa(.4f);
  var ids=new[]{910014,910016,910120,910121,910122,910123,910124,910125};
  foreach(int id in ids){
   var m=Pooling.GridObjects.byID.TryGetValue(id,out var gridObject)?gridObject:null;
   a.Prova(m is Room&&m.info.price==2&&m.info.unlocked&&p.unlockedGridObjectIDs.Contains(id),"QA44 native store/2 coins "+id,m!=null?$"{m.size}; {m.info.price}":"absent");
  }
  var mode=Environment.GetCommandLineArgs();
  if(mode.Contains("-ripQA44Hall200")||mode.Contains("-ripQA44HallConnector")||mode.Contains("-ripQA44Modules200")){
   var node=Pooling.ResearchNodes.byID[Q44Expansion.Second];p.ActivateResearch(node);p.researchVisitors.x=p.researchVisitors.y;p.ValidateResearch();yield return Arena.Pausa(.8f);
   bool enlarged=g.gridWidth==200||Q44Expansion.Apply(200);a.Prova(enlarged,"QA44 stage two room fixture",Q44Expansion.Failure);if(!enlarged)yield break;
  }
  if(mode.Contains("-ripQA44HallConnector")){
   var hall=Salas.PorId[910014];var tech=Salas.PorId[910016];var model=Pooling.GridObjects.byID[910016];
   for(int i=0;i<3&&!Poses(hall).Any();i++){
    var connector=Build(tech,model,out var reason);a.Prova(connector!=null&&connector.isBuilt,"QA44 native connector "+i,reason);if(connector==null)break;
    yield return Arena.Pausa(4f);
   }
   a.Nota("QA44 lawful hall poses "+Poses(hall).Take(12).Count());
  }
  int[] toBuild=mode.Contains("-ripQA44Hall")||mode.Contains("-ripQA44Hall200")||mode.Contains("-ripQA44HallConnector")?new[]{910014}:mode.Contains("-ripQA44Tech")?new[]{910016}:mode.Contains("-ripQA44LastModule")?new[]{910125}:new[]{910120,910121,910122,910123,910124,910125};
  foreach(int id in toBuild){
   var model=Pooling.GridObjects.byID[id];var d=Salas.PorId[id];var room=Build(d,model,out var detail);
   a.Prova(room!=null&&room.isBuilt,"QA44 native build "+id,detail);if(room==null)continue;
   yield return Arena.Pausa(4f);var s=room.GetComponent<SalaRip>();int doors=s?.D.Portas.Count(q=>{var w=s.Parede(q);return w!=null&&w.HasDoor()&&w.myDoor!=null&&w.myDoor.isBuilt&&w.myDoor.buildPosition==s.Cel(q)&&Q26DoorOwnership.IsProtected(w.myDoor);})??0;
   a.Prova(s!=null&&doors==d.Portas.Count,"QA44 exact native doors "+id,doors+"/"+d.Portas.Count);
  }
  a.Prova(Q34ArenaScope.OnlyExpectedLedger(SavesIsolados.Pasta),"QA44 no uncontrolled save","fresh synthetic scope");
 }
}}
