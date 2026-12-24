using System;
using System.Linq;
using UnityEngine;
namespace RipMod {
// Native random room waypoint returned null in seed83. This driver selects an actual
// validated reachable destination from existing native rooms, never teleports an actor.
public class Q17PatrolDriver : MonoBehaviour {
 Enemy enemy;float next,deadline;bool pending;int cursor,token;
 public static void Pulse(Enemy e){if(e==null)return;var d=e.GetComponent<Q17PatrolDriver>()??e.gameObject.AddComponent<Q17PatrolDriver>();d.enemy=e;d.Tick();}
 void Tick(){
  if(enemy==null||!enemy.isAlive||enemy.recovering||enemy.stunned||enemy.isMoving||Game.Instance==null||Game.Instance.gameMode!=Game.GameMode.PLAY||enemy.pathfindingAgent==null||!enemy.pathfindingAgent.canMove||Time.realtimeSinceStartup<next)return;
  if(pending){if(Time.realtimeSinceStartup<deadline)return;pending=false;token++;next=Time.realtimeSinceStartup+1;return;}
  next=Time.realtimeSinceStartup+1.5f;var rooms=Dungeon.Instance?.objects?.rooms;if(rooms==null)return;var current=enemy.currentlyInRoom;
  // Current room is preferred on alternating turns; different connected rooms are visited when available.
  var order=rooms.Where(r=>r!=null&&r.isBuilt).OrderBy(r=>cursor%2==0?(r==current?1:0):(r==current?0:1)).ThenBy(r=>r.GetInstanceID()).ToList();if(order.Count==0)return;cursor++;
  var from=enemy.transform.position;
  foreach(var r in order){
   var candidates=Q17Nav.RoomCells(enemy,r,enemy).Where(p=>Vector3.Distance(from,p)>=1.25f).OrderBy(p=>Mathf.Abs(Vector3.Distance(from,p)-5f)).Take(8).ToList();
   var npc=r.GetRandomPositionInRoom();if(npc.HasValue&&Q17Nav.Walkable(enemy,npc.Value,r,enemy)&&Vector3.Distance(from,npc.Value)>=1.25f)candidates.Insert(0,npc.Value);
   foreach(var p in candidates.Distinct()){
    if(!Q17Rules.PatrolCandidate(Vector3.Distance(from,p),Q17Nav.Walkable(enemy,p,r,enemy),Q17Nav.Reach(enemy,from,p)))continue;
    pending=true;int ticket=++token;deadline=Time.realtimeSinceStartup+15f;var destination=p;
    enemy.pathfindingAgent.ExistsValidPathToPosition(destination,ok=>{
     if(this==null||ticket!=token)return;if(enemy==null||!enemy.isAlive||enemy.pathfindingAgent==null||!enemy.pathfindingAgent.canMove||Game.Instance==null||Game.Instance.gameMode!=Game.GameMode.PLAY){pending=false;return;}
     if(!ok||!Q17Nav.Walkable(enemy,destination,r,enemy)){pending=false;token++;next=Time.realtimeSinceStartup+1;return;}
     enemy.roaming=false; // stop stale native idle coroutine only; navigation remains native
     enemy.GoToPosition(destination,arrived=>{if(this==null||ticket!=token)return;pending=false;next=Time.realtimeSinceStartup+1.5f;Plugin.Log.LogInfo("RIP QA17R patrulha callback="+arrived+" destino="+destination);});
    });return;
   }
  }
  Plugin.Log.LogWarning("RIP QA17R sem destino de patrulha legal; nao moveu ator");
 }
 void OnDisable(){pending=false;token++;}
}
}

