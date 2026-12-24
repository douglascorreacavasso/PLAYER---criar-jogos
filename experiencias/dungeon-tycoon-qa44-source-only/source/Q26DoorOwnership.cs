using System;
using System.Linq;
using HarmonyLib;
using UnityEngine;
namespace RipMod {
 public static class Q26DoorOwnership {
  static bool Unique(GridObject g){return g!=null&&g.guid!=Guid.Empty&&Dungeon.Instance!=null&&Dungeon.Instance.objects.all.Count(x=>x!=null&&x.guid==g.guid)==1;}
  static Q26DoorLedger.Entry Exact(SalaRip owner,PortaSala p,Door door){
   if(owner==null||p==null||door==null||owner.D==null||owner.Sala==null||door.info==null)return null;
   var d=owner.D;var room=owner.Sala;var cell=owner.Cel(p);var wall=owner.Parede(p);
   if(!Q26DoorLedger.Protect(room.isBuilt&&door.isBuilt&&d.Fixas&&!d.Composto,wall!=null&&wall.HasDoor()&&wall.myDoor==door,door.buildPosition==cell,door.info.id==d.IdPorta&&Salas.Ocultos.ContainsKey(door.info.id),Unique(door)&&Unique(room),door.MovedTimes,true))return null;
   return new Q26DoorLedger.Entry(door.guid,room.guid,door.info.id,cell.x,cell.y);
  }
  // Called only from successful native helper creation, never preview, existing door or reload interpretation.
  public static bool RecordCreated(SalaRip owner,PortaSala p,Door created){
   try{
    if(!Salas.Pronto||Game.Instance==null)return false;
    var e=Exact(owner,p,created);if(e==null)return false;
    if(!Q26DoorLedger.Record(SavesIsolados.Pasta,Game.Instance.guid,e)){
     Plugin.Log.LogWarning("PLAYER QA26: fixed door ownership not recorded; deletion not protected.");return false;
    }
    return true;
   }catch{return false;}
  }
  public static bool IsProtected(Door door){
   try{
    if(door==null||!Salas.Pronto||Game.Instance==null||Dungeon.Instance==null||door.MovedTimes!=0)return false;
    var matches=Dungeon.Instance.objects.rooms.Where(r=>r!=null&&r.isBuilt).Select(r=>r.GetComponent<SalaRip>()).Where(r=>r!=null&&r.D!=null&&r.D.Fixas&&!r.D.Composto).SelectMany(r=>r.D.Portas.Select(p=>Exact(r,p,door))).Where(e=>e!=null).ToList();
    if(matches.Count!=1)return false;
    return Q26DoorLedger.Owns(SavesIsolados.Pasta,Game.Instance.guid,matches[0]);
   }catch{return false;}
  }
 }
 // Narrow UI-only prefix; native Door.Delete/Room.Delete, move and user/compound doors unchanged.
 [HarmonyPatch(typeof(GridObjectActions),"OnClickDelete")] static class P_Q26FixedDoorDelete {
  static bool Prefix(GridObjectActions __instance){
   try{var field=AccessTools.Field(typeof(GridObjectActions),"selectedGameObject");var door=field?.GetValue(__instance) as Door;
    if(!Q26DoorOwnership.IsProtected(door))return true;
    Salas.Aviso("Porta fixa vinculada ao comodo. Remova o comodo, nao esta porta isoladamente.");return false;
   }catch{return true;}
  }
 }
}
