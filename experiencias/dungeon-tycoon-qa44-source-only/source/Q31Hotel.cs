// QA31 targeted geometry reconstruction from QA25's own diagnostic record.
// One fresh isolated attempt; not the historical full game state. Never delete or save.
using System;using System.Collections;using System.Collections.Generic;using System.IO;using System.Linq;
using UnityEngine;using HarmonyLib;using Newtonsoft.Json.Linq;
namespace RipMod {
using GridObjects=Pooling.GridObjects;
internal static class Q31Hotel {
 sealed class RoomSpec {public int Id,X,Y,W,H;public RoomSpec(int id,int x,int y,int w,int h){Id=id;X=x;Y=y;W=w;H=h;}}
 static readonly RoomSpec[] Previous={new RoomSpec(910005,18,9,5,5),new RoomSpec(910105,13,13,9,7),new RoomSpec(910012,0,19,21,5),new RoomSpec(910013,20,19,24,5),new RoomSpec(910007,0,8,5,12)};
 static JArray C(Vector2Int v)=>new JArray(v.x,v.y);
 static bool NativePreview(GridObject model,Vector2Int cell,int angle,out string detail){
  var grid=Salas.Chao;var pv=Dungeon.Instance.objects.preview;detail="";
  try{
   pv.SetPreview(model,false);var o=pv.previewObject;if(o==null||o.objectPrefab!=model){detail="no exact native preview";return false;}
   o.rotation=Quaternion.Euler(0,angle,0);
   var meth=AccessTools.Method(typeof(PreviewObject),"GetSizeOffset",new[]{typeof(Grid)});
   if(meth==null||meth.ReturnType!=typeof(Vector3)){detail="missing native offset";return false;}
   var offset=(Vector3)meth.Invoke(o,new object[]{grid});var origin=grid.GetWorldPosition(cell);
   var dx=grid.GetWorldPosition(cell+Vector2Int.right)-origin;var dz=grid.GetWorldPosition(cell+Vector2Int.up)-origin;var target=origin+(dx+dz)*.5f+offset;
   foreach(var hit in Physics.RaycastAll(target+Vector3.up*20f,Vector3.down,40f,Physics.DefaultRaycastLayers,QueryTriggerInteraction.Collide).OrderBy(h=>h.distance)){
    if(hit.collider==null||hit.collider.GetComponentInParent<Grid>()!=grid||hit.normal.y<.9f||grid.ToGridPosition(hit.point-offset)!=cell||o.position==cell)continue;
    grid.OnCursorOver(new GameEventData{Hit=hit});
    bool exact=o.position==cell&&Salas.Ang(o.rotation)==angle;detail="native real ray: exact="+exact+" valid="+o.isValid+" actual="+o.position+" angle="+Salas.Ang(o.rotation)+" tooltip="+(o.tooltipText??"");
    return exact&&o.isValid;
   }
   detail="UNTESTABLE: no genuine exact floor hit";return false;
  }finally{pv.ClearPreview(false);}
 }
 // Preserve the earlier deterministic order, but refuse to invent an extra room.
 static bool OriginalObjectPose(GridObject m,out Vector2Int p,out int ang){
  var g=Salas.Chao;p=default(Vector2Int);ang=0;
  foreach(var r in Dungeon.Instance.objects.rooms.ToList()){
   if(r==null)continue;
   if(m is Door){
    foreach(var cc in r.cells)foreach(var a in new[]{0,90,180,270}){
     var pos=cc.GetPosition();var oc=Preview.Position.GetOccupiedCells(pos,m.size,Quaternion.Euler(0,a,0),false).Item1;
     if(oc.Count==0||!oc.All(o=>g.IsInGrid(o)))continue;
     if(!oc.All(o=>{var w=g.GetCellFromGridPosition(o)?.cellObject as Wall;return w!=null&&!w.HasDoor()&&!w.IsCorner();}))continue;
     if(!Preview.Position.IsValidDoorPosition(g,pos,m.size.x,a))continue;
     p=pos;ang=a;return true;
    }
   }else{
    var cells=new HashSet<Vector2Int>(r.cells.Select(c=>c.GetPosition()));if(cells.Count==0)continue;
    var center=new Vector2((float)cells.Average(c=>c.x),(float)cells.Average(c=>c.y));
    foreach(var pos in cells.OrderBy(c=>((Vector2)c-center).sqrMagnitude))foreach(var a in new[]{0,90}){
     var oc=Preview.Position.GetOccupiedCells(pos,m.size,Quaternion.Euler(0,a,0),false).Item1;
     if(oc.Count>0&&oc.All(o=>cells.Contains(o)&&g.IsInGrid(o)&&Preview.Room.IsInsideRoom(g,o)&&g.GetCellFromGridPosition(o)?.cellObject==null)){
      p=pos;ang=a;return true;
     }
    }
   }
  }return false;
 }
 static GridObject Build(GridObject m,Vector2Int p,int angle){var g=Salas.Chao.BuildObject(m,p,Quaternion.Euler(0,angle,0),true);if(g!=null&&!Dungeon.Instance.objects.all.Contains(g))Dungeon.Instance.objects.AddObject(g,true);return g;}
 static JObject Cell(Vector2Int c){
  var grid=Salas.Chao;var cell=grid.GetCellFromGridPosition(c);var obj=cell?.cellObject;var w=obj as Wall;
  return new JObject{["cell"]=C(c),["inGrid"]=grid.IsInGrid(c),["roomIds"]=new JArray(cell==null?new int[0]:cell.GetRoomsCellIsIn().Where(r=>r!=null&&r.info!=null).Select(r=>r.info.id).ToArray()),["objectId"]=obj!=null&&obj.info!=null?obj.info.id:0,["wall"]=w!=null,["corner"]=w!=null&&w.IsCorner(),["doorId"]=w!=null&&w.HasDoor()&&w.myDoor!=null?w.myDoor.info.id:0,["adjacentWall"]=Preview.Position.IsAdjacentWall(grid,c)};
 }
 static void PreHotel(Arena a,SalaDados d,Vector2Int cell){
  var slots=new JArray();
  foreach(var p in d.Portas){
   var world=cell+Salas.Gira(d.CelLocal(p),0);var ang=SalaDados.AnguloFora(p.Lado);var groups=Preview.Position.GetDoorAdjacencies(world,1,ang);
   slots.Add(new JObject{["slot"]=d.Portas.IndexOf(p),["side"]=p.Lado,["worldCell"]=C(world),["slotCell"]=Cell(world),["nativeEligibleBeforeRoom"]=Preview.Position.IsValidDoorPosition(Salas.Chao,world,1,ang),
    ["adjacency"]=new JArray(new JArray(groups.Item1.Select(Cell)),new JArray(groups.Item2.Select(Cell)),new JArray(groups.Item3.Select(Cell)),new JArray(groups.Item4.Select(Cell)))});
  }
  a.Nota("QA31 before-hotel-neighborhood "+slots.ToString(Newtonsoft.Json.Formatting.None));
 }
 public static IEnumerator Run(Arena a){
  if(!Arena.Ativa||!Arena.SomenteConstrucao||(!Environment.GetCommandLineArgs().Contains("-ripQA31Hotel")&&!Environment.GetCommandLineArgs().Contains("-ripQA37Hotel"))||SavesIsolados.Pasta==null||!string.Equals(Path.GetFullPath(SavesIsolados.Pasta),Path.GetFullPath(Path.Combine(Arena.Pasta,"saves")),StringComparison.OrdinalIgnoreCase)||!Q34ArenaScope.Fresh(SavesIsolados.Pasta)){a.Prova(false,"QA31 fresh isolated arena","guard");yield break;}
  if(!a.Quiescencia(Game.Instance.heroes.Count(h=>h!=null),0,"QA31 geometry only"))yield break;
  Game.Instance.gameMode=Game.GameMode.BUILD;yield return Arena.Pausa(.4f);
  var initial=Dungeon.Instance.objects.rooms.Where(r=>r!=null).ToList();
  a.Nota("QA31 initial native rooms "+new JArray(initial.Select(r=>new JObject{["id"]=r.info.id,["size"]=C(r.size),["min"]=C(r.startPosition),["max"]=C(r.endPosition)})).ToString(Newtonsoft.Json.Formatting.None));
  if(initial.Count==0||initial[0].size!=new Vector2Int(10,10)){a.Prova(false,"QA31 initial fixture","recorded first room size differs; untestable");yield break;}
  a.Prova(true,"QA31 initial fixture","first room 10x10; original origin/count unrecorded");
  a.Nota("QA31 historical differences: initial room origin/count and 3 object angles absent; angles inferred by old deterministic first legal pose; previous deletion tests deliberately not replayed; prior native world state NOT exact.");
  foreach(var rec in new[]{new[]{910001,24,4},new[]{910002,20,1},new[]{930101,24,5}}){
   int id=rec[0];var expected=new Vector2Int(rec[1],rec[2]);
   if(!GridObjects.byID.TryGetValue(id,out var m)||m.size!=Vector2Int.one||!OriginalObjectPose(m,out var p,out var ang)||p!=expected){
    a.Prova(false,"QA31 original object "+id,"UNTESTABLE: deterministic old native eligibility or exact documented cell/size differs");yield break;
   }
   if(!NativePreview(m,p,ang,out var detail)){a.Prova(false,"QA31 original object preview "+id,detail);yield break;}
   var g=Build(m,p,ang);bool ok=g!=null&&g.isBuilt&&g.buildPosition==expected&&g.info.id==id;
   a.Prova(ok,"QA31 original object "+id,"exact recorded cell, inferred angle="+ang+"; "+detail);if(!ok)yield break;
   yield return Arena.Pausa(.6f);
  }
  foreach(var spec in Previous){
   var pos=new Vector2Int(spec.X,spec.Y);
   if(!Salas.PorId.TryGetValue(spec.Id,out var d)||!GridObjects.byID.TryGetValue(spec.Id,out var m)||!(m is Room)||m.size!=new Vector2Int(spec.W,spec.H)||!Salas.CabeSala(d,pos,0,!d.Encaixe)){
    a.Prova(false,"QA31 predecessor "+spec.Id,"UNTESTABLE: expected size/cell/geometry unavailable");yield break;
   }
   if(!NativePreview(m,pos,0,out var detail)){a.Prova(false,"QA31 predecessor preview "+spec.Id,detail);yield break;}
   var r=Build(m,pos,0) as Room;
   bool ok=r!=null&&r.isBuilt&&r.info.id==spec.Id&&r.buildPosition==pos&&Salas.Ang(r.GetRotation())==0;
   a.Prova(ok,"QA31 predecessor "+spec.Id,"exact prior recorded cell, size, zero rotation");if(!ok)yield break;
   yield return Arena.Pausa(3.5f);
  }
  var hotelPos=new Vector2Int(0,4);
  if(!Salas.PorId.TryGetValue(910008,out var hd)||!GridObjects.byID.TryGetValue(910008,out var hm)||!(hm is Room)||hm.size!=new Vector2Int(20,5)||hd.Portas.Count!=6){a.Prova(false,"QA31 hotel config","UNTESTABLE: exact historical configuration missing");yield break;}
  PreHotel(a,hd,hotelPos);
  if(Environment.GetCommandLineArgs().Contains("-ripQA37Hotel")){
   bool project=Q37Placement.Check(hd,hotelPos,0,out var why);
   a.Prova(!project,"QA37 projected blocked authored opening",why);
   bool validPreview=NativePreview(hm,hotelPos,0,out var observed);
   a.Prova(!validPreview&&observed.Contains("native real ray: exact=True valid=False"),"QA37 blocked historical location has red native preview",observed);
   a.Prova(!Dungeon.Instance.objects.rooms.Any(rr=>rr!=null&&rr.info.id==910008),"QA37 invalid hotel not constructed","no BuildObject issued for invalid location");
   a.Prova(Q34ArenaScope.OnlyExpectedLedger(SavesIsolados.Pasta),"QA37 no save","separate diagnostic");
   yield break;
  }
  if(!Salas.CabeSala(hd,hotelPos,0,true)){a.Prova(false,"QA31 historical hotel geometry","UNTESTABLE: exact historical location not geometrically eligible");yield break;}
  if(!NativePreview(hm,hotelPos,0,out var hotelDetail)){a.Prova(false,"QA31 historical hotel preview",hotelDetail);yield break;}
  a.Prova(true,"QA31 historical hotel preview",hotelDetail);
  var preexisting=new Dictionary<int,Door>();var guid=new Dictionary<int,Guid>();var preId=new Dictionary<int,int>();var moved=new Dictionary<int,int>();
  foreach(var s in hd.Portas){
   int i=hd.Portas.IndexOf(s);var p=hotelPos+Salas.Gira(hd.CelLocal(s),0);var w=Salas.Chao.GetCellFromGridPosition(p)?.cellObject as Wall;
   if(w!=null&&w.HasDoor()&&w.myDoor!=null){preexisting[i]=w.myDoor;guid[i]=w.myDoor.guid;preId[i]=w.myDoor.info.id;moved[i]=w.myDoor.MovedTimes;}
  }
  var hotel=Build(hm,hotelPos,0) as Room;var owner=hotel==null?null:hotel.GetComponent<SalaRip>();
  if(owner==null||owner.id!=910008||!hotel.isBuilt||hotel.buildPosition!=hotelPos||Salas.Ang(hotel.GetRotation())!=0){a.Prova(false,"QA31 historical hotel build","native build mismatch");yield break;}
  a.Prova(true,"QA31 historical hotel build","exact recorded hotel coordinate and zero rotation");
  a.Prova(hd.Portas.Select(owner.Cel).Distinct().Count()==6,"QA31 six unique intended cells","hotel geometry");
  Q30Hotel.Snapshot(a,owner,"historical-geometry-only","0s");yield return Arena.Pausa(.5f);Q30Hotel.Snapshot(a,owner,"historical-geometry-only","0.5s");yield return Arena.Pausa(.7f);Q30Hotel.Snapshot(a,owner,"historical-geometry-only","1.2s");yield return Arena.Pausa(2.3f);Q30Hotel.Snapshot(a,owner,"historical-geometry-only","3.5s");
  var actual=new HashSet<Door>();int accepted=0;
  foreach(var p in hd.Portas){
   int i=hd.Portas.IndexOf(p);var w=owner.Parede(p);var door=w!=null&&w.HasDoor()?w.myDoor:null;
   bool exact=door!=null&&door.isBuilt&&door.buildPosition==owner.Cel(p)&&actual.Add(door);
   bool ok=preexisting.TryGetValue(i,out var old)?exact&&door==old&&door.guid==guid[i]&&door.info.id==preId[i]&&door.MovedTimes==moved[i]:exact&&door.info.id==hd.IdPorta&&Q26DoorOwnership.IsProtected(door);
   a.Prova(ok,"QA31 hotel slot "+i,preexisting.ContainsKey(i)?"preexisting exact retained":"actual owned helper");
   if(ok)accepted++;
  }
  a.Prova(actual.Count==6&&accepted==6,"QA31 historical-context six distinct doors","actual="+actual.Count+" accepted="+accepted+"; geometry-only reconstruction, not exact historical state");
  a.Prova(Q34ArenaScope.OnlyExpectedLedger(SavesIsolados.Pasta),"QA31 no save","only authorized fresh arena fixtures");
 }
}
}
