// QA29: real native cursor event through a physics floor hit only.
// Compare the narrow authored highlight patch with unchanged ordinary native room.
using System; using System.Collections; using System.Collections.Generic; using System.IO; using System.Linq;
using UnityEngine; using HarmonyLib; using Newtonsoft.Json.Linq;
namespace RipMod {
using GridObjects=Pooling.GridObjects;
internal static class Q29Preview {
 sealed class Pose {public Vector2Int Cell;public int Angle;public string Label;public bool Expected;}
 sealed class Shape {public GridObject Model;public SalaDados Data;public string Id;}
 sealed class Eligibility {public bool InBounds,Free,InteriorClear,DoorMatch;public int Shared;public Vector2Int Min,Max;}
 static int[] angles={0,90,180,270};
 static Eligibility Classify(Shape s,Vector2Int p,int a){
  var g=Salas.Chao;var o=Preview.Position.GetOccupiedCells(p,s.Model.size,Quaternion.Euler(0,a,0));var e=new Eligibility{InBounds=o.Item1.Count>0,Free=true,InteriorClear=true,Min=o.Item2,Max=o.Item3};
  foreach(var c in o.Item1){
   if(!g.IsInGrid(c)||g.GetCellFromGridPosition(c)==null){e.InBounds=false;e.Free=false;continue;}
   var cell=g.GetCellFromGridPosition(c);int n=cell.GetRoomsCellIsIn().Count;
   bool border=c.x==o.Item2.x||c.x==o.Item3.x||c.y==o.Item2.y||c.y==o.Item3.y;
   if(n!=0||cell.cellObject!=null)e.Free=false;
   if(!border&&n!=0)e.InteriorClear=false;
   if(border&&Preview.Room.IsPartOfAnotherRoomPerimeter(g,c))e.Shared++;
  }
  e.DoorMatch=e.InBounds&&s.Data!=null&&Salas.PortaEncaixa(s.Data,p,a);
  return e;
 }
 static Pose Find(Shape s,int a,string label,bool expected,Func<Eligibility,bool> predicate){
  var g=Salas.Chao;
  // Exact pose is preselected from geometry, not native validity.
  for(int x=0;x<g.gridWidth;x++)for(int y=0;y<g.gridHeight;y++){
   var p=new Vector2Int(x,y);if(p==Vector2Int.zero)continue;
   if(predicate(Classify(s,p,a)))return new Pose{Cell=p,Angle=a,Label=label,Expected=expected};
  }return null;
 }
 static JArray V(Vector3 p){return new JArray(p.x,p.y,p.z);}
 static JArray C(Vector2Int p){return new JArray(p.x,p.y);}
 static JToken T(Transform t,bool local=false){return t==null?JValue.CreateNull():(JToken)new JObject{["pos"]=V(local?t.localPosition:t.position),["euler"]=V(local?t.localEulerAngles:t.eulerAngles),["scale"]=V(local?t.localScale:t.lossyScale)};}
 static bool TryFloorHit(Grid grid,PreviewObject o,Vector2Int want,out RaycastHit hit,out Vector3 target){
  hit=default(RaycastHit);target=default(Vector3);
  var method=AccessTools.Method(typeof(PreviewObject),"GetSizeOffset",new[]{typeof(Grid)});
  if(method==null||method.ReturnType!=typeof(Vector3))return false;
  var offset=(Vector3)method.Invoke(o,new object[]{grid});
  // Use native size offset, actual grid origins and a real physics ray. No RaycastHit fabrication.
  var origin=grid.GetWorldPosition(want);
  var dx=grid.GetWorldPosition(want+Vector2Int.right)-origin;
  var dz=grid.GetWorldPosition(want+Vector2Int.up)-origin;
  target=origin+(dx+dz)*.5f+offset;
  foreach(var r in Physics.RaycastAll(target+Vector3.up*20f,Vector3.down,40f,Physics.DefaultRaycastLayers,QueryTriggerInteraction.Collide).OrderBy(h=>h.distance)){
   if(r.collider==null||r.collider.GetComponentInParent<Grid>()!=grid||r.normal.y<.9f)continue;
   if(grid.ToGridPosition(r.point-offset)!=want)continue;
   hit=r;return true;
  }return false;
 }
 static JObject Sample(Shape s,PreviewObject o,Pose req,string stage){
  var g=Salas.Chao;var p=o.position;int a=Salas.Ang(o.rotation);var e=Classify(s,p,a);
  var lo=g.GetWorldPosition(e.Min);var hi=g.GetWorldPosition(e.Max);var dx=g.GetWorldPosition(e.Min+Vector2Int.right)-lo;var dz=g.GetWorldPosition(e.Min+Vector2Int.up)-lo;
  var center=(lo+hi+dx+dz)*.5f;
  var h=o.highlightPlane;float? highlightError=h!=null?(float?)new Vector2(h.position.x-center.x,h.position.z-center.z).magnitude:null;
  var sala=o.GetComponentInChildren<SalaRip>(true);Bounds b=new Bounds();int n=0;
  if(sala!=null&&sala.decor!=null)foreach(var r in sala.decor.GetComponentsInChildren<MeshRenderer>())if(r.enabled){if(n++==0)b=r.bounds;else b.Encapsulate(r.bounds);}
  var corners=new[]{lo,hi,lo+dx+dz,hi+dx+dz,lo+dx,lo+dz,hi+dx,hi+dz};var min=corners.Aggregate(Vector3.Min);var max=corners.Aggregate(Vector3.Max);
  bool? contained=n==0?(bool?)null:b.min.x>=min.x-.05f&&b.max.x<=max.x+.05f&&b.min.z>=min.z-.05f&&b.max.z<=max.z+.05f;
  return new JObject{["stage"]=stage,["frame"]=Time.frameCount,["expectedCell"]=C(req.Cell),["expectedAngle"]=req.Angle,["actualCell"]=C(p),["actualAngle"]=a,["exact"]=p==req.Cell&&a==req.Angle&&Quaternion.Angle(o.rotation,Quaternion.Euler(0,req.Angle,0))<.1f,["valid"]=o.isValid,["tooltip"]=o.tooltipText??"",["inBounds"]=e.InBounds,["free"]=e.Free,["interiorClear"]=e.InteriorClear,["sharedCount"]=e.Shared,["doorMatch"]=e.DoorMatch,
   ["footprintMinCell"]=C(e.Min),["footprintMaxCell"]=C(e.Max),["worldExpectedCenter"]=V(center),["worldFootprintMin"]=V(min),["worldFootprintMax"]=V(max),["previewTransform"]=T(o.transform),["highlightWorld"]=T(h),["highlightLocal"]=T(h,true),["highlightParentWorld"]=T(h==null?null:h.parent),
   ["highlightCenterError"]=highlightError.HasValue?(JToken)new JValue(highlightError.Value):JValue.CreateNull(),["decorRenderers"]=n,["decorBoundsCenter"]=n>0?(JToken)V(b.center):JValue.CreateNull(),["decorBoundsMin"]=n>0?(JToken)V(b.min):JValue.CreateNull(),["decorBoundsMax"]=n>0?(JToken)V(b.max):JValue.CreateNull(),["decorWithinFootprint"]=contained.HasValue?(JToken)new JValue(contained.Value):JValue.CreateNull()};
 }
 static IEnumerator Probe(Arena arena,Shape s,Pose pose,string label,int angle){
  string key="QA29 "+s.Id+" "+label+" "+angle;
  if(pose==null){arena.Prova(false,key+" fixture","No geometric fixture; UNTESTABLE");yield break;}
  var pv=Dungeon.Instance.objects.preview;var g=Salas.Chao;
  try{
   pv.SetPreview(s.Model,false);var o=pv.previewObject;
   if(o==null||o.objectPrefab!=s.Model){arena.Prova(false,key+" identity","No exact preview");yield break;}
   // Set rotation through native setter only; do not assign position or validity.
   o.rotation=Quaternion.Euler(0,pose.Angle,0);
   if(!TryFloorHit(g,o,pose.Cell,out var hit,out var target)){
    arena.Prova(false,key+" floor hit","UNTESTABLE: no actual matching physics floor collider hit. No alternate input.");
    yield break;
   }
   var initial=o.position;if(initial==pose.Cell){arena.Prova(false,key+" event change","UNTESTABLE: initial position already matches; event might legitimately skip native update");yield break;}
   arena.Prova(true,key+" real floor hit","target="+V(target).ToString(Newtonsoft.Json.Formatting.None)+" point="+V(hit.point).ToString(Newtonsoft.Json.Formatting.None)+" normal="+V(hit.normal).ToString(Newtonsoft.Json.Formatting.None));
   // This is the same public method normally called by native cursor dispatch; not a synthetic hit.
   Q29Highlight.Reset();g.OnCursorOver(new GameEventData{Hit=hit});
   var result=Sample(s,o,pose,"native-event");arena.Nota(key+" "+result.ToString(Newtonsoft.Json.Formatting.None));
   var correction=Q29Highlight.Last;
   if(s.Data==null||!(bool)result["inBounds"]){
    arena.Prova(correction==null,key+" patch scope","ordinary or out-of-grid untouched");
   }else{
    arena.Prova(correction!=null&&(int)correction["id"]==s.Data.Id,key+" exact patch receipt","registered authored room only");
    if(correction!=null){
     arena.Nota(key+" correction "+correction.ToString(Newtonsoft.Json.Formatting.None));
     bool unchanged=(bool)correction["validBefore"]==(bool)correction["validAfter"]&&new[]{"heightUnchanged","rotationUnchanged","scaleUnchanged","materialUnchanged","colorUnchanged","tooltipUnchanged","selectionUnchanged","prefabUnchanged","cellUnchanged","previewRotationUnchanged"}.All(k=>(bool)correction[k]);
     arena.Prova(unchanged,key+" native state invariant","Y/rotation/scale/color/validity/tooltip/selection/prefab/pose preserved");
     float? ae=(float?)result["highlightCenterError"];
     arena.Prova(ae.HasValue&&ae.Value<=.1f,key+" corrected center even if invalid","native validity unchanged");
    }
   }
   bool exact=(bool)result["exact"],valid=(bool)result["valid"];
   arena.Prova(exact,key+" native exact","actual cell/angle equals intended");
   arena.Prova(exact&&valid==pose.Expected,key+" native validity","actual="+valid+" expected="+pose.Expected);
   if(exact&&valid){
    float? error=(float?)result["highlightCenterError"];
    if(s.Data!=null)arena.Prova(error.HasValue&&error.Value<=.1f,key+" highlight center",error.HasValue?error.Value.ToString("0.000"):"No highlight");
    else{
     float baseline=angle==0?0f:angle==180?7.071068f:5f;
     arena.Prova(error.HasValue&&Mathf.Abs(error.Value-baseline)<=.02f,key+" ordinary native baseline preserved","actual="+error+" expected="+baseline+" (known native defect left untouched)");
    }
    if(s.Data!=null){bool? contained=(bool?)result["decorWithinFootprint"];arena.Prova(contained==true,key+" independent decor containment",contained.HasValue?contained.Value.ToString():"No rendered decor");}
   }
   yield return null;
   if(o==null||pv.previewObject!=o){arena.Nota(key+" natural-pointer preview identity changed (observational)");yield break;}
   arena.Nota(key+" "+Sample(s,o,pose,"natural-next-frame-observation").ToString(Newtonsoft.Json.Formatting.None));
  }finally{pv.ClearPreview(false);}
 }
 public static IEnumerator Run(Arena a){
  if(!Arena.Ativa||!Arena.SomenteConstrucao||SavesIsolados.Pasta==null||!string.Equals(Path.GetFullPath(SavesIsolados.Pasta),Path.GetFullPath(Path.Combine(Arena.Pasta,"saves")),StringComparison.OrdinalIgnoreCase)||Directory.GetFiles(SavesIsolados.Pasta).Length!=0){a.Prova(false,"QA29 isolated fresh arena","guard");yield break;}
  if(!a.Quiescencia(Game.Instance.heroes.Count(h=>h!=null),0,"QA29 preview only"))yield break;
  Game.Instance.gameMode=Game.GameMode.BUILD;yield return Arena.Pausa(.4f);
  int n=Dungeon.Instance.objects.all.Count, nr=Dungeon.Instance.objects.rooms.Count;
  var shapes=new List<Shape>();
  foreach(int id in new[]{910005,910013}){
   if(!Salas.PorId.TryGetValue(id,out var d)||!GridObjects.byID.TryGetValue(id,out var m)||!(m is Room)||d.Composto||d.Encaixe!=(id==910005)){a.Prova(false,"QA29 fixture "+id,"config mismatch");continue;}
   shapes.Add(new Shape{Model=m,Data=d,Id=id.ToString()});
  }
  var native=GridObjects.all.OfType<Room>().Where(r=>r!=null&&r.placeable&&r.info.unlocked&&!Itens.PorId.ContainsKey(r.info.id)&&!Salas.Ocultos.ContainsKey(r.info.id)&&r.GetType()==typeof(Room)).OrderBy(r=>r.info.price).ThenBy(r=>r.info.id).FirstOrDefault();
  if(native==null)a.Prova(false,"QA29 native reference","Ordinary unlocked room unavailable");
  else shapes.Add(new Shape{Model=native,Data=null,Id="native-reference"});
  foreach(var s in shapes){
   foreach(int ang in angles)yield return Probe(a,s,Find(s,ang,"shared-positive",true,e=>e.InBounds&&e.InteriorClear&&e.Shared>=3&&(s.Data==null||!s.Data.Encaixe||e.DoorMatch)),"shared-positive",ang);
   yield return Probe(a,s,Find(s,0,"free",false,e=>e.InBounds&&e.Free),"free",0);
   yield return Probe(a,s,Find(s,0,"shared-under-three",false,e=>e.InBounds&&e.InteriorClear&&e.Shared>0&&e.Shared<3),"shared-under-three",0);
   yield return Probe(a,s,Find(s,0,"interior-overlap",false,e=>e.InBounds&&!e.InteriorClear),"interior-overlap",0);
   yield return Probe(a,s,Find(s,0,"footprint-out-of-grid",false,e=>!e.InBounds),"footprint-out-of-grid",0);
   if(s.Data!=null&&s.Data.Encaixe)yield return Probe(a,s,Find(s,0,"cafe-wrong-door",false,e=>e.InBounds&&e.InteriorClear&&e.Shared>=3&&!e.DoorMatch),"cafe-wrong-door",0);
  }
  a.Prova(Dungeon.Instance.objects.all.Count==n&&Dungeon.Instance.objects.rooms.Count==nr,"QA29 no build/delete","counts unchanged");
  a.Prova(Directory.GetFiles(SavesIsolados.Pasta).Length==0,"QA29 no save","fresh arena remains empty");
 }
}
}
