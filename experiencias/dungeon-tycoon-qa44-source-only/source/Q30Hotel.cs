// QA30 hotel-only diagnostic. No production behavior changes; traces existing helper creation.
using System; using System.Collections; using System.Collections.Generic; using System.IO; using System.Linq;
using UnityEngine; using HarmonyLib; using Newtonsoft.Json.Linq;
namespace RipMod {
using GridObjects=Pooling.GridObjects;
internal static class Q30Hotel {
 internal static bool Enabled=>Arena.Ativa&&Arena.SomenteConstrucao&&(Environment.GetCommandLineArgs().Contains("-ripQA30Hotel")||Environment.GetCommandLineArgs().Contains("-ripQA31Hotel")||Environment.GetCommandLineArgs().Contains("-ripQA35OrdinaryDelete"));
 static readonly List<JObject> attempts=new List<JObject>();
 static JArray C(Vector2Int p)=>new JArray(p.x,p.y);
 static string Id(GridObject g)=>g==null?"":g.guid.ToString("D");
 static bool Marked(SalaRip o,PortaSala p){var f=AccessTools.Field(typeof(SalaRip),"portasProntas");var set=f?.GetValue(o) as HashSet<PortaSala>;return set!=null&&set.Contains(p);}
 static JArray Group(Grid g,IEnumerable<Vector2Int> cells){return new JArray(cells.Select(c=>new JObject{["cell"]=C(c),["inGrid"]=g.IsInGrid(c),["adjacentWall"]=Preview.Position.IsAdjacentWall(g,c)}));}
 static JObject Slot(SalaRip o,PortaSala p){
  var cell=o.Cel(p);var q=o.Fora(p);int ang=Salas.Ang(q);var grid=Salas.Chao;var w=o.Parede(p);var door=w!=null&&w.HasDoor()?w.myDoor:null;
  var groups=Preview.Position.GetDoorAdjacencies(cell,1,ang);
  return new JObject{["ownerGuid"]=Id(o.Sala),["slot"]=o.D.Portas.IndexOf(p),["side"]=p.Lado,["ownOpening"]=p.Propria,["localCell"]=C(o.D.CelLocal(p)),["worldCell"]=C(cell),["angle"]=ang,
   ["markedReady"]=Marked(o,p),["wallExists"]=w!=null,["wallCorner"]=w!=null&&w.IsCorner(),["hasDoor"]=door!=null,["doorGuid"]=Id(door),["doorId"]=door!=null?door.info.id:0,["doorBuilt"]=door!=null&&door.isBuilt,
   ["attachedAtCell"]=door!=null&&door.buildPosition==cell,["helperIdentity"]=door!=null&&door.info.id==o.D.IdPorta,["ownershipProtected"]=door!=null&&Q26DoorOwnership.IsProtected(door),["nativeValid"]=Preview.Position.IsValidDoorPosition(grid,cell,1,ang),
   ["adjacency"]=new JArray(Group(grid,groups.Item1),Group(grid,groups.Item2),Group(grid,groups.Item3),Group(grid,groups.Item4))};
 }
 internal static void Creation(SalaRip o,int gid,Vector2Int cell,Quaternion rot,string phase,GridObject result){
  if(!Enabled||o==null||o.id!=910008||o.D==null||gid!=o.D.IdPorta||attempts.Count>=128)return;
  try{
   var matches=o.D.Portas.Where(p=>o.Cel(p)==cell).ToList();
   var e=new JObject{["phase"]=phase,["time"]=Time.realtimeSinceStartup,["ownerGuid"]=Id(o.Sala),["cell"]=C(cell),["angle"]=Salas.Ang(rot),["slotMatches"]=matches.Count,["resultGuid"]=Id(result),["resultDoor"]=result is Door,["resultBuilt"]=result!=null&&result.isBuilt};
   if(matches.Count==1)e["slotState"]=Slot(o,matches[0]);
   attempts.Add(e);
  }catch(Exception e){attempts.Add(new JObject{["phase"]="trace-error",["kind"]=e.GetType().Name});}
 }
 static void Flush(Arena a){foreach(var e in attempts)a.Nota("QA30 attempt "+e.ToString(Newtonsoft.Json.Formatting.None));attempts.Clear();}
 sealed class Fixture {public Vector2Int Cell;public int Angle;public PortaSala OrdinarySlot;public Door Existing;public bool CanCreate;}
 static Vector2Int SlotCell(SalaDados d,PortaSala slot,Vector2Int p,int a)=>p+Salas.Gira(d.CelLocal(slot),a);
 static int SlotAngle(PortaSala slot,int a)=>(SalaDados.AnguloFora(slot.Lado)+a)%360;
 static Fixture Find(SalaDados d,int a,bool control){
  var grid=Salas.Chao;var ordinary=Salas.PortaNormal();if(ordinary==null||ordinary.size.x!=1||ordinary.size.y!=1)return null;
  // Search geometry and independently valid native ordinary fixture only, never post-hoc select by hotel creation count.
  for(int x=0;x<grid.gridWidth;x++)for(int y=0;y<grid.gridHeight;y++){
   var p=new Vector2Int(x,y);if(p==Vector2Int.zero||!Salas.CabeSala(d,p,a,false))continue;
   if(!control)return new Fixture{Cell=p,Angle=a};
   foreach(var slot in d.Portas){
    var c=SlotCell(d,slot,p,a);var w=grid.GetCellFromGridPosition(c)?.cellObject as Wall;
    if(w==null||w.IsCorner())continue;
    if(w.HasDoor()){
     var n=w.myDoor;if(n!=null&&n.isBuilt&&n.info.id==ordinary.info.id)return new Fixture{Cell=p,Angle=a,OrdinarySlot=slot,Existing=n};
    }else if(Preview.Position.IsValidDoorPosition(grid,c,ordinary.size.x,SlotAngle(slot,a)))
     return new Fixture{Cell=p,Angle=a,OrdinarySlot=slot,CanCreate=true};
   }
  }return null;
 }
 static bool RealPreview(GridObject model,Fixture f,out string detail){
  detail="";var pv=Dungeon.Instance.objects.preview;var grid=Salas.Chao;
  try{
   pv.SetPreview(model,false);var o=pv.previewObject;if(o==null||o.objectPrefab!=model){detail="no exact native preview";return false;}
   o.rotation=Quaternion.Euler(0,f.Angle,0);var meth=AccessTools.Method(typeof(PreviewObject),"GetSizeOffset",new[]{typeof(Grid)});
   if(meth==null||meth.ReturnType!=typeof(Vector3)){detail="no native offset contract";return false;}
   var offset=(Vector3)meth.Invoke(o,new object[]{grid});var origin=grid.GetWorldPosition(f.Cell);
   var dx=grid.GetWorldPosition(f.Cell+Vector2Int.right)-origin;var dz=grid.GetWorldPosition(f.Cell+Vector2Int.up)-origin;var target=origin+(dx+dz)*.5f+offset;
   foreach(var hit in Physics.RaycastAll(target+Vector3.up*20f,Vector3.down,40f,Physics.DefaultRaycastLayers,QueryTriggerInteraction.Collide).OrderBy(h=>h.distance)){
    if(hit.collider==null||hit.collider.GetComponentInParent<Grid>()!=grid||hit.normal.y<.9f||grid.ToGridPosition(hit.point-offset)!=f.Cell||o.position==f.Cell)continue;
    grid.OnCursorOver(new GameEventData{Hit=hit});
    bool exact=o.position==f.Cell&&Salas.Ang(o.rotation)==f.Angle;detail="actual native hit; exact="+exact+" valid="+o.isValid+" tooltip="+(o.tooltipText??"");
    return exact&&o.isValid;
   }
   detail="UNTESTABLE: no genuine floor hit";return false;
  }finally{pv.ClearPreview(false);}
 }
 internal static void Snapshot(Arena a,SalaRip o,string context,string phase){
  var slots=o.D.Portas.Select(p=>Slot(o,p)).ToList();
  a.Nota("QA30 "+context+" "+phase+" "+new JObject{["time"]=Time.realtimeSinceStartup,["slots"]=new JArray(slots)}.ToString(Newtonsoft.Json.Formatting.None));
  Flush(a);
 }
 static IEnumerator Context(Arena a,SalaDados d,GridObject model,int ang,bool ordinaryControl){
  string label=ordinaryControl?"ordinary-control":"no-ordinary-control";var f=Find(d,ang,ordinaryControl);
  if(f==null){a.Prova(false,"QA30 "+label+" fixture","UNTESTABLE: no legal geometric context");yield break;}
  var grid=Salas.Chao;string detail;
  if(!RealPreview(model,f,out detail)){a.Prova(false,"QA30 "+label+" preview",detail);yield break;}
  a.Prova(true,"QA30 "+label+" preview",detail+" cell="+f.Cell+" angle="+f.Angle);
  Door existing=f.Existing;Wall priorWall=null;
  if(ordinaryControl){
   var c=SlotCell(d,f.OrdinarySlot,f.Cell,f.Angle);priorWall=grid.GetCellFromGridPosition(c)?.cellObject as Wall;
   if(f.CanCreate&&priorWall!=null&&!priorWall.HasDoor()){
    var ordinary=Salas.PortaNormal();
    existing=grid.BuildObject(ordinary,c,Quaternion.Euler(0,SlotAngle(f.OrdinarySlot,f.Angle),0),false) as Door;
    if(existing!=null&&!Dungeon.Instance.objects.all.Contains(existing))Dungeon.Instance.objects.AddObject(existing,true);
    yield return Arena.Pausa(.5f);
   }
   if(existing==null||existing.info.id!=Salas.PortaNormal().info.id||priorWall==null||!priorWall.HasDoor()||priorWall.myDoor!=existing||!existing.isBuilt){a.Prova(false,"QA30 ordinary fixture","UNTESTABLE: actual ordinary door not attached");yield break;}
   bool ordinaryUnowned=!Q26DoorOwnership.IsProtected(existing);a.Prova(ordinaryUnowned,"QA30 ordinary fixture","ordinary exact live ref, no ownership");if(!ordinaryUnowned)yield break;
   if(!RealPreview(model,f,out detail)){a.Prova(false,"QA30 ordinary post-fixture preview",detail);yield break;}
   a.Prova(true,"QA30 ordinary post-fixture preview",detail);
  }
  var preexisting=new Dictionary<int,Door>();var preGuid=new Dictionary<int,Guid>();var preId=new Dictionary<int,int>();var preMoved=new Dictionary<int,int>();
  for(int i=0;i<d.Portas.Count;i++){var w=grid.GetCellFromGridPosition(SlotCell(d,d.Portas[i],f.Cell,f.Angle))?.cellObject as Wall;if(w!=null&&w.HasDoor()&&w.myDoor!=null){preexisting[i]=w.myDoor;preGuid[i]=w.myDoor.guid;preId[i]=w.myDoor.info.id;preMoved[i]=w.myDoor.MovedTimes;}}
  a.Nota("QA30 "+label+" preexisting "+new JObject{["count"]=preexisting.Count,["ordinaryControl"]=ordinaryControl,["slots"]=new JArray(preexisting.Select(kv=>new JObject{["slot"]=kv.Key,["doorGuid"]=Id(kv.Value),["doorId"]=preId[kv.Key],["movedTimes"]=preMoved[kv.Key]}))}.ToString(Newtonsoft.Json.Formatting.None));
  var r=grid.BuildObject(model,f.Cell,Quaternion.Euler(0,f.Angle,0),true) as Room;
  if(r==null){a.Prova(false,"QA30 "+label+" build","native BuildObject returned null");yield break;}
  if(!Dungeon.Instance.objects.all.Contains(r))Dungeon.Instance.objects.AddObject(r,true);
  var o=r.GetComponent<SalaRip>();
  if(o==null||o.id!=d.Id||!r.isBuilt){a.Prova(false,"QA30 "+label+" room identity","wrong native build");yield break;}
  a.Prova(true,"QA30 "+label+" room identity","actual registered hotel");
  a.Prova(d.Portas.Count==6&&d.Portas.Select(o.Cel).Distinct().Count()==6,"QA30 "+label+" six unique expected cells","authored slots, not inferred");
  Snapshot(a,o,label,"0s");yield return Arena.Pausa(.5f);Snapshot(a,o,label,"0.5s");yield return Arena.Pausa(.7f);Snapshot(a,o,label,"1.2s");yield return Arena.Pausa(2.3f);Snapshot(a,o,label,"3.5s");
  var actual=new HashSet<Door>();int owned=0,oldKept=0;
  for(int i=0;i<d.Portas.Count;i++){
   var p=d.Portas[i];var w=o.Parede(p);var door=w!=null&&w.HasDoor()?w.myDoor:null;
   bool exact=door!=null&&door.isBuilt&&door.buildPosition==o.Cel(p)&&actual.Add(door);
   if(preexisting.TryGetValue(i,out var old)){
    bool same=exact&&door==old&&door.guid==preGuid[i]&&door.info.id==preId[i]&&door.MovedTimes==preMoved[i];
    a.Prova(same,"QA30 "+label+" slot "+i+" preexisting preserved","exact GUID/ref/cell, not overwritten");
    if(same)oldKept++;
    if(ordinaryControl&&old==existing)a.Prova(same&&!Q26DoorOwnership.IsProtected(door),"QA30 ordinary control remains ordinary","same native door, not claimed");
   }else{
    bool helper=exact&&door.info.id==d.IdPorta&&Q26DoorOwnership.IsProtected(door);
    a.Prova(helper,"QA30 "+label+" slot "+i+" owned helper","actual distinct attached ref and existing QA26 ledger");
    if(helper)owned++;
   }
  }
  a.Prova(actual.Count==6&&oldKept+owned==6,"QA30 "+label+" six distinct actual doors","distinct="+actual.Count+" old="+oldKept+" owned="+owned);
  if(ordinaryControl&&Environment.GetCommandLineArgs().Contains("-ripQA35OrdinaryDelete")){
   var slot=f.OrdinarySlot;var w=slot!=null?o.Parede(slot):null;
   var normal=Salas.PortaNormal();bool exact=slot!=null&&existing!=null&&normal!=null&&existing.info.id==normal.info.id&&existing.isBuilt&&existing.buildPosition==o.Cel(slot)&&w!=null&&w.HasDoor()&&w.myDoor==existing&&existing.guid!=Guid.Empty&&Dungeon.Instance.objects.all.Count(x=>x!=null&&x.guid==existing.guid)==1&&!Q26DoorOwnership.IsProtected(existing);
   if(!exact){a.Prova(false,"QA35 ordinary delete","UNTESTABLE: exact unowned ordinary fixture absent");yield break;}
   var ui=UnityEngine.Object.FindFirstObjectByType<GridObjectActions>(FindObjectsInactive.Include);if(ui==null){a.Prova(false,"QA35 ordinary delete","UNTESTABLE: native action unavailable");yield break;}
   var guid=existing.guid;Traverse.Create(ui).Field("selectedGameObject").SetValue(existing);ui.OnClickDelete();yield return Arena.Pausa(.3f);
   var after=o.Parede(slot);bool remains=after!=null&&after.HasDoor()&&after.myDoor!=null&&after.myDoor.guid==guid;
   bool global=Dungeon.Instance.objects.all.Any(x=>x!=null&&x.guid==guid);
   a.Prova(!remains&&!global,"QA35 ordinary delete","exact ordinary GUID absent from wall and native objects; separate disposable fixture");
  }
 }
 public static IEnumerator Run(Arena a){
  if(!Enabled||SavesIsolados.Pasta==null||!string.Equals(Path.GetFullPath(SavesIsolados.Pasta),Path.GetFullPath(Path.Combine(Arena.Pasta,"saves")),StringComparison.OrdinalIgnoreCase)||!Q34ArenaScope.Fresh(SavesIsolados.Pasta)){a.Prova(false,"QA30 isolated arena","guard");yield break;}
  if(!a.Quiescencia(Game.Instance.heroes.Count(h=>h!=null),0,"QA30 hotel-only"))yield break;
  Game.Instance.gameMode=Game.GameMode.BUILD;yield return Arena.Pausa(.4f);attempts.Clear();
  if(!Salas.PorId.TryGetValue(910008,out var d)||!GridObjects.byID.TryGetValue(910008,out var m)||!(m is Room)||d.Encaixe||!d.Fixas||d.Composto||d.Portas.Count!=6){a.Prova(false,"QA30 exact hotel config","mismatch");yield break;}
  if(!Environment.GetCommandLineArgs().Contains("-ripQA35OrdinaryDelete"))yield return Context(a,d,m,0,false);
  yield return Context(a,d,m,90,true);
  Flush(a);a.Prova(Q34ArenaScope.OnlyExpectedLedger(SavesIsolados.Pasta),"QA30 no save","fresh arena remains empty (ledger subdir allowed)");
 }
}
// Observe actual original private helper method; no return/arguments altered.
[HarmonyPatch(typeof(SalaRip),"Erguer")]
internal static class P_Q30CreationTrace {
 static void Prefix(SalaRip __instance,int gid,Vector2Int c,Quaternion q){Q30Hotel.Creation(__instance,gid,c,q,"before",null);}
 static void Postfix(SalaRip __instance,int gid,Vector2Int c,Quaternion q,GridObject __result){Q30Hotel.Creation(__instance,gid,c,q,"after",__result);}
}
}
