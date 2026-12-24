// QA29 candidate: correct only authored room preview highlight WORLD position.
// Native placement, preview mesh, validity, color, selection, rotation and scale are untouched.
using System; using System.Linq; using HarmonyLib; using UnityEngine; using Newtonsoft.Json.Linq;
namespace RipMod {
[HarmonyPatch(typeof(PreviewObject),"UpdateHighlight")]
internal static class Q29Highlight {
 internal static JObject Last;
 internal static void Reset(){Last=null;}
 static JArray V(Vector3 p){return new JArray(p.x,p.y,p.z);}
 static bool Finite(float x){return !float.IsNaN(x)&&!float.IsInfinity(x);}
 static bool Finite(Vector3 x){return Finite(x.x)&&Finite(x.y)&&Finite(x.z);}
 static bool Diagnostic=>Arena.Ativa&&Environment.GetCommandLineArgs().Contains("-ripQA29Preview");
 static void Postfix(PreviewObject __instance,Grid grid,Vector2Int bottomLeft,Vector2Int topRight){
  // No broad native change: only an exact registered author-owned room prefab.
  if(__instance==null||grid==null||Dungeon.Instance==null||grid!=Salas.Chao)return;
  var m=__instance.objectPrefab;var h=__instance.highlightPlane;
  if(m==null||h==null||!(m is Room)||m.info==null||!Itens.PorId.ContainsKey(m.info.id))return;
  var own=m.GetComponent<SalaRip>();if(own==null||own.id!=m.info.id||!Salas.PorId.TryGetValue(own.id,out var data)||data==null||data.Composto||own.D!=data)return;
  // Do not modify out-of-grid or inconsistent preview footprints.
  var oc=Preview.Position.GetOccupiedCells(__instance.position,m.size,__instance.rotation);
  if(oc.Item1.Count==0||oc.Item2!=bottomLeft||oc.Item3!=topRight||oc.Item1.Any(p=>!grid.IsInGrid(p)||grid.GetCellFromGridPosition(p)==null))return;
  var lo=grid.GetWorldPosition(bottomLeft);var hi=grid.GetWorldPosition(topRight);
  var dx=grid.GetWorldPosition(bottomLeft+Vector2Int.right)-lo;var dz=grid.GetWorldPosition(bottomLeft+Vector2Int.up)-lo;
  var before=h.position;var center=(lo+hi+dx+dz)*.5f;
  if(!Finite(before)||!Finite(center)||!Finite(dx)||!Finite(dz)||dx.sqrMagnitude<1e-6f||dz.sqrMagnitude<1e-6f)return;
  var target=new Vector3(center.x,before.y,center.z);
  bool measure=Diagnostic;var rot=h.rotation;var scale=h.localScale;bool valid=__instance.isValid;var cell=__instance.position;var angle=__instance.rotation;
  var renderer=measure?h.GetComponent<Renderer>():null;var mat=renderer!=null?renderer.sharedMaterial:null;
  var colorName=mat!=null&&mat.HasProperty("_BaseColor")?"_BaseColor":mat!=null&&mat.HasProperty("_Color")?"_Color":null;
  Color? color=colorName!=null?(Color?)mat.GetColor(colorName):null;
  var tooltip=measure?__instance.tooltipText:null;var controller=measure&&Game.Instance!=null?Game.Instance.currentController:null;var selected=controller!=null?controller.SelectedObject:null;
  // Unity Transform.position is world-space; preserve native height exactly.
  if((target-before).sqrMagnitude>1e-10f)h.position=target;
  if(measure){
   bool colorSame=!color.HasValue||mat.GetColor(colorName)==color.Value;
   Last=new JObject{["id"]=own.id,["cell"]=new JArray(cell.x,cell.y),["validBefore"]=valid,["validAfter"]=__instance.isValid,["before"]=V(before),["target"]=V(target),["after"]=V(h.position),
    ["heightUnchanged"]=Mathf.Abs(before.y-h.position.y)<1e-5f,["rotationUnchanged"]=Quaternion.Angle(rot,h.rotation)<.001f,["scaleUnchanged"]=(scale-h.localScale).sqrMagnitude<1e-10f,
    ["materialUnchanged"]=renderer==null||renderer.sharedMaterial==mat,["colorUnchanged"]=colorSame,["tooltipUnchanged"]=tooltip==__instance.tooltipText,
    ["selectionUnchanged"]=controller==null||ReferenceEquals(controller.SelectedObject,selected),["prefabUnchanged"]=__instance.objectPrefab==m,["cellUnchanged"]=__instance.position==cell,["previewRotationUnchanged"]=Quaternion.Angle(angle,__instance.rotation)<.001f};
  }
 }
}
}
