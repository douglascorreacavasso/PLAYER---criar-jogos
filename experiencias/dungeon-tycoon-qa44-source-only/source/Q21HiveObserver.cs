using System;using System.Linq;using System.Collections.Generic;using HarmonyLib;using UnityEngine;using Newtonsoft.Json.Linq;
namespace RipMod {
// Read-only observation trial. Never changes an Entity.target, path, group, loot, energy or save.
public static class Q21HiveObserver {
 static string session;static int day=-1;static readonly Dictionary<string,Seen> seen=new Dictionary<string,Seen>();
 sealed class Seen {public Hero Witness;public GameObject Obj;public Enemy Enemy;public BaseInteractable Loot;public string Target;public Q20Rules.Kind Kind;}
 public static bool Enabled=>Environment.GetEnvironmentVariable("PLAYER_QA21_OBSERVE_ENABLE")=="1"&&Game.Instance!=null&&Dungeon.Instance!=null&&Game.Instance.dateTimeManager.dayStarted;
 static void Reset(){var g=Game.Instance;var d=g.dateTimeManager.daysElapsed;if(session!=g.guid||day!=d){seen.Clear();session=g.guid;day=d;}}
 static void Put(Hero h,GameObject obj,Enemy e,Q20Rules.Kind k,BaseInteractable loot=null){
  if(!Enabled||h==null||obj==null||!h.isAlive||h.isExiting)return;Reset();
  string target=(k==Q20Rules.Kind.Monster?"enemy-":"loot-")+obj.GetInstanceID();string key=h.GetInstanceID()+"|"+target;
  if(seen.Count>=256&&!seen.ContainsKey(key))return;
  seen[key]=new Seen{Witness=h,Obj=obj,Enemy=e,Loot=loot,Target=target,Kind=k};
 }
 public static void EnemyEncounter(Hero h,Enemy e){if(e!=null&&e.isAlive)Put(h,e.gameObject,e,Q20Rules.Kind.Monster);}
 public static void LootObserved(Entity entity,BaseInteractable target){
  var h=entity as Hero;if(h==null||target==null||!target.IsAvailable||!(target is LootBaseInteractable||target is LootQueueInteractable))return;
  Put(h,target.gameObject,null,Q20Rules.Kind.Treasure,target);
 }
 static Q20Rules.Cell Cell(Vector3 pos){var start=Salas.Chao.GetGridMetrics().worldPosGridBottomLeft;return new Q20Rules.Cell(Mathf.FloorToInt(pos.x-start.x),Mathf.FloorToInt(pos.z-start.z));}
 static bool Reach(Vector3 a,Vector3 b){if(AstarPath.active==null)return false;var x=AstarPath.active.GetNearest(a,Pathfinding.NNConstraint.Walkable).node;var y=AstarPath.active.GetNearest(b,Pathfinding.NNConstraint.Walkable).node;return x!=null&&y!=null&&x.Walkable&&y.Walkable&&Pathfinding.PathUtilities.IsPathPossible(x,y);}
 public static JObject Preview(){
  if(!Enabled)return new JObject{["enabled"]=false};Reset();
  var alive=Game.Instance.heroes.Where(h=>h!=null&&h.isAlive&&!h.isExiting&&h.group==null).ToArray();
  Hero[] hs=Array.Empty<Hero>();var known=new List<Q20Rules.Knowledge>();
  foreach(var s in seen.Values.Reverse()){
   if(s.Witness==null||!alive.Contains(s.Witness)||s.Obj==null||!s.Obj.activeInHierarchy||(s.Enemy!=null&&!s.Enemy.isAlive)||(s.Loot!=null&&!s.Loot.IsAvailable))continue;
   var pos=s.Obj.transform.position;if(!Reach(s.Witness.transform.position,pos))continue;
   var peers=alive.Where(h=>h!=s.Witness).OrderBy(h=>Vector3.Distance(h.transform.position,pos)).Take(24).Where(h=>Reach(h.transform.position,pos)).Take(3).ToArray();
   if(peers.Length!=3)continue;
   hs=new[]{s.Witness}.Concat(peers).ToArray();
   known.Add(new Q20Rules.Knowledge{Witness=s.Witness.GetInstanceID().ToString(),Target=s.Target,Kind=s.Kind,Position=Cell(pos),Day=day,Exists=true,Reachable=true});break;
  }
  var actors=hs.Select(h=>new Q20Rules.Actor{Id=h.GetInstanceID().ToString(),Alive=true,Pos=Cell(h.transform.position)}).ToArray();
  // Pure preview only, virtual charge callback does not touch PlayerStats.
  var hive=new Q20Rules.Hive();hive.Activate(day,true,_=>true);
  var obj=hive.Objectives(actors,known,day);
  return new JObject{["enabled"]=true,["actual_observations"]=seen.Count,["eligible_ungrouped"]=hs.Length,["validated_observations"]=known.Count(k=>k.Exists&&k.Reachable),["objective_proposals"]=obj.Count,["one_common_objective"]=obj.Count>0&&obj.Values.Distinct().Count()==1,["native_targets_modified"]=false,["native_groups_modified"]=false,["energy_charged"]=0,["scope"]="native observations - pure objective preview only"};
 }
}
[HarmonyPatch(typeof(Hero),"ProcessEnemyEncounter")] static class P_Q21ObserveEnemy {
 static void Postfix(Hero __instance,Enemy __0){if(Q21HiveObserver.Enabled)Seguro.Rodar("PLAYER QA21 observacao inimigo",()=>Q21HiveObserver.EnemyEncounter(__instance,__0));}
}
[HarmonyPatch(typeof(Entity),"Interact")] static class P_Q21ObserveLoot {
 static void Prefix(Entity __instance,BaseInteractable __0){if(Q21HiveObserver.Enabled)Seguro.Rodar("PLAYER QA21 observacao tesouro",()=>Q21HiveObserver.LootObserved(__instance,__0));}
}
[HarmonyPatch(typeof(Entity),"GetTarget")] static class P_Q21ObserveVisibleEnemy {
 static void Postfix(Entity __instance,Entity __result){if(Q21HiveObserver.Enabled&&__instance is Hero h&&__result is Enemy e)Seguro.Rodar("PLAYER QA21 inimigo visivel",()=>Q21HiveObserver.EnemyEncounter(h,e));}
}
}

