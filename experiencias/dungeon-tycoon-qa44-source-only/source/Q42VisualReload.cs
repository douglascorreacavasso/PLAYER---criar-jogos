// QA42 photo-only historical synthetic save copy. No SaveGame, Delete or new game.
using System;using System.Linq;using System.Collections;using System.IO;using UnityEngine;
namespace RipMod {
internal static class Q42VisualReload {
 public static IEnumerator Run(Arena a){
  string p=SavesIsolados.Pasta;
  if(!Arena.Ativa||!Arena.SomenteConstrucao||!Environment.GetCommandLineArgs().Contains("-ripQA42PhotoReload")||p==null||!string.Equals(Path.GetFullPath(p),Path.GetFullPath(Path.Combine(Arena.Pasta,"saves")),StringComparison.OrdinalIgnoreCase)||!Directory.Exists(p)||Directory.GetFiles(p).Length!=1||Directory.GetFiles(p,"*",SearchOption.AllDirectories).Length!=3){a.Prova(false,"QA42 synthetic copy scope","guard");yield break;}
  var saves=SaveLoadUtils.GetSavesOrderedByDate().ToList();if(saves.Count!=1){a.Prova(false,"QA42 exact one save","unexpected count");yield break;}
  a.Prova(true,"QA42 isolated synthetic copy","one save + ledger files");
  if(SystemInfo.graphicsDeviceType==UnityEngine.Rendering.GraphicsDeviceType.Null){a.Prova(false,"QA42 graphics device","UNTESTABLE Null device");yield break;}
  QualitySettings.vSyncCount=0;Application.targetFrameRate=15;
  GameManager.Instance.LoadSave(saves[0]);yield return Arena.Pausa(1f);
  while(!(GameManager.state.ToString()=="IN_GAME"&&Game.Instance!=null&&Modelos.SaveCarregado))yield return Arena.Pausa(.25f);
  yield return Arena.Pausa(5f);a.Prova(true,"QA42 native load","synthetic copy only");
  if(!a.Quiescencia(Game.Instance.heroes.Count(h=>h!=null),0,"QA42 photo after load"))yield break;
  foreach(int id in new[]{910005,910105}){
   var rs=Dungeon.Instance.objects.rooms.Where(x=>x!=null&&x.info.id==id).ToList();if(rs.Count!=1){a.Prova(false,"QA42 loaded room "+id,"unexpected room count");continue;}
   var r=rs[0];var c=r.GetComponent<SalaRip>();if(c==null||c.decor==null){a.Prova(false,"QA42 decor "+id,"UNTESTABLE decor");continue;}
   bool exact=r.isBuilt&&r.guid!=Guid.Empty&&c.D.Portas.Count>0&&c.D.Portas.All(q=>{var w=c.Parede(q);return w!=null&&w.HasDoor()&&w.myDoor!=null&&w.myDoor.guid!=Guid.Empty&&w.myDoor.buildPosition==c.Cel(q)&&w.myDoor.MovedTimes==0&&Q26DoorOwnership.IsProtected(w.myDoor);});
   a.Prova(exact,"QA42 loaded owned door "+id,"exact GUID/slot/ledger");if(!exact)continue;
   yield return a.Foto("qa26-after-"+id,c.decor.gameObject,1.1f,true);
  }
 }
}}
