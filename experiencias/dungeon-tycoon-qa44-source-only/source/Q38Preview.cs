// QA38 diagnostic only: all seven QA25 historical room preview pairs.
// Geometry independently preselects a fixture; validity is observed via real native floor ray.
using System;using System.Collections;using System.Collections.Generic;using System.IO;using System.Linq;using UnityEngine;using HarmonyLib;
namespace RipMod {
using GridObjects=Pooling.GridObjects;
internal static class Q38Preview {
 internal sealed class Pose {public Vector2Int Cell;public int Angle;}
 internal static Pose Find(SalaDados d,bool shared){
  var g=Salas.Chao;
  foreach(var a in new[]{0,90,180,270})for(int x=0;x<g.gridWidth;x++)for(int y=0;y<g.gridHeight;y++){
   var p=new Vector2Int(x,y);if(p==Vector2Int.zero)continue;
   bool eligible=shared?Salas.CabeSala(d,p,a,false):(Salas.SemContato(d,p,a)&&Q37Placement.Check(d,p,a,out _));
   if(eligible)return new Pose{Cell=p,Angle=a};
  }return null;
 }
 internal static bool Ray(Grid grid,PreviewObject o,Vector2Int want,out RaycastHit hit){
  hit=default(RaycastHit);var meth=AccessTools.Method(typeof(PreviewObject),"GetSizeOffset",new[]{typeof(Grid)});
  if(meth==null||meth.ReturnType!=typeof(Vector3))return false;
  var offset=(Vector3)meth.Invoke(o,new object[]{grid});var origin=grid.GetWorldPosition(want);
  var dx=grid.GetWorldPosition(want+Vector2Int.right)-origin;var dz=grid.GetWorldPosition(want+Vector2Int.up)-origin;
  var target=origin+(dx+dz)*.5f+offset;
  foreach(var r in Physics.RaycastAll(target+Vector3.up*20f,Vector3.down,40f,Physics.DefaultRaycastLayers,QueryTriggerInteraction.Collide).OrderBy(h=>h.distance)){
   if(r.collider==null||r.collider.GetComponentInParent<Grid>()!=grid||r.normal.y<.9f||grid.ToGridPosition(r.point-offset)!=want)continue;
   hit=r;return true;
  }return false;
 }
 static IEnumerator Probe(Arena a,SalaDados d,GridObject m,bool shared){
  string name="QA38 "+d.Id+" "+(shared?"shared-positive":"free-native-negative");
  var pose=Find(d,shared);if(pose==null){a.Prova(false,name,"UNTESTABLE: no preselected geometric fixture");yield break;}
  var pv=Dungeon.Instance.objects.preview;var grid=Salas.Chao;
  try{
   pv.SetPreview(m,false);var o=pv.previewObject;if(o==null||o.objectPrefab!=m){a.Prova(false,name,"UNTESTABLE: no exact native preview");yield break;}
   o.rotation=Quaternion.Euler(0,pose.Angle,0);
   if(o.position==pose.Cell){
    // A real separate floor event first if preview already happens to be on the target.
    bool moved=false;foreach(var shift in new[]{Vector2Int.right,Vector2Int.left,Vector2Int.up,Vector2Int.down}){
     var other=pose.Cell+shift;if(!grid.IsInGrid(other)||!Ray(grid,o,other,out var h))continue;
     grid.OnCursorOver(new GameEventData{Hit=h});if(o.position!=pose.Cell){moved=true;break;}
    }
    if(!moved){a.Prova(false,name,"UNTESTABLE: target already selected and no genuine differentiating floor event");yield break;}
   }
   if(!Ray(grid,o,pose.Cell,out var hit)){a.Prova(false,name,"UNTESTABLE: no matching physics floor hit");yield break;}
   grid.OnCursorOver(new GameEventData{Hit=hit});
   bool exact=o.position==pose.Cell&&Salas.Ang(o.rotation)==pose.Angle;bool valid=o.isValid;
   var oc=Preview.Position.GetOccupiedCells(pose.Cell,m.size,Quaternion.Euler(0,pose.Angle,0));
   var lo=grid.GetWorldPosition(oc.Item2);var hi=grid.GetWorldPosition(oc.Item3);
   var dx=grid.GetWorldPosition(oc.Item2+Vector2Int.right)-lo;var dz=grid.GetWorldPosition(oc.Item2+Vector2Int.up)-lo;
   var center=(lo+hi+dx+dz)*.5f;float? err=o.highlightPlane!=null?(float?)new Vector2(o.highlightPlane.position.x-center.x,o.highlightPlane.position.z-center.z).magnitude:null;
   bool outcome=exact&&valid==shared;
   a.Prova(outcome,name,"native ray exact="+exact+" valid="+valid+" expected="+shared+" cell="+pose.Cell+" angle="+pose.Angle+" tooltip="+(o.tooltipText??""));
   a.Prova(exact&&err.HasValue&&err.Value<=.1f,name+" highlight","center error="+err+"; native validity unchanged");
   yield return null;
  }finally{pv.ClearPreview(false);}
 }
 public static IEnumerator Run(Arena a){
  if(!Arena.Ativa||!Arena.SomenteConstrucao||!Environment.GetCommandLineArgs().Contains("-ripQA38Preview")||SavesIsolados.Pasta==null||!string.Equals(Path.GetFullPath(SavesIsolados.Pasta),Path.GetFullPath(Path.Combine(Arena.Pasta,"saves")),StringComparison.OrdinalIgnoreCase)||!Q34ArenaScope.Fresh(SavesIsolados.Pasta)){a.Prova(false,"QA38 fresh arena","guard");yield break;}
  if(!a.Quiescencia(Game.Instance.heroes.Count(h=>h!=null),0,"QA38 preview only"))yield break;
  Game.Instance.gameMode=Game.GameMode.BUILD;yield return Arena.Pausa(.4f);var count=Dungeon.Instance.objects.all.Count;var rooms=Dungeon.Instance.objects.rooms.Count;
  foreach(int id in new[]{910005,910105,910013,910007,910008,910009,910010}){
   if(!Salas.PorId.TryGetValue(id,out var d)||!GridObjects.byID.TryGetValue(id,out var m)||!(m is Room)){a.Prova(false,"QA38 "+id+" fixture","UNTESTABLE: exact model missing");continue;}
   yield return Probe(a,d,m,true);yield return Probe(a,d,m,false);
  }
  a.Prova(count==Dungeon.Instance.objects.all.Count&&rooms==Dungeon.Instance.objects.rooms.Count,"QA38 no build/delete","native object/room counts unchanged");
  a.Prova(Q34ArenaScope.Fresh(SavesIsolados.Pasta),"QA38 no save","fresh arena unchanged");
 }
}}
