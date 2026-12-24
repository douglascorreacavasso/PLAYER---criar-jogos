using System;
using System.Collections.Generic;
using System.Linq;
using System.IO;
using HarmonyLib;
using Newtonsoft.Json;
using Pathfinding;
using UnityEngine;
namespace RipMod {
// Native engine remains authoritative for entities, movement, health, damage and loot.
public static class Q17Profile {
 public static int Id(Entity e)=>e is Enemy x&&x!=null&&x.myMonsterData!=null?x.myMonsterData.id:0;
 public static MonsterScriptableObject Base(int id,MonsterScriptableObject fallback,IEnumerable<MonsterScriptableObject> all) {
  if(!Q17Rules.IsId(id))return fallback;
  var regular=all.Where(x=>x!=null&&x.id<920000&&x.monsterPrefab!=null&&(int)x.rarity!=4).ToList();
  if(id==Q17Rules.Mutant){var exact=regular.Where(x=>x.attack==18).OrderBy(x=>x.id).FirstOrDefault();if(exact==null)Plugin.Log.LogWarning("RIP QA17 Mutant: nenhuma base nativa ataque 18; referência mais próxima explicitada");return exact??regular.OrderBy(x=>Math.Abs(x.attack-18)).ThenBy(x=>x.id).FirstOrDefault()??fallback;}
  if(id==Q17Rules.Hay||id==Q17Rules.Cat){int lv=id==Q17Rules.Hay?6:13;var exact=regular.Where(x=>x.level==lv).OrderBy(x=>x.id).FirstOrDefault();return exact??regular.OrderBy(x=>Math.Abs(x.level-lv)).ThenBy(x=>x.id).FirstOrDefault()??fallback;}
  return fallback;
 }
 public static void Configure(int id,MonsterScriptableObject native,MonsterScriptableObject data){
  if(!Q17Rules.IsId(id))return;
  if(id==Q17Rules.Hay||id==Q17Rules.Cat){int lv=id==Q17Rules.Hay?6:13;data.assignedTo=null;data.assignedSpawnerGuid=Guid.Empty;if(data.level!=lv)data.ChangeLevel(lv);}
  data.defense=Q17Rules.HP(id,id==Q17Rules.Hay||id==Q17Rules.Cat?data.defense:native.defense);
  if(id==Q17Rules.Hay)data.attack=0; if(id==Q17Rules.Mutant)data.attack=18; if(id==Q17Rules.Titan)data.attack=20;
  Plugin.Log.LogInfo("RIP QA17 id="+id+" base "+native.id+" "+native.name+" LV "+native.level+" ataque "+native.attack+" HP "+native.defense+" => LV "+data.level+" ataque "+data.attack+" HP "+data.defense);
 }
}
public static class Q17Ledger {
 static readonly object Sync=new object();static Dictionary<string,int> claims;static string loaded;
 static string FilePath(){if(string.IsNullOrEmpty(SavesIsolados.Pasta))return null;return System.IO.Path.Combine(SavesIsolados.Pasta,"RIP_ledger","hay-stages.json");}
 public static string Key(Enemy e)=>Key(e?.myMonsterData); public static string Key(MonsterScriptableObject data){var game=Game.Instance;if(game==null||game.dateTimeManager==null||data==null||data.assignedSpawnerGuid==Guid.Empty||string.IsNullOrEmpty(game.guid))return null;return game.guid+"/"+data.assignedSpawnerGuid+"/"+game.dateTimeManager.daysElapsed;}
 static bool Load(){var path=FilePath();if(string.IsNullOrEmpty(path))return false;if(loaded==path&&claims!=null)return true;try{claims=File.Exists(path)?JsonConvert.DeserializeObject<Dictionary<string,int>>(File.ReadAllText(path)):new Dictionary<string,int>();if(claims==null||claims.Any(x=>x.Value<0||x.Value>4))return false;loaded=path;return true;}catch(Exception ex){Plugin.Log.LogError("RIP Hay ledger: "+ex);return false;}}
 public static int Stage(string key){lock(Sync){if(key==null||!Load())return -1;return claims.TryGetValue(key,out var x)?x:0;}}
 public static bool Claim(string key,int stage){lock(Sync){if(key==null||!Load())return false;if(!Q17Rules.TryClaim(key,stage,claims,out var next))return false;try{var path=FilePath();Directory.CreateDirectory(System.IO.Path.GetDirectoryName(path));var temp=path+".tmp";File.WriteAllText(temp,JsonConvert.SerializeObject(next));if(File.Exists(path))File.Replace(temp,path,null);else File.Move(temp,path);claims=next;return true;}catch(Exception ex){Plugin.Log.LogError("RIP Hay ledger recusou recompensa: "+ex);return false;}}}
}
public static class Q17Nav {
 static readonly System.Reflection.MethodInfo UpdateRoom=AccessTools.Method(typeof(Entity),"UpdateCurrentlyInRoom");
 public static bool RoomUpdate(Entity e){if(UpdateRoom==null)return false;UpdateRoom.Invoke(e,null);return true;}
 public static bool Walkable(Entity actor,Vector3 pos,Room explicitRoom=null,Entity ignore=null,bool occupied=true){
  if(actor==null||actor.pathfindingAgent==null||Dungeon.Instance==null||PathfindingUtils.Instance==null||!PathfindingUtils.Instance.IsInsideDungeon(pos)||AstarPath.active==null)return false;
  var grid=Dungeon.Instance.objects.grid;var p=grid.ToGridPosition(pos);if(!grid.IsInGrid(p))return false;var c=grid.GetCellFromGridPosition(p);if(c==null)return false;
  var rooms=c.GetRoomsCellIsIn();if(rooms==null||rooms.Count!=1||rooms[0]==null||!rooms[0].isBuilt||(explicitRoom!=null&&rooms[0]!=explicitRoom))return false;
  if(c.cellObject!=null&&!(c.cellObject is Room))return false;
  var seeker=actor.pathfindingAgent.pathfindingSeeker;if(seeker==null)return false;
  var nn=NNConstraint.Walkable;nn.constrainTags=true;nn.tags=seeker.traversableTags;var n=AstarPath.active.GetNearest(pos,nn).node;
  if(n==null||!n.Walkable||Vector3.Distance((Vector3)n.position,pos)>.6f)return false;
  if(!Physics.Raycast(pos+Vector3.up*.8f,Vector3.down,out var hit,1.2f,~0,QueryTriggerInteraction.Ignore)||Mathf.Abs(hit.point.y-pos.y)>.4f)return false;
  float radius=Mathf.Max(.18f,actor.pathfindingAgent.radius);foreach(var col in Physics.OverlapCapsule(pos+Vector3.up*(radius+.12f),pos+Vector3.up*Mathf.Max(.95f,radius+.25f),radius,~0,QueryTriggerInteraction.Ignore)){
   if(col==null||col.transform.IsChildOf(actor.transform)||(ignore!=null&&col.transform.IsChildOf(ignore.transform)))continue;return false;}
  if(occupied&&Game.Instance.heroes.Any(h=>h!=null&&h!=actor&&h!=ignore&&h.isAlive&&Vector3.Distance(h.transform.position,pos)<radius+.4f))return false;
  return true;
 }
 public static IEnumerable<Vector3> RoomCells(Entity actor,Room room,Entity ignore=null){
  if(room==null||!room.isBuilt||room.cells==null)yield break;var g=Dungeon.Instance.objects.grid;
  foreach(var c in room.cells){if(c==null)continue;var p=g.GetWorldPosition(c.GetPosition());var nn=NNConstraint.Walkable;nn.constrainTags=true;nn.tags=actor.pathfindingAgent.pathfindingSeeker.traversableTags;var n=AstarPath.active.GetNearest(p,nn).node;if(n==null)continue;var dest=(Vector3)n.position;if(Vector3.Distance(p,dest)>.9f||!Walkable(actor,dest,room,ignore))continue;yield return dest;}
 }
 public static bool Reach(Entity actor,Vector3 from,Vector3 to){
  if(AstarPath.active==null||actor==null||actor.pathfindingAgent==null||actor.pathfindingAgent.pathfindingSeeker==null)return false;
  var seeker=actor.pathfindingAgent.pathfindingSeeker;var n=NNConstraint.Walkable;n.constrainTags=true;n.tags=seeker.traversableTags;var a=AstarPath.active.GetNearest(from,n).node;var b=AstarPath.active.GetNearest(to,n).node;if(a==null||b==null)return false;
  var path=ABPath.Construct(from,to,null);path.Claim(actor);
  try{path.enabledTags=seeker.traversableTags;path.traversalProvider=seeker.traversalProvider;path.tagPenalties=seeker.tagPenalties;if(!path.CanTraverse(a)||!path.CanTraverse(b))return false;var q=new Queue<GraphNode>();var seen=new HashSet<GraphNode>();q.Enqueue(a);seen.Add(a);while(q.Count!=0){var v=q.Dequeue();if(v==b)return true;v.GetConnections(x=>{if(x!=null&&!x.Destroyed&&x.Walkable&&path.CanTraverse(x)&&seen.Add(x))q.Enqueue(x);});}return false;}finally{path.Release(actor);}
 }
 public static bool ClearRay(Entity self,Hero h,Vector3 start,Vector3 end){foreach(var v in Physics.RaycastAll(start,(end-start).normalized,Vector3.Distance(start,end),~0,QueryTriggerInteraction.Ignore)){var c=v.collider;if(c!=null&&!c.transform.IsChildOf(self.transform)&&!c.transform.IsChildOf(h.transform))return false;}return true;}
}
public class Q17Monster : MonoBehaviour {
 public Enemy E;public int Id,Stage;public bool Died,XPDone,GoldDone,CustomHit,Flee,Stopped,Transporting,TransportFinished,FireFit=true; public string HayKey;public Room Home;
 public Hero LastHero;public float LastDamage;public int RewardBase;
 public static readonly HashSet<Hero> TrainCargo=new HashSet<Hero>();
 public static readonly HashSet<Spawner> DeathSpawners=new HashSet<Spawner>();
 public static readonly Dictionary<Spawner,Q17Monster> LiveHay=new Dictionary<Spawner,Q17Monster>();
 float next,attackAt,deadline;int attackMode;Hero aim;Transform head,fitModel;bool fitAttempted;Vector3 desiredScale,desiredClickSize,desiredClickCenter;Vector3 beamDir;GameObject effect;
 public class Cargo {public Hero H;public Transform Parent;public Vector3 Origin;public bool CanMove,CantAttack;public Collider[] Col;public bool[] Enabled;}
 readonly List<Cargo> cargo=new List<Cargo>();static readonly System.Reflection.MethodInfo StartCarry=AccessTools.Method(typeof(Hero),"OnStartCarry");
 public void Init(Enemy e){E=e;Id=Q17Profile.Id(e);Home=e.currentlyInRoom??Spawn(e)?.containingRoom;RewardBase=e.loot?.value??0;
  if(Id==Q17Rules.Hay){HayKey=Q17Ledger.Key(e);int s=Q17Ledger.Stage(HayKey);Stage=s;var sp=Spawn(e);if(sp!=null)LiveHay[sp]=this;E.cantAttack=true;E.SetBaseDamage(0);E.damageMultiplier=0;E.shouldRoam=true;E.isDungeonWideEnemy=true;}
  if(Id==Q17Rules.Dragon){E.shouldRoam=false;E.cantAttack=true;if(E.pathfindingAgent!=null){E.pathfindingAgent.StopMoving();E.pathfindingAgent.canMove=false;}FitDragon();head=E.GetComponentsInChildren<Transform>(true).FirstOrDefault(t=>t.name.EndsWith("jaw_0",StringComparison.OrdinalIgnoreCase))??E.GetComponentsInChildren<Transform>(true).FirstOrDefault(t=>t.name.Contains("head_8"));}
  if(Id==Q17Rules.Titan){E.cantAttack=true;E.Speed=Mathf.Max(E.Speed,E.baseSpeed*1.7f);E.shouldRoam=true;}
  if(Id==Q17Rules.Train){E.shouldRoam=true;E.isDungeonWideEnemy=true;E.cantAttack=true;}
 }
 static Spawner Spawn(Enemy e)=>Traverse.Create(e).Field("mySpawner").GetValue<Spawner>();
 void FitDragon(){
  var model=E.model??E.transform;var v=model.Find("RIP_Modelo_dragon");
  if(v==null||Home==null||Home.cells==null){FireFit=false;return;}
  if(fitAttempted&&fitModel==v)return;fitAttempted=true;fitModel=v;desiredScale=v.localScale;
  var cd=Traverse.Create(E).Field("clickDetector").GetValue<BoxCollider>();if(cd!=null){desiredClickSize=cd.size;desiredClickCenter=cd.center;}
  var grid=Dungeon.Instance.objects.grid;var points=Home.cells.Select(c=>grid.GetWorldPosition(c.GetPosition())).ToList();
  if(points.Count==0){FireFit=false;return;}
  var rs=v.GetComponentsInChildren<Renderer>(true);if(rs.Length==0){FireFit=false;return;}
  Bounds BoundsWorld(){var b=rs[0].bounds;foreach(var r in rs.Skip(1))b.Encapsulate(r.bounds);return b;}
  var lo=new Vector3(points.Min(p=>p.x)-.45f,points.Min(p=>p.y)-.05f,points.Min(p=>p.z)-.45f);
  var hi=new Vector3(points.Max(p=>p.x)+.45f,lo.y+Mathf.Max(1f,Salas.AlturaMuro()),points.Max(p=>p.z)+.45f);
  var orig=BoundsWorld();var pos=E.transform.position;float floor=points.Min(p=>p.y)+.02f;
  double ratio=Q17Rules.DragonFactor(orig.size.x,orig.size.y,orig.size.z,pos.x-lo.x,hi.x-pos.x,pos.z-lo.z,hi.z-pos.z,hi.y-floor);
  // Absolute scale from immutable desired model: repeated native LoadMonsterData is idempotent.
  if(ratio>=.1){float k=(float)ratio;v.localScale=desiredScale*k;var now=BoundsWorld();v.position+=new Vector3(pos.x-now.center.x,floor-now.min.y,pos.z-now.center.z);if(cd!=null){cd.size=desiredClickSize*k;cd.center=desiredClickCenter*k;}
   var final=BoundsWorld();FireFit=Q17Rules.DragonFits(final.min.x,final.min.y,final.min.z,final.max.x,final.max.y,final.max.z,lo.x,lo.y,lo.z,hi.x,hi.y,hi.z);}
  else FireFit=false;
  Plugin.Log.LogInfo("RIP Dragon QA17R escala solicitada10x, fator "+ratio.ToString("0.000")+" bounds legal="+FireFit);
  if(!FireFit){v.gameObject.SetActive(false);if(cd!=null){cd.size=desiredClickSize*.1f;cd.center=desiredClickCenter*.1f;}foreach(var renderer in model.GetComponentsInChildren<Renderer>(true))if(!renderer.transform.IsChildOf(v)&&!RModelo.Pular(renderer))renderer.enabled=true;E.cantAttack=true;E.InvalidateRendererCache();Plugin.Log.LogWarning("RIP Dragon sem footprint legal, visual nativo restaurado e fogo abstido");}
 }
 void Update(){if(E==null||!E.isAlive||Game.Instance==null||Game.Instance.gameMode!=Game.GameMode.PLAY){Release(true);return;}if(Transporting){CarryTick();return;}if(Time.time<next)return;next=Time.time+.2f;
  if(Id==Q17Rules.Hay){if(Flee||Stopped)return;Patrol();Push();}
  if(Id==Q17Rules.Dragon||Id==Q17Rules.Titan){if(Id==Q17Rules.Dragon){if(E.pathfindingAgent!=null){E.pathfindingAgent.StopMoving();E.pathfindingAgent.canMove=false;}E.shouldRoam=false;}else if(aim==null)Patrol();AttackTick();}
  if(Id==Q17Rules.Train){Patrol();if(!TransportFinished)Capture();}
 }
 void Patrol(){Q17PatrolDriver.Pulse(E);}
 float pushAt;
 void Push(){if(Time.time<pushAt||E.currentlyInRoom==null)return;pushAt=Time.time+1.5f;foreach(var h in Game.Instance.heroes.Where(h=>h!=null&&h.isAlive&&!h.isExiting&&!h.isBeingCarried&&h.currentlyInRoom==E.currentlyInRoom&&Vector3.Distance(h.transform.position,E.transform.position)<1f).ToArray()){
  var p=h.transform.position+(h.transform.position-E.transform.position).normalized*1.0f;if(Q17Nav.Walkable(h,p,null,E)&&Q17Nav.Reach(h,h.transform.position,p)){h.AbortFight(E);h.GoToPosition(p,null);}}}
 public static void Split(Q17Monster old){if(old==null||old.E==null||!Q17Rules.NextHay(old.Stage)||Game.Instance==null||Game.Instance.gameMode!=Game.GameMode.PLAY)return;var e=old.E;var sp=Spawn(e);if(sp==null||Q17Ledger.Stage(old.HayKey)!=old.Stage+1)return;
  Room dstRoom=null;Vector3 dst=default,start=default;bool found=false;
  var source=e.currentlyInRoom??old.Home;
  if(source==null)return;
  foreach(var pos in Q17Nav.RoomCells(e,source,e)){if(Vector3.Distance(pos,e.transform.position)>2.5f)continue;foreach(var r in Dungeon.Instance.objects.rooms.Where(r=>r!=null&&r!=source&&r.isBuilt)){foreach(var v in Q17Nav.RoomCells(e,r,e)){if(Q17Nav.Reach(e,pos,v)){start=pos;dst=v;dstRoom=r;found=true;break;}}if(found)break;}if(found)break;}
  if(!found){Plugin.Log.LogWarning("RIP Hay fuga cancelada: sem segundo cômodo acessível e célula segura");return;}
  var go=UnityEngine.Object.Instantiate(e.myMonsterData.monsterPrefab.gameObject,start,e.transform.rotation);var child=go.GetComponent<Enemy>();child.LoadSpawnerData(sp);child.myMonsterData=e.myMonsterData;child.LoadMonsterData();var st=child.GetComponent<Q17Monster>();if(st==null)return;st.Stage=old.Stage+1;st.Flee=true;st.E.Speed=Mathf.Max(child.Speed,child.baseSpeed*1.7f);sp.myMonster=go;
  child.GoToPosition(dst,ok=>{if(st==null||child==null)return;st.Flee=false;st.Stopped=true;child.shouldRoam=false;child.pathfindingAgent?.StopMoving();if(!ok||child.currentlyInRoom!=dstRoom)Plugin.Log.LogWarning("RIP Hay: fuga interrompida sem confirmar chegada");});
 }
 void AttackTick(){var heroes=Game.Instance.heroes.Where(h=>h!=null&&h.isAlive&&!h.isBeingCarried&&h.currentlyInRoom==E.currentlyInRoom).ToList();if(E.currentlyInRoom==null||heroes.Count==0){aim=null;return;}
  if(aim==null){aim=heroes.OrderBy(h=>Vector3.Distance(E.transform.position,h.transform.position)).First();if(Id==Q17Rules.Dragon&&(head==null||!FireFit)){aim=null;return;}var origin=Id==Q17Rules.Dragon?head.position:E.transform.position+Vector3.up*.8f;beamDir=(aim.transform.position+Vector3.up*.7f-origin).normalized;if(Id==Q17Rules.Titan)attackMode=(attackMode+1)%3;attackAt=Time.time+.65f;Show(origin,beamDir,Id==Q17Rules.Dragon?6f:3f,Color.yellow,.55f);return;}
  if(Time.time<attackAt)return;var from=Id==Q17Rules.Dragon&&head!=null?head.position:E.transform.position+Vector3.up*.8f;float range=Id==Q17Rules.Dragon?6f:attackMode==0?2.2f:attackMode==1?4f:3f;float mindot=Id==Q17Rules.Dragon?.85f:attackMode==0?-1f:attackMode==1?.96f:.65f;Show(from,beamDir,range,Id==Q17Rules.Dragon?new Color(1,.2f,.04f):Color.cyan,.5f);
  CustomHit=true;try{foreach(var h in heroes){var delta=h.transform.position+Vector3.up*.7f-from;if(Q17Rules.InCone(Vector3.Dot(beamDir,delta.normalized),delta.magnitude,range,mindot)&&Q17Nav.ClearRay(E,h,from,h.transform.position+Vector3.up*.7f))h.TakeDamage(Id==Q17Rules.Titan?20:E.myMonsterData.attack,E,false);}}finally{CustomHit=false;aim=null;next=Time.time+(Id==Q17Rules.Dragon?2.6f:1.4f);}
 }
 void Show(Vector3 from,Vector3 dir,float range,Color color,float duration){var shader=Shader.Find("Sprites/Default");if(shader==null)return;var g=new GameObject("RIP_Q17_telegraph");var lr=g.AddComponent<LineRenderer>();var mat=new Material(shader);lr.material=mat;lr.startColor=lr.endColor=color;lr.startWidth=.12f;lr.endWidth=.9f;lr.positionCount=2;lr.SetPosition(0,from);lr.SetPosition(1,from+dir*range);Destroy(g,duration);Destroy(mat,duration);}
 List<Vector3> Reserve(Room room,List<Hero> heroes){var chosen=new List<Vector3>();foreach(var h in heroes){bool found=false;foreach(var p in Q17Nav.RoomCells(h,room,null).OrderBy(p=>Vector3.Distance(p,E.transform.position))){if(chosen.Any(q=>Vector3.Distance(q,p)<.85f))continue;chosen.Add(p);found=true;break;}if(!found)return null;}return chosen;}
 void Capture(){if(StartCarry==null||Home==null||E.currentlyInRoom==null)return;var targets=Game.Instance.heroes.Where(h=>h!=null&&h.isAlive&&!h.isBeingCarried&&!h.isExiting&&h.pathfindingAgent!=null&&h.currentlyInRoom==E.currentlyInRoom&&Vector3.Distance(h.transform.position,E.transform.position)<1.3f).Take(Q17Rules.MaxCargo).ToList();if(targets.Count==0)return;var slots=Reserve(Home,targets);if(slots==null||!Q17Nav.Reach(E,E.transform.position,slots[0]))return;
  Transporting=true;deadline=Time.realtimeSinceStartup+20f;
  try{foreach(var h in targets){var cols=h.GetComponentsInChildren<Collider>(true);var c=new Cargo{H=h,Parent=h.transform.parent,Origin=h.transform.position,CanMove=h.pathfindingAgent.canMove,CantAttack=h.cantAttack,Col=cols,Enabled=cols.Select(x=>x.enabled).ToArray()};cargo.Add(c);h.AbortFight(E);h.LeaveFightingSpot();h.pathfindingAgent.StopMoving();StartCarry.Invoke(h,null);TrainCargo.Add(h);h.transform.SetParent(E.transform,true);h.transform.localPosition=new Vector3((cargo.Count-1)%2*.5f-.25f,.7f,-((cargo.Count-1)/2)*.65f-.2f);}
   E.pathfindingAgent.StopMoving();E.GoToPosition(slots[0],ok=>{if(this!=null&&Transporting)Release(!ok);});
  }catch(Exception x){Plugin.Log.LogError("RIP Train captura: "+x);Release(true);}
 }
 void CarryTick(){if(Q17Rules.AbortTransport(E!=null&&E.isAlive,Home!=null&&Home.isBuilt,cargo.All(c=>c.H!=null&&c.H.isAlive),Time.realtimeSinceStartup,deadline)){Release(true);return;}if(E.currentlyInRoom==Home&&Vector3.Distance(E.transform.position,Home.centerPosition)<2f)Release(false);}
 void Release(bool abort){if(!Transporting&&cargo.Count==0)return;var list=cargo.Where(c=>c.H!=null).ToList();var slots=!abort&&Home!=null&&Home.isBuilt?Reserve(Home,list.Select(c=>c.H).ToList()):null;bool success=slots!=null&&E!=null&&E.currentlyInRoom==Home;
  for(int i=0;i<list.Count;i++){var c=list[i];var h=c.H;Vector3 p=success?slots[i]:c.Origin;
   try{h.transform.SetParent(c.Parent,true);bool valid=Q17Nav.Walkable(h,p,null,E);if(!valid){var rooms=Dungeon.Instance?.objects?.rooms;if(rooms!=null)foreach(var room in rooms.Where(r=>r!=null&&r.isBuilt)){foreach(var alt in Q17Nav.RoomCells(h,room,E)){if(Q17Nav.Reach(h,h.transform.position,alt)){p=alt;valid=true;break;}}if(valid)break;}}if(valid)h.transform.position=p;h.OnEndCarry();if(valid){h.pathfindingAgent.Teleport(p,true);Q17Nav.RoomUpdate(h);}else Plugin.Log.LogWarning("RIP Train fallback sem piso válido: restituiu controles nativos, sem forçar teleport");}
   catch(Exception ex){Plugin.Log.LogError("RIP Train cleanup "+ex);}
   finally{TrainCargo.Remove(h);if(h!=null){h.isBeingCarried=false;h.cantAttack=c.CantAttack;if(h.pathfindingAgent!=null)h.pathfindingAgent.canMove=c.CanMove;for(int n=0;n<c.Col.Length;n++)if(c.Col[n]!=null)c.Col[n].enabled=c.Enabled[n];}}}
  cargo.Clear();Transporting=false;if(success){TransportFinished=true;E.cantAttack=false;}else if(E!=null){E.cantAttack=true;Plugin.Log.LogWarning("RIP Train liberou carga por fallback; ataque continua desativado");}if(E!=null&&E.pathfindingAgent!=null)E.pathfindingAgent.StopMoving();}
 void OnDisable(){Release(true);} void OnDestroy(){Release(true);}
 public static void DeathBegin(Q17Monster m){m.Died=true;if(m.Id==Q17Rules.Hay){var s=Spawn(m.E);if(s!=null)DeathSpawners.Add(s);bool claim=Q17Ledger.Claim(m.HayKey,m.Stage);if(!claim){m.Stage=4;m.RewardBase=0;m.E.InitLoot(0,0);}else m.E.InitLoot(Q17Rules.Reward(m.RewardBase,Q17Rules.Gold(m.Id)),Q17Rules.Reward(m.RewardBase,Q17Rules.Gold(m.Id)));}else{int g=Q17Rules.Reward(m.RewardBase,Q17Rules.Gold(m.Id));m.E.InitLoot(g,g);}m.Release(true);}
 public static void DeathEnd(Q17Monster m){if(m.Id!=Q17Rules.Hay)return;var s=Spawn(m.E);if(s!=null)DeathSpawners.Remove(s);Split(m);}
}
[HarmonyPatch(typeof(Entity),"get_Damage")] static class Q17Damage{
 static void Postfix(Entity __instance,ref float __result){int id=Q17Profile.Id(__instance);if(id==Q17Rules.Hay||id==Q17Rules.Dragon||id==Q17Rules.Titan||id==Q17Rules.Train&&__instance.GetComponent<Q17Monster>() is Q17Monster st&&!st.TransportFinished)__result=0;}
}
[HarmonyPatch(typeof(Hero),"TakeDamage")] static class Q17HeroDamage{
 static bool Prefix(Hero __instance,Entity instigator,ref float __result){if(Q17Monster.TrainCargo.Contains(__instance)){__result=0;return false;}int id=Q17Profile.Id(instigator);var s=instigator!=null?instigator.GetComponent<Q17Monster>():null;if(id==Q17Rules.Hay||(id==Q17Rules.Dragon||id==Q17Rules.Titan)&&(s==null||!s.CustomHit)||id==Q17Rules.Train&&(s==null||s.Transporting||!s.TransportFinished)){__result=0;return false;}return true;}
}
[HarmonyPatch(typeof(Entity),"get_invulnerable")] static class Q17TrainShield{static void Postfix(Entity __instance,ref bool __result){if(__instance is Hero h&&Q17Monster.TrainCargo.Contains(h)||Q17Profile.Id(__instance)==Q17Rules.Train&&__instance.GetComponent<Q17Monster>() is Q17Monster s&&s.Transporting)__result=true;}}
[HarmonyPatch(typeof(Enemy),"TakeDamage")] static class Q17LastHit{static void Prefix(Enemy __instance,Entity instigator,float damageAmount){var s=__instance.GetComponent<Q17Monster>();if(s!=null){s.LastHero=instigator as Hero;s.LastDamage=damageAmount;}}}
[HarmonyPatch(typeof(Enemy),"Death")] static class Q17Death{
 static bool Prefix(Enemy __instance,out Q17Monster __state){__state=__instance.GetComponent<Q17Monster>();if(__state==null)return true;if(__state.Died){__state=null;return false;}Q17Monster.DeathBegin(__state);return true;}
 static void Postfix(Q17Monster __state){if(__state!=null)Q17Monster.DeathEnd(__state);}
}
[HarmonyPatch(typeof(Enemy),"DropXP")] static class Q17XP {
 static bool Prefix(Enemy __instance,out (Q17Monster st,int loot,int max,Dictionary<Entity,float> previous) __state){
  __state=default;var s=__instance.GetComponent<Q17Monster>();if(s==null)return true;if(s.XPDone)return false;s.XPDone=true;
  var dict=Traverse.Create(__instance).Field("damageByInstigator").GetValue<Dictionary<Entity,float>>();Dictionary<Entity,float> previous=null;
  if(s.Id==Q17Rules.Dragon&&dict!=null){previous=new Dictionary<Entity,float>(dict);foreach(var k in dict.Keys.ToList())if(!(k is Hero h)||h==null||!h.isAlive||h.currentlyInRoom!=__instance.currentlyInRoom||dict[k]<=0)dict.Remove(k);if(s.LastHero!=null&&s.LastHero.isAlive&&s.LastHero.currentlyInRoom==__instance.currentlyInRoom&&s.LastDamage>0){dict.TryGetValue(s.LastHero,out float x);dict[s.LastHero]=x+s.LastDamage;}}
  int orig=__instance.loot.value,max=__instance.loot.maxValue;__state=(s,orig,max,previous);int xp=Q17Rules.Reward(s.RewardBase,Q17Rules.XP(s.Id));__instance.InitLoot(xp,xp);return true;
 }
 static void Postfix(Enemy __instance,(Q17Monster st,int loot,int max,Dictionary<Entity,float> previous) __state){if(__state.st==null)return;__instance.InitLoot(__state.loot,__state.max);if(__state.previous!=null){var d=Traverse.Create(__instance).Field("damageByInstigator").GetValue<Dictionary<Entity,float>>();d.Clear();foreach(var kv in __state.previous)d[kv.Key]=kv.Value;}}
}
[HarmonyPatch(typeof(Spawner),"Spawn")] static class Q17SpawnGuard{static bool Prefix(Spawner __instance){if(Q17Monster.DeathSpawners.Contains(__instance))return false;if(__instance.monster!=null&&__instance.monster.id==Q17Rules.Hay&&Q17Ledger.Stage(Q17Ledger.Key(__instance.monster))>=Q17Rules.MaxHayStages)return false;if(Q17Monster.LiveHay.TryGetValue(__instance,out var m)&&m!=null&&m.E!=null&&m.E.isAlive&&!m.Died)return false;return true;}}
}



