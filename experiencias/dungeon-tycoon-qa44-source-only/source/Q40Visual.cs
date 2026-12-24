// QA40: one isolated offscreen photograph, no delete, no save, no production behavior.
using System;using System.Linq;using System.Collections;using System.IO;using UnityEngine;
namespace RipMod {
using GridObjects=Pooling.GridObjects;
internal static class Q40Visual {
 public static IEnumerator Run(Arena a){
  if(!Arena.Ativa||!Arena.SomenteConstrucao||!Environment.GetCommandLineArgs().Contains("-ripQA40Visual")||SavesIsolados.Pasta==null||!string.Equals(Path.GetFullPath(SavesIsolados.Pasta),Path.GetFullPath(Path.Combine(Arena.Pasta,"saves")),StringComparison.OrdinalIgnoreCase)||!Q34ArenaScope.Fresh(SavesIsolados.Pasta)){a.Prova(false,"QA40 isolated fresh arena","guard");yield break;}
  if(!a.Quiescencia(Game.Instance.heroes.Count(h=>h!=null),0,"QA40 single visual fixture"))yield break;
  if(SystemInfo.graphicsDeviceType==UnityEngine.Rendering.GraphicsDeviceType.Null){a.Prova(false,"QA40 graphics device","UNTESTABLE: Null device");yield break;}
  QualitySettings.vSyncCount=0;Application.targetFrameRate=15;
  a.Prova(true,"QA40 graphics device","graphics backend present, offscreen camera only");
  Game.Instance.gameMode=Game.GameMode.BUILD;yield return Arena.Pausa(.4f);
  if(!Salas.PorId.TryGetValue(910005,out var d)||!GridObjects.byID.TryGetValue(910005,out var m)||!(m is Room)){a.Prova(false,"QA40 cafe model","UNTESTABLE fixture absent");yield break;}
  var room=Q39Rooms.Create(d,m,out var detail);a.Prova(room!=null&&room.isBuilt,"QA40 cafe native build",detail);if(room==null)yield break;
  yield return Arena.Pausa(3.5f);var owner=room.GetComponent<SalaRip>();
  if(owner==null||owner.decor==null){a.Prova(false,"QA40 cafe decor","UNTESTABLE decor absent");yield break;}
  var ready=d.Portas.Count(p=>{var w=owner.Parede(p);return w!=null&&w.HasDoor()&&w.myDoor!=null&&w.myDoor.buildPosition==owner.Cel(p);});
  a.Prova(ready==d.Portas.Count,"QA40 cafe doors","actual="+ready+" expected="+d.Portas.Count);
  yield return a.Foto("qa40-cafe-offscreen",owner.decor.gameObject,1.1f,true);
  a.Prova(Q34ArenaScope.OnlyExpectedLedger(SavesIsolados.Pasta),"QA40 no save","isolated candidate ledger only");
 }
}}
