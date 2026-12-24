// QA43 sole retangular composite in fresh native terrain; no forced position/resizing.
using System;using System.Linq;using System.Collections;using System.IO;using UnityEngine;
namespace RipMod {
internal static class Q43Visual {
 internal static bool NativeRay(GridObject m,Vector2Int p,int a,out string detail){
  var pv=Dungeon.Instance.objects.preview;var grid=Salas.Chao;detail="no exact floor ray";try{
   pv.SetPreview(m,false);var o=pv.previewObject;if(o==null||o.objectPrefab!=m)return false;
   o.rotation=Quaternion.Euler(0,a,0);
   if(o.position==p){bool moved=false;foreach(var off in new[]{Vector2Int.right,Vector2Int.left,Vector2Int.up,Vector2Int.down}){var q=p+off;if(!grid.IsInGrid(q)||!Q38Preview.Ray(grid,o,q,out var h))continue;grid.OnCursorOver(new GameEventData{Hit=h});if(o.position!=p){moved=true;break;}}if(!moved)return false;}
   if(!Q38Preview.Ray(grid,o,p,out var hit))return false;
   grid.OnCursorOver(new GameEventData{Hit=hit});detail=o.tooltipText??"";
   return o.position==p&&Salas.Ang(o.rotation)==a&&o.isValid;
  }finally{pv.ClearPreview(false);}
 }
 internal static IEnumerator Run(Arena a){
  if(!Arena.Ativa||!Arena.SomenteConstrucao||!Environment.GetCommandLineArgs().Contains("-ripQA43Composite106")||SavesIsolados.Pasta==null||!string.Equals(Path.GetFullPath(SavesIsolados.Pasta),Path.GetFullPath(Path.Combine(Arena.Pasta,"saves")),StringComparison.OrdinalIgnoreCase)||!Q34ArenaScope.Fresh(SavesIsolados.Pasta)){a.Prova(false,"QA43 isolated fresh arena","guard");yield break;}
  if(!a.Quiescencia(Game.Instance.heroes.Count(h=>h!=null),0,"QA43 only composite"))yield break;
  if(SystemInfo.graphicsDeviceType==UnityEngine.Rendering.GraphicsDeviceType.Null){a.Prova(false,"QA43 device","Null");yield break;}
  QualitySettings.vSyncCount=0;Application.targetFrameRate=15;
  yield return CompostoArena.Provar(a);
  a.Prova(Q34ArenaScope.OnlyExpectedLedger(SavesIsolados.Pasta),"QA43 no save","candidate ledger only");
 }
}}
