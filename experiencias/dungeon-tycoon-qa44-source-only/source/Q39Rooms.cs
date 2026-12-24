// QA39 diagnostic: separately authorised fresh arena; no save and never force native placement.
using System;using System.Collections;using System.Collections.Generic;using System.IO;using System.Linq;using HarmonyLib;using UnityEngine;
namespace RipMod {
using GridObjects=Pooling.GridObjects;
internal static class Q39Rooms {
 internal static Room Create(SalaDados d,GridObject model,out string detail){
  var pose=Q38Preview.Find(d,true);detail="no independently eligible shared pose";if(pose==null)return null;
  var pv=Dungeon.Instance.objects.preview;var g=Salas.Chao;bool eligible=false;
  try{
   pv.SetPreview(model,false);var o=pv.previewObject;if(o==null||o.objectPrefab!=model){detail="preview absent";return null;}
   o.rotation=Quaternion.Euler(0,pose.Angle,0);
   if(o.position==pose.Cell){bool moved=false;foreach(var shift in new[]{Vector2Int.right,Vector2Int.left,Vector2Int.up,Vector2Int.down}){
    var other=pose.Cell+shift;if(!g.IsInGrid(other)||!Q38Preview.Ray(g,o,other,out var h))continue;g.OnCursorOver(new GameEventData{Hit=h});if(o.position!=pose.Cell){moved=true;break;}}
    if(!moved){detail="no distinct real floor event";return null;}
   }
   if(!Q38Preview.Ray(g,o,pose.Cell,out var hit)){detail="no exact native floor hit";return null;}
   g.OnCursorOver(new GameEventData{Hit=hit});eligible=o.position==pose.Cell&&Salas.Ang(o.rotation)==pose.Angle&&o.isValid;
   detail="native ray exact="+(o.position==pose.Cell&&Salas.Ang(o.rotation)==pose.Angle)+" valid="+o.isValid+" cell="+pose.Cell+" angle="+pose.Angle;
  }finally{pv.ClearPreview(false);}
  if(!eligible||!Q37Placement.Check(d,pose.Cell,pose.Angle,out _))return null;
  var room=g.BuildObject(model,pose.Cell,Quaternion.Euler(0,pose.Angle,0),true) as Room;
  if(room!=null&&!Dungeon.Instance.objects.all.Contains(room))Dungeon.Instance.objects.AddObject(room,true);
  return room;
 }
 public static IEnumerator Run(Arena a){
  var args=Environment.GetCommandLineArgs();bool classic=args.Contains("-ripQA39CatalogClassic");
  if(!Arena.Ativa||!Arena.SomenteConstrucao||!(classic||args.Contains("-ripQA39DeleteAll")||args.Contains("-ripQA44Regression"))||SavesIsolados.Pasta==null||!string.Equals(Path.GetFullPath(SavesIsolados.Pasta),Path.GetFullPath(Path.Combine(Arena.Pasta,"saves")),StringComparison.OrdinalIgnoreCase)||!Q34ArenaScope.Fresh(SavesIsolados.Pasta)){a.Prova(false,"QA39 fresh arena","guard");yield break;}
  if(!a.Quiescencia(Game.Instance.heroes.Count(h=>h!=null),0,"QA39 room construction only"))yield break;
  Game.Instance.gameMode=Game.GameMode.BUILD;yield return Arena.Pausa(.4f);
  if(args.Contains("-ripQA44Regression")){var g=Salas.Chao;bool expanded=g.gridWidth==100||Q44Expansion.Apply(100);a.Prova(expanded,"QA44 regression area",Q44Expansion.Failure);if(!expanded)yield break;}
  if(classic){
   var g=Salas.Chao;a.Nota("QA39 native terrain "+g.gridWidth+"x"+g.gridHeight);
   foreach(int id in new[]{910014,910016}){
    if(!GridObjects.byID.TryGetValue(id,out var m)||!(m is Room)){a.Prova(false,"QA39 oversized config "+id,"model absent");continue;}
    bool fits=(m.size.x<=g.gridWidth&&m.size.y<=g.gridHeight)||(m.size.y<=g.gridWidth&&m.size.x<=g.gridHeight);
    a.Prova(!fits,"QA39 oversized legitimate geometry "+id,"native grid "+g.gridWidth+"x"+g.gridHeight+" footprint "+m.size+"; no rotated fit; no resizing or placement attempted");
   }
  }
  foreach(int id in classic?new[]{910015}:new[]{910005,910105,910013,910007,910008,910009,910010}){
   if(!Salas.PorId.TryGetValue(id,out var d)||!GridObjects.byID.TryGetValue(id,out var model)||!(model is Room)){a.Prova(false,"QA39 config "+id,"UNTESTABLE: exact model absent");continue;}
   var room=Create(d,model,out var detail);a.Prova(room!=null&&room.isBuilt,"QA39 native room "+id,detail);if(room==null)continue;
   yield return Arena.Pausa(3.5f);var owner=room.GetComponent<SalaRip>();if(owner==null){a.Prova(false,"QA39 native owner "+id,"component absent");continue;}
   var actual=new HashSet<Door>();int accepted=0;foreach(var slot in d.Portas){var w=owner.Parede(slot);var door=w!=null&&w.HasDoor()?w.myDoor:null;if(door!=null&&door.isBuilt&&door.buildPosition==owner.Cel(slot)&&actual.Add(door))accepted++;}
   a.Prova(accepted==d.Portas.Count,"QA39 all distinct attached "+id,"actual="+accepted+" expected="+d.Portas.Count);
   if(classic)continue;
   var p=d.Portas.FirstOrDefault(q=>{var w=owner.Parede(q);return w!=null&&w.HasDoor()&&w.myDoor!=null&&w.myDoor.buildPosition==owner.Cel(q)&&Q26DoorOwnership.IsProtected(w.myDoor);});
   if(p==null){a.Prova(false,"QA39 exact protected delete "+id,"UNTESTABLE: no proven exact helper");continue;}
   var wall=owner.Parede(p);var chosen=wall.myDoor;var guid=chosen.guid;var cell=owner.Cel(p);
   var ui=UnityEngine.Object.FindFirstObjectByType<GridObjectActions>(FindObjectsInactive.Include);if(ui==null){a.Prova(false,"QA39 exact protected delete "+id,"UNTESTABLE: action UI absent");continue;}
   Traverse.Create(ui).Field("selectedGameObject").SetValue(chosen);ui.OnClickDelete();yield return Arena.Pausa(.3f);
   var post=owner.Parede(p);bool ok=Q35DoorProof.ExactProtected(chosen!=null,post!=null&&post.HasDoor()&&post.myDoor==chosen,chosen!=null&&chosen.guid==guid,chosen!=null&&chosen.buildPosition==cell,chosen!=null&&Q26DoorOwnership.IsProtected(chosen));
   a.Prova(ok,"QA39 exact protected delete "+id,"native action; same ref GUID cell and ledger");
   if(!ok){a.Nota("QA39 stop after destructive failure; remaining fixtures not run");yield break;}
  }
  a.Prova(Q34ArenaScope.OnlyExpectedLedger(SavesIsolados.Pasta),"QA39 no save","only candidate ledger allowed");
 }
}}
