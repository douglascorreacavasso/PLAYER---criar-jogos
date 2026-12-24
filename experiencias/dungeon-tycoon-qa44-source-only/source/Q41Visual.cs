// QA41 visual-only scopes. No save/delete or oversized model placement.
using System;using System.Linq;using System.Collections;using System.IO;using UnityEngine;
namespace RipMod {
using GridObjects=Pooling.GridObjects;
internal static class Q41Visual {
 internal static bool Preflight(Arena a){
  var args=Environment.GetCommandLineArgs();
  if(!Arena.Ativa||!Arena.SomenteConstrucao||!args.Any(x=>x.StartsWith("-ripQA41",StringComparison.Ordinal))||SavesIsolados.Pasta==null||!string.Equals(Path.GetFullPath(SavesIsolados.Pasta),Path.GetFullPath(Path.Combine(Arena.Pasta,"saves")),StringComparison.OrdinalIgnoreCase)||!Q34ArenaScope.Fresh(SavesIsolados.Pasta)){a.Prova(false,"QA41 isolated fresh arena","guard");return false;}
  if(!a.Quiescencia(Game.Instance.heroes.Count(h=>h!=null),0,"QA41 visual only"))return false;
  if(SystemInfo.graphicsDeviceType==UnityEngine.Rendering.GraphicsDeviceType.Null){a.Prova(false,"QA41 graphics device","UNTESTABLE Null device");return false;}
  QualitySettings.vSyncCount=0;Application.targetFrameRate=15;
  a.Prova(true,"QA41 graphics device","offscreen camera only");return true;
 }
 public static IEnumerator Run(Arena a){
  if(!Preflight(a))yield break;
  var args=Environment.GetCommandLineArgs();
  if(args.Contains("-ripQA41Composites")){
   yield return CompostoArena.Provar(a);a.Prova(Q34ArenaScope.OnlyExpectedLedger(SavesIsolados.Pasta),"QA41 no save","candidate ledger only");yield break;
  }
  Game.Instance.gameMode=Game.GameMode.BUILD;yield return Arena.Pausa(.4f);
  var ids=args.Contains("-ripQA41RoomsA")?new[]{910005,910105,910012,910013,910007,910008,910009,910010}:new[]{910017,910018,910019};
  foreach(int id in ids){
   if(!Salas.PorId.TryGetValue(id,out var d)||!GridObjects.byID.TryGetValue(id,out var m)||!(m is Room)){a.Prova(false,"QA41 room "+id,"UNTESTABLE exact model missing");continue;}
   var room=Q39Rooms.Create(d,m,out var detail);a.Prova(room!=null&&room.isBuilt,"QA41 room "+id,detail);if(room==null)continue;
   yield return Arena.Pausa(3.5f);var c=room.GetComponent<SalaRip>();if(c==null||c.decor==null){a.Prova(false,"QA41 decor "+id,"UNTESTABLE decor missing");continue;}
   if(d.Fixas){int ready=d.Portas.Count(q=>{var w=c.Parede(q);return w!=null&&w.HasDoor()&&w.myDoor!=null&&w.myDoor.buildPosition==c.Cel(q);});a.Prova(ready==d.Portas.Count,"QA41 attached doors "+id,"actual="+ready+" expected="+d.Portas.Count);}
   yield return a.Foto("06-"+id,c.decor.gameObject,1.0f,true);
   if(id==910105)yield return a.Foto("qa26-before-910105",c.decor.gameObject,1.1f,true);
  }
  a.Prova(Q34ArenaScope.OnlyExpectedLedger(SavesIsolados.Pasta),"QA41 no save","candidate ledger only");
 }
}}
