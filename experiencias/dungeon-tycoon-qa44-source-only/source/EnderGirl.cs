using System;
using System.Collections.Generic;
using System.Linq;
using UnityEngine;
using HarmonyLib;
using Pathfinding;
namespace RipMod {

public class EnderPassion : MonoBehaviour {
 // Custom effect, NOT a claimed native status. Happiness uses native satisfaction.
 public bool PaixaoExtrema=true;
 TextMesh label;
 void Start(){var o=new GameObject("RIP_PaixaoExtrema");o.transform.SetParent(transform,false);o.transform.localPosition=new Vector3(0,1.8f,0);label=o.AddComponent<TextMesh>();label.text="♥ PAIXÃO EXTREMA";label.color=new Color(1f,.25f,.65f);label.characterSize=.09f;label.fontSize=40;label.anchor=TextAnchor.MiddleCenter;label.alignment=TextAlignment.Center;}
 void LateUpdate(){if(label!=null&&Camera.main!=null)label.transform.rotation=Camera.main.transform.rotation;}
}

public class EnderGirlState : MonoBehaviour {
 public bool FirstHitConsumed;
 Enemy enemy;
 public void Init(Enemy e){enemy=e;}
 void OnEnable(){FirstHitConsumed=false;}
 float next;
 void Update(){
  if(enemy==null||!EnderGirl.Is(enemy)||!enemy.isAlive||Game.Instance==null||Game.Instance.gameMode!=Game.GameMode.PLAY||Time.time<next)return;
  next=Time.time+1f;enemy.shouldRoam=true;enemy.isDungeonWideEnemy=true;enemy.cantAttack=true;
  Q17PatrolDriver.Pulse(enemy);
 }
}

public static class EnderGirl {
 public const int Id=920004;
 public static bool Is(Entity e)=> e is Enemy x&&x!=null&&x.myMonsterData!=null&&x.myMonsterData.id==Id;
 public static void Init(Enemy e) {
  if(!Is(e))return;
  e.SetBaseDamage(0);e.damageMultiplier=0f;e.cantAttack=true;e.shouldRoam=true;e.isDungeonWideEnemy=true;
  if(e.health!=null){e.baseMaxHealth=e.myMonsterData.defense;e.health.maxValue=e.myMonsterData.defense;e.health.value=e.health.maxValue;}
  var s=e.GetComponent<EnderGirlState>()??e.gameObject.AddComponent<EnderGirlState>();s.Init(e);
 }
 static IEnumerable<(GraphNode node,double cost)> Edges(GraphNode n,ABPath path) {
  var edges=new List<(GraphNode,double)>();
  n.GetConnections(x=>{if(x==null||x.Destroyed||!x.Walkable||!path.CanTraverse(x))return;double dist=Vector3.Distance((Vector3)n.position,(Vector3)x.position)*1000d;edges.Add((x,dist+path.GetTraversalCost(x)));});return edges;
 }
 static readonly System.Reflection.MethodInfo UpdateRoom=AccessTools.Method(typeof(Entity),"UpdateCurrentlyInRoom");
 static bool DestinationValid(Hero h,Vector3 origin,Vector3 dest,out Room room) {
  room=null;
  if(Dungeon.Instance==null||Dungeon.Instance.objects==null||PathfindingUtils.Instance==null||!PathfindingUtils.Instance.IsInsideDungeon(dest))return false;
  if(Vector3.Distance(origin,dest)<1.5f)return false;
  var g=Dungeon.Instance.objects.grid; if(g==null)return false;
  var p=g.ToGridPosition(dest); if(!g.IsInGrid(p))return false;
  var cell=g.GetCellFromGridPosition(p);if(cell==null)return false;
  var rooms=cell.GetRoomsCellIsIn();if(rooms==null||rooms.Count!=1)return false;room=rooms.FirstOrDefault(r=>r!=null&&r.isBuilt);
  if(room==null||cell.cellObject!=null&&!(cell.cellObject is Room))return false;
  // Require solid walkable room, no exterior door/entrance/exit endpoint or drop.
  var entry=Dungeon.Instance.entrance;var exit=Dungeon.Instance.exit;
  if(entry!=null&&Vector3.Distance(entry.transform.position,dest)<1.5f||exit!=null&&Vector3.Distance(exit.transform.position,dest)<1.5f)return false;
  if(!Physics.Raycast(dest+Vector3.up*0.8f,Vector3.down,out var floor,1.15f,~0,QueryTriggerInteraction.Ignore)||Mathf.Abs(floor.point.y-dest.y)>.35f)return false;
  float r=Mathf.Max(.18f,h.pathfindingAgent.radius);float height=Mathf.Max(1.25f,r*2f+.25f);
  foreach(var col in Physics.OverlapCapsule(dest+Vector3.up*(r+.12f),dest+Vector3.up*(height-r+.12f),r,~0,QueryTriggerInteraction.Ignore)) {
   if(col==null||col.transform.IsChildOf(h.transform))continue;
   return false;
  }
  if(Game.Instance.heroes.Any(other=>other!=null&&other!=h&&other.isAlive&&Vector3.Distance(dest,other.transform.position)<r+.45f))return false;
  foreach(var other in UnityEngine.Object.FindObjectsOfType<Enemy>())if(other!=null&&other.isAlive&&Vector3.Distance(dest,other.transform.position)<r+.5f)return false;
  return true;
 }
 public static bool TryTeleport(Enemy enemy,Hero hero) {
  if(enemy==null||hero==null||!hero.isAlive||hero.isExiting||hero.isBeingCarried||hero.pathfindingAgent==null||hero.pathfindingAgent.pathfindingSeeker==null||AstarPath.active==null||UpdateRoom==null)return false;
  var seeker=hero.pathfindingAgent.pathfindingSeeker;
  var nn=NNConstraint.Walkable;nn.constrainTags=true;nn.tags=seeker.traversableTags;
  var a=AstarPath.active.GetNearest(enemy.transform.position,nn).node;
  var hb=AstarPath.active.GetNearest(hero.transform.position,nn).node;
  if(a==null||hb==null||Vector3.Distance((Vector3)a.position,enemy.transform.position)>1.5f||Vector3.Distance((Vector3)hb.position,hero.transform.position)>1.5f)return false;
  var path=ABPath.Construct(enemy.transform.position,hero.transform.position,null);path.Claim(enemy);
  try {
   path.enabledTags=seeker.traversableTags;path.tagPenalties=seeker.tagPenalties;path.traversalProvider=seeker.traversalProvider;
   if(!path.CanTraverse(a)||!path.CanTraverse(hb))return false;
   var cost=EnderRoute.Costs(a,n=>Edges(n,path),n=>n.NodeIndex);
   // One-way gates: ensure hero can reach selected destination, too.
   var hc=EnderRoute.Costs(hb,n=>Edges(n,path),n=>n.NodeIndex);
   foreach(var n in EnderRoute.Ranked(cost,x=>x.NodeIndex)) {
    var pos=(Vector3)n.position; if(!hc.ContainsKey(n)||n==hb||!DestinationValid(hero,enemy.transform.position,pos,out _))continue;
    // Stop native attack and path; native teleport clears path and updates transform.
    hero.AbortFight(enemy);hero.pathfindingAgent.StopMoving();hero.pathfindingAgent.ResetVelocity();hero.pathfindingAgent.Teleport(pos,true);
    UpdateRoom.Invoke(hero,null);
    bool ok=Vector3.Distance(hero.transform.position,pos)<.5f;
    Plugin.Log.LogInfo("RIP Ender Girl destino "+pos+" custo caminho "+cost[n]+" de "+cost.Count+" nós, teleportado="+ok);
    return ok;
   }
   Plugin.Log.LogWarning("RIP Ender Girl sem destino distante válido conectado; não teleportou");return false;
  }finally{path.Release(enemy);}
 }
 public static void Hit(Enemy enemy,Hero hero,float actual) {
  if(!Is(enemy)||hero==null)return;
  var state=enemy.GetComponent<EnderGirlState>();if(state==null||!EnderRule.FirstValidHit(state.FirstHitConsumed,true,hero.isAlive,false,actual))return;state.FirstHitConsumed=true;
  if(hero.satisfaction!=null){hero.AddSatisfaction(Mathf.Max(0,hero.satisfaction.maxValue-hero.satisfaction.value));hero.satisfaction.value=hero.satisfaction.maxValue;}
  if(hero.GetComponent<EnderPassion>()==null)hero.gameObject.AddComponent<EnderPassion>();
  Plugin.Log.LogInfo("RIP Ender Girl paixão custom e satisfação nativa máxima no primeiro golpe válido");
  TryTeleport(enemy,hero);
 }
}
[HarmonyPatch(typeof(Entity),"get_Damage")] static class P_EnderZero {
 static void Postfix(Entity __instance,ref float __result){if(EnderGirl.Is(__instance))__result=EnderRule.Damage();}
}
[HarmonyPatch(typeof(Hero),"TakeDamage")] static class P_EnderNoDamage {
 static void Prefix(Entity instigator,ref float damageAmount){if(EnderGirl.Is(instigator))damageAmount=EnderRule.Damage();}
}
[HarmonyPatch(typeof(Enemy),"TakeDamage")] static class P_EnderHit {
 static void Postfix(Enemy __instance,Entity instigator,bool isOverseerDamage,float __result) {
  if(isOverseerDamage||!(instigator is Hero h))return;
  try{EnderGirl.Hit(__instance,h,__result);}catch(Exception e){Plugin.Log.LogError("RIP Ender Girl golpe: "+e);}
 }
}

}


