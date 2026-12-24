// QA44 gated expansion candidate. First grant is a native research ID, second uses normal visitor research.
// Grid coordinates and Cell identity are preserved. Never change a loaded game without explicitly opting in.
using System;using System.Linq;using System.Collections;using System.Collections.Generic;using System.IO;using System.Diagnostics;
using UnityEngine;using HarmonyLib;using Pathfinding;
namespace RipMod {
using GridObjects=Pooling.GridObjects;
public static class Q44Expansion {
 public const int First=944101,Second=944102;
 public static bool Enabled=>Environment.GetEnvironmentVariable("PLAYER_QA44_ENABLE")=="1";
 public static bool Ours(int id)=>id==First||id==Second;
 static bool granted; static FloorGrid lastGrid; static bool busy;
 static readonly Q45ExpansionRetryGate RetryGate=new Q45ExpansionRetryGate();
 static bool StopWorld(FloorGrid floor,string reason){RetryGate.StopWorld(floor,reason);Failure=RetryGate.GetObstruction(floor);Pending=false;return false;}
 public static bool Pending {get;private set;}
 public static string Failure {get;private set;}="";
 public static int Want(PlayerResearch p)=>p!=null&&p.completedResearchIDs!=null&&p.completedResearchIDs.Contains(Second)?200:100;
 public static bool Registered=>Pooling.ResearchNodes.byID!=null&&Pooling.ResearchNodes.byID.ContainsKey(First)&&Pooling.ResearchNodes.byID.ContainsKey(Second);
 static Vector2 Free(List<Vector2> used,Vector2 anchor,int low,int max){
  for(int d=low;d<=max;d++)for(int y=-d;y<=d;y++)for(int x=-d;x<=d;x++){
   if(Math.Abs(x)+Math.Abs(y)!=d)continue;var v=anchor+new Vector2(x,y);if(used.All(c=>Vector2.Distance(c,v)>.95f))return v;
  }throw new InvalidOperationException("research map full");
 }
 public static bool Register(){
  if(!Enabled)return false;
  var all=Pooling.ResearchNodes.all;var dict=Pooling.ResearchNodes.byID;var lists=Pooling.ResearchNodes.listsByRealmID;
  if(all==null||dict==null||lists==null||!lists.TryGetValue(-1,out var basics)||basics.Count==0)return false;
  if(Registered)return dict[First].name=="PLAYER_EXPANSION_1"&&dict[Second].name=="PLAYER_EXPANSION_2";
  if(dict.ContainsKey(First)||dict.ContainsKey(Second)||all.Any(n=>n!=null&&Ours(n.id)))return false;
  var used=new List<Vector2>();foreach(var n in basics){if(n==null)continue;used.Add(n.coordinates);if(n is SoulNode sn&&sn.coordinateList!=null)used.AddRange(sn.coordinateList);}
  var i=Free(used,Vector2.zero,1,6);used.Add(i);var j=Free(used,i,2,5);
  var bl=basics.First(n=>n!=null&&n.icon!=null);
  var nodes=new List<ResearchNode>(); int total=Pooling.ResearchNodes.totalAvailableCount;
  try{
   foreach(var id in new[]{First,Second}){
    var n=ScriptableObject.CreateInstance<ResearchNode>();n.id=id;n.name=id==First?"PLAYER_EXPANSION_1":"PLAYER_EXPANSION_2";n.realmID=-1;n.rarity=id==First?ResearchNode.Rarity.Common:ResearchNode.Rarity.Rare;n.coordinates=id==First?i:j;n.revealRadius=1;
    n.alwaysVisible=true;n.isVisible=true;n.isResearched=false;n.icon=bl.icon; // existing native icon; no new generated image
    n.unlockItems=new List<GridObject>();n.unlockMonsters=new List<MonsterScriptableObject>();n.unlockOverseerAbilities=new List<OverseerAbility>();
    nodes.Add(n);all.Add(n);dict.Add(id,n);basics.Add(n);
   }
   Pooling.ResearchNodes.totalAvailableCount=total+2; // preserve vanilla basic-tier counters
   return true;
  }catch{foreach(var n in nodes){basics.Remove(n);all.Remove(n);if(dict.TryGetValue(n.id,out var existing)&&existing==n)dict.Remove(n.id);UnityEngine.Object.Destroy(n);}Pooling.ResearchNodes.totalAvailableCount=total;return false;}
 }
 public static void Align(PlayerResearch p){
  if(!Enabled||!Registered||p==null||p.completedResearchIDs==null)return;
  if(!p.completedResearchIDs.Contains(First))p.completedResearchIDs.Add(First);
  foreach(var id in new[]{First,Second}){var n=Pooling.ResearchNodes.byID[id];n.alwaysVisible=true;n.isVisible=true;n.isResearched=p.completedResearchIDs.Contains(id);}
 }
 // No hero/enemy is allowed to have a live path while graph nodes are rebuilt.
 static bool Quiescent()=>Game.Instance!=null&&Game.Instance.heroes!=null&&!Game.Instance.heroes.Any(h=>h!=null)&&!UnityEngine.Object.FindObjectsByType<Enemy>(FindObjectsSortMode.None).Any(e=>e!=null&&e.isAlive);
 static GameObject Strip(FloorGrid floor,MeshRenderer native,MeshCollider col,float x0,float x1,float z0,float z1,float y,string label,int w,int h){
  var go=new GameObject("PLAYER_QA44_"+label);go.layer=floor.gameObject.layer;go.transform.SetParent(floor.transform,false);
  var t=go.transform;var mesh=new Mesh{name="PLAYER_QA44_native_floor_extension"};
  mesh.vertices=new[]{t.InverseTransformPoint(new Vector3(x0,y,z0)),t.InverseTransformPoint(new Vector3(x0,y,z1)),t.InverseTransformPoint(new Vector3(x1,y,z1)),t.InverseTransformPoint(new Vector3(x1,y,z0))};
  mesh.uv=new[]{Vector2.zero,Vector2.up,Vector2.one,Vector2.right};mesh.triangles=new[]{0,1,2,0,2,3};mesh.RecalculateNormals();mesh.RecalculateBounds();
  go.AddComponent<MeshFilter>().sharedMesh=mesh;var mr=go.AddComponent<MeshRenderer>();mr.sharedMaterial=new Material(native.sharedMaterial);if(mr.sharedMaterial.HasProperty("_TileCount"))mr.sharedMaterial.SetVector("_TileCount",new Vector4(w,h,0,0));
  var mc=go.AddComponent<MeshCollider>();mc.sharedMesh=mesh;mc.sharedMaterial=col.sharedMaterial;mc.isTrigger=col.isTrigger;return go;
 }
 public static bool Apply(int target,bool preload=false){
  if(!Enabled||busy||(target!=100&&target!=200)){Failure="scope";return false;}
  var floor=Salas.Chao;var obstruction=RetryGate.GetObstruction(floor);if(obstruction!=null){Failure=obstruction;Pending=false;return false;}
  Failure="";if(floor==null||floor.cells==null){Failure="grid missing";return false;}
  if(floor.gridWidth==target&&floor.gridHeight==target){Pending=false;return true;}
  int old=floor.gridWidth;if(old>target){Failure="scope downgrade";return false;}
  if(old!=floor.gridHeight||(old!=50&&old!=100)||floor.cells.GetLength(0)!=old||floor.cells.GetLength(1)!=old)return StopWorld(floor,"grid dimension mismatch");
  if(!Quiescent()){Pending=true;Failure="wait for quiescent dungeon";return false;}
  var render=floor.GetComponent<MeshRenderer>();var collider=floor.GetComponent<MeshCollider>();var tx=floor.transform;
  var cam=CameraController.Instance;var astar=AstarPath.active;var graph=astar?.data?.graphs?.Length==1?astar.data.graphs[0] as GridGraph:null;
  if(render==null||collider==null||Enumerable.Range(0,tx.childCount).Any(i=>!tx.GetChild(i).name.StartsWith("PLAYER_QA44_"))||floor.objectsContainer==null||floor.objectsContainer.IsChildOf(tx)||cam==null||graph==null||graph.nodeSize!=1f||graph.rotation!=Vector3.zero)return StopWorld(floor,"unsupported native world layout");
  var units=floor.GetGridMetrics();if(Math.Abs(units.Item1-1)>.01f||Math.Abs(units.Item2-1)>.01f)return StopWorld(floor,"not unit cells");
  var oldCells=floor.cells;var rb=render.bounds;var strips=new List<GameObject>();int dif=target-old;int gw=graph.width,gd=graph.depth;var gc=graph.center;
  var cv=Traverse.Create(cam);float xmax=cv.Field("xMax").GetValue<float>(),zmax=cv.Field("zMax").GetValue<float>(),zoom=cv.Field("maxZoom").GetValue<float>();
  // Verify complete prior graph before the transaction; keep values, not invalidated node references.
  var saved=new Dictionary<Int3,Tuple<uint,uint,bool,bool,int>>();graph.GetNodes(n=>{if(n is GridNode gn){int mask=0;for(int d=0;d<8;d++)if(gn.HasConnectionInDirection(d))mask|=1<<d;saved[n.position]=Tuple.Create(n.Tag,n.Penalty,n.Walkable,gn.WalkableErosion,mask);}});
  if(saved.Count!=gw*gd)return StopWorld(floor,"graph node snapshot mismatch");
  var newCells=new Cell[target,target];
  for(int x=0;x<target;x++)for(int y=0;y<target;y++)newCells[x,y]=x<old&&y<old?oldCells[x,y]:new Cell(new Vector2Int(x,y));
  busy=true;var watch=Stopwatch.StartNew();bool graphChanged=false;
  try{
   // Never scale the source panorama or its collider. Two separate rectangular strips extend only the usable surface.
   float x0=units.Item3.x,z0=units.Item3.z,y=tx.position.y;
   strips.Add(Strip(floor,render,collider,x0+old,x0+target,z0,z0+target,y,target+"_east",dif,target));
   strips.Add(Strip(floor,render,collider,x0,x0+old,z0+old,z0+target,y,target+"_north",old,dif));
   floor.gridWidth=floor.gridHeight=target;floor.cells=newCells;
   render.bounds=new Bounds(new Vector3(x0+target*.5f,rb.center.y,z0+target*.5f),new Vector3(target,rb.size.y,target));
   Physics.SyncTransforms();var actual=floor.GetGridMetrics();
   if((actual.Item3-units.Item3).sqrMagnitude>.0001f||Math.Abs(actual.Item1-1)>.01f||Math.Abs(actual.Item2-1)>.01f)throw new InvalidOperationException("world mapping actual="+actual);
   var far=floor.GetWorldPosition(new Vector2Int(target-1,target-1))+new Vector3(.5f,20f,.5f);
   if(!preload&&!Physics.RaycastAll(far,Vector3.down,40f,Physics.DefaultRaycastLayers,QueryTriggerInteraction.Collide).Any(h=>h.collider!=null&&h.collider.GetComponentInParent<Grid>()==floor&&h.normal.y>.9f&&floor.ToGridPosition(h.point)==new Vector2Int(target-1,target-1)))throw new InvalidOperationException("physical new floor ray");
   // Expand the existing native graph by the same positive-world extension and retain every old node's values.
   graphChanged=true;graph.center=gc+new Vector3(dif*.5f,0,dif*.5f);graph.SetDimensions(gw+dif,gd+dif,1f);astar.Scan(graph);
   int matched=0;int restoredWalkability=0;
   bool IsNew(Vector3 wp)=>wp.x>=x0&&wp.x<x0+target&&wp.z>=z0&&wp.z<z0+target&&(wp.x>=x0+old||wp.z>=z0+old);
   var protectedNodes=new Dictionary<Int3,Tuple<uint,uint,bool,bool,int>>();
   graph.GetNodes(n=>{if(saved.TryGetValue(n.position,out var v)){matched++;if(!IsNew((Vector3)n.position))protectedNodes.Add(n.position,v);}});
   if(matched!=saved.Count)throw new InvalidOperationException("old graph coordinate map lost");
   astar.AddWorkItem(()=>{graph.GetNodes(n=>{if(protectedNodes.TryGetValue(n.position,out var v)){n.Tag=v.Item1;n.Penalty=v.Item2;if(n.Walkable!=v.Item3)restoredWalkability++;n.Walkable=v.Item3;((GridNode)n).WalkableErosion=v.Item4;}});
    for(int x=0;x<graph.width;x++)for(int z=0;z<graph.depth;z++)graph.CalculateConnections(x,z);
    // Retain directional edge flags when both endpoints existed outside the newly acquired ground.
    for(int x=0;x<graph.width;x++)for(int z=0;z<graph.depth;z++){var n=graph.GetNode(x,z) as GridNode;if(n==null||!protectedNodes.TryGetValue(n.position,out var v))continue;for(int d=0;d<8;d++){
     var other=graph.GetNode(x+graph.neighbourXOffsets[d],z+graph.neighbourZOffsets[d]);
     if(other!=null&&protectedNodes.ContainsKey(other.position))n.SetConnectionInternal(d,(v.Item5&(1<<d))!=0);
    }}astar.FloodFill();});astar.FlushWorkItems();
   bool exact=true;graph.GetNodes(n=>{if(protectedNodes.TryGetValue(n.position,out var v)&& (n.Tag!=v.Item1||n.Penalty!=v.Item2||n.Walkable!=v.Item3||((GridNode)n).WalkableErosion!=v.Item4))exact=false;});if(!exact)throw new InvalidOperationException("old graph state mismatched");
   cv.Field("xMax").SetValue(xmax+dif);cv.Field("zMax").SetValue(zmax+dif);cv.Field("maxZoom").SetValue(Math.Max(zoom,35f*target/50f));
   if(!floor.IsInGrid(new Vector2Int(target-1,target-1))||floor.IsInGrid(new Vector2Int(target,target)))throw new InvalidOperationException("native terrain bounds");
   Pending=false;Plugin.Log.LogInfo("PLAYER QA44 expanded "+old+" -> "+target+"; graph "+graph.width+"x"+graph.depth+" old nodes "+matched+" preserved "+protectedNodes.Count+" restored walkability "+restoredWalkability+" elapsed ms "+watch.ElapsedMilliseconds);return true;
  }catch(Exception ex){
   Failure=ex.GetType().Name+":"+ex.Message;Pending=false;
   try{
    foreach(var st in strips)if(st!=null){st.SetActive(false);UnityEngine.Object.Destroy(st);}floor.cells=oldCells;floor.gridWidth=floor.gridHeight=old;render.bounds=rb;Physics.SyncTransforms();
    if(graphChanged){graph.center=gc;graph.SetDimensions(gw,gd,1f);astar.Scan(graph);astar.AddWorkItem(()=>{graph.GetNodes(n=>{if(saved.TryGetValue(n.position,out var v)){n.Tag=v.Item1;n.Penalty=v.Item2;n.Walkable=v.Item3;((GridNode)n).WalkableErosion=v.Item4;}});for(int x=0;x<graph.width;x++)for(int z=0;z<graph.depth;z++)graph.CalculateConnections(x,z);graph.GetNodes(n=>{if(saved.TryGetValue(n.position,out var v))for(int d=0;d<8;d++)((GridNode)n).SetConnectionInternal(d,(v.Item5&(1<<d))!=0);});astar.FloodFill();});astar.FlushWorkItems();}
    cv.Field("xMax").SetValue(xmax);cv.Field("zMax").SetValue(zmax);cv.Field("maxZoom").SetValue(zoom);
    RetryGate.StopWorld(floor,Failure);
   }catch(Exception rollback){Failure+=";ROLLBACK "+rollback.GetType().Name;RetryGate.StopProcess(Failure);UnityEngine.Debug.LogError("PLAYER QA45 rollback failed; restart candidate required "+Failure);}
   Failure=RetryGate.GetObstruction(floor)??Failure;
   Plugin.Log.LogWarning("PLAYER QA44 expansion not applied "+Failure);return false;
  }finally{busy=false;}
 }
 public static void Tick(){
  if(!Enabled||Game.Instance==null||GameManager.state.ToString()!="IN_GAME"||Player.Instance==null)return;
  var p=Player.Instance.research;var g=Salas.Chao;if(p==null||g==null||!Registered)return;
  var obstruction=RetryGate.GetObstruction(g);if(obstruction!=null){Failure=obstruction;Pending=false;return;}
  if(lastGrid!=g){lastGrid=g;granted=false;}
  if(!granted){Align(p);granted=true;}
  if(g.gridWidth<Want(p)&&Quiescent()&&Game.Instance.gameMode==Game.GameMode.BUILD)Apply(Want(p));else if(g.gridWidth<Want(p))Pending=true;
 }
 public static string Label(int id)=>id==First?"Expansão de terreno I":"Expansão de terreno II";
 public static string Desc(int id)=>id==First?"Concluída: 50 × 50 para 100 × 100. Mantém as salas existentes.":"20 visitantes para pesquisar: 100 × 100 para 200 × 200. Aplica quando não houver atores ativos. Sem terceira expansão.";
}
public class Q44Host:MonoBehaviour {float then;void Update(){if(Time.unscaledTime<then)return;then=Time.unscaledTime+2f;Seguro.Rodar("QA44 terreno",Q44Expansion.Tick);}}
[HarmonyPatch(typeof(Pooling.ResearchNodes),"Load")]static class Q44Register {static void Postfix(){if(Q44Expansion.Enabled)Seguro.Rodar("QA44 research",()=>Q44Expansion.Register());}}
[HarmonyPatch(typeof(ResearchMapGenerator),"GenerateResearchObjects")]static class Q44Map {static void Prefix(){if(Q44Expansion.Enabled)Q44Expansion.Align(Player.Instance?.research);}}
[HarmonyPatch(typeof(ResearchNode),"get_localizedName")]static class Q44Name {static void Postfix(ResearchNode __instance,ref string __result){if(Q44Expansion.Enabled&&__instance!=null&&Q44Expansion.Ours(__instance.id))__result=Q44Expansion.Label(__instance.id);}}
[HarmonyPatch(typeof(ResearchNode),"get_description")]static class Q44Desc {static void Postfix(ResearchNode __instance,ref string __result){if(Q44Expansion.Enabled&&__instance!=null&&Q44Expansion.Ours(__instance.id))__result=Q44Expansion.Desc(__instance.id);}}
[HarmonyPatch(typeof(ResearchNode),"GetUnlockedText")]static class Q44UnlockText {static void Postfix(ResearchNode __instance,ref string __result){if(Q44Expansion.Enabled&&__instance!=null&&Q44Expansion.Ours(__instance.id))__result=Q44Expansion.Desc(__instance.id);}}
[HarmonyPatch(typeof(ResearchNode),"OnResearched")]static class Q44ResearchNoBuff {static bool Prefix(ResearchNode __instance){if(!Q44Expansion.Enabled||__instance==null||!Q44Expansion.Ours(__instance.id))return true;__instance.isResearched=true;return false;}}
[HarmonyPatch(typeof(ResearchObject),"ResearchPerk")]static class Q44ResearchOrder {static bool Prefix(ResearchObject __instance){if(!Q44Expansion.Enabled||__instance?.myNode==null||!Q44Expansion.Ours(__instance.myNode.id))return true;var p=Player.Instance?.research;return __instance.myNode.id==Q44Expansion.Second&&p!=null&&p.completedResearchIDs.Contains(Q44Expansion.First)&&!p.completedResearchIDs.Contains(Q44Expansion.Second);}}
[HarmonyPatch(typeof(PlayerResearch),"ActivateResearch")]static class Q44ActivateOrder {static bool Prefix(PlayerResearch __instance,ResearchNode __0){if(!Q44Expansion.Enabled||__0==null||!Q44Expansion.Ours(__0.id))return true;return __0.id==Q44Expansion.Second&&__instance.completedResearchIDs.Contains(Q44Expansion.First)&&!__instance.completedResearchIDs.Contains(Q44Expansion.Second);}}
[HarmonyPatch]static class Q44BeforeLoadRooms {
 static System.Reflection.MethodBase TargetMethod(){var t=typeof(DungeonObjects).GetNestedType("<>c__DisplayClass50_0",System.Reflection.BindingFlags.NonPublic);return t==null?null:AccessTools.Method(t,"<Load>b__0");}
 static bool Prepare()=>TargetMethod()!=null&&typeof(DungeonObjects).Module.ModuleVersionId==new Guid("610d4e90-28c7-41f7-ba30-8860f8239d00");
 static void Prefix(object __instance){
  if(!Q44Expansion.Enabled)return;
  var p=Player.Instance?.research;var objects=Traverse.Create(__instance).Field("<>4__this").GetValue<DungeonObjects>();
  if(p==null||objects==null||Salas.Chao==null)throw new InvalidOperationException("QA44 load research/grid unavailable");
  var rows=Traverse.Create(objects).Field("_serializedRoomObjs").GetValue() as System.Collections.IEnumerable;if(rows==null)throw new InvalidOperationException("QA44 serialized room list unavailable");
  int need=100;foreach(var q in rows){var tr=Traverse.Create(q);int id=tr.Field("id").GetValue<int>();var m=GridObjects.byID[id];var pos=tr.Field("buildPos").GetValue<Vector2Int>();var rot=tr.Field("wallsParentRotation").GetValue<Quaternion>();var cells=Preview.Position.GetOccupiedCells(pos,m.size,rot);
   if(cells.Item2.x<0||cells.Item2.y<0||cells.Item3.x>=200||cells.Item3.y>=200)throw new InvalidOperationException("QA44 saved room outside expansion");
   if(cells.Item3.x>=100||cells.Item3.y>=100)need=200;
  }
  Q44Expansion.Align(p);int target=Q44Expansion.Want(p);
  Plugin.Log.LogInfo("QA44 before native room load: research target="+target+" minimum="+need);
  if(target<need)throw new InvalidOperationException("QA44 missing second research for extended saved room");
  if(Salas.Chao.gridWidth<target&&!Q44Expansion.Apply(target,true))throw new InvalidOperationException("QA44 terrain before room load: "+Q44Expansion.Failure);
 }
}
[HarmonyPatch(typeof(PlayerResearch),"CompleteResearch")]static class Q44CompleteOrder {
 static bool Prefix(PlayerResearch __instance,ResearchNode __0){if(!Q44Expansion.Enabled||__0==null||!Q44Expansion.Ours(__0.id))return true;return __0.id==Q44Expansion.Second&&__instance.completedResearchIDs.Contains(Q44Expansion.First)&&!__instance.completedResearchIDs.Contains(Q44Expansion.Second)&&__instance.activeResearch==__0&&__instance.researchVisitors.x>=__instance.researchVisitors.y;}
 static void Postfix(PlayerResearch __instance,ResearchNode __0){if(Q44Expansion.Enabled)Q44Expansion.Align(__instance);}
}
}
