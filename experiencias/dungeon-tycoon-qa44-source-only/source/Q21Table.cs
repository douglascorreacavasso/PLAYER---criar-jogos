using System;using System.Linq;using System.Reflection;using System.Collections.Generic;using UnityEngine;
namespace RipMod {
public static class Q21Table {
 static bool failed;
 public static readonly Dictionary<string,int> GateCounts=new Dictionary<string,int>();
 static bool Reject(string reason){int v;GateCounts.TryGetValue(reason,out v);if(v<100000)GateCounts[reason]=v+1;return false;}
 public static string LastGate{get;private set;}="none";
 public static int FullAuthenticatedSeats{get;private set;}
 public static int AlreadyGroupedSeats{get;private set;}
 public static string LastAuthoredTeamKey{get;private set;}
 static bool Stop(string reason){LastGate=reason;return Reject(reason);} public static int Successes{get;private set;} public static int LastMoneyDelta{get;private set;} public static int LastSoulDelta{get;private set;} public static int LastCrewSize{get;private set;}
 static HashSet<string> completed=new HashSet<string>();
 static string session=null;
 static MethodInfo Leave=typeof(Entity).GetMethod("LeaveGroup",BindingFlags.Instance|BindingFlags.NonPublic|BindingFlags.Public);
 public static bool Enabled=>Q20Native.Enabled&&Environment.GetEnvironmentVariable("PLAYER_QA21_TABLE_ENABLE")=="1"&&!failed;
 public static bool TryTeam(Campfire camp,GridObject table){
  if(!Enabled)return false;
  if(camp==null||table==null)return Stop("missing-table");
  if(!table.isBuilt)return Stop("table-not-built");
  if(camp.sittingSpots==null||camp.sittingSpots.Count!=4)return Stop("not-four-seats");
  if(Game.Instance==null||!Game.Instance.dateTimeManager.dayStarted)return Stop("day-inactive");
  string gid=Game.Instance.guid;if(session!=gid){session=gid;completed.Clear();Successes=0;GateCounts.Clear();FullAuthenticatedSeats=0;AlreadyGroupedSeats=0;LastAuthoredTeamKey=null;}int day=Game.Instance.dateTimeManager.daysElapsed;
  var hs=camp.sittingSpots.Select(s=>s?.occupant as Hero).ToArray();
  if(hs.Any(h=>h==null))return Stop("empty-or-nonhero");
  if(hs.Distinct().Count()!=4)return Stop("duplicate-occupant");
  if(hs.Any(h=>!h.isAlive||h.isExiting))return Stop("dead-or-exiting");
  if(hs.Any(h=>!h.sitting||h.anim==null||!h.anim.GetBool("camping")))return Stop("not-yet-camping");
  if(hs.Select((h,i)=>h.guid==Guid.Empty||camp.sittingSpots[i].occupantGUID!=h.guid).Any(b=>b))return Stop("seat-guid-mismatch");
  FullAuthenticatedSeats=Math.Min(100000,FullAuthenticatedSeats+1);
  if(hs.Any(h=>h.group!=null)){AlreadyGroupedSeats=Math.Min(100000,AlreadyGroupedSeats+1);return Stop("pre-existing-native-group");}
  var actors=hs.Select(h=>new Q20Rules.Actor{Id=h.guid.ToString("N"),Alive=true});
  var proposal=Q20Rules.TableTeam(table.guid.ToString("N"),day,actors);
  if(proposal.Count!=4)return Stop("policy-rejected");string key=proposal.Values.First();if(completed.Contains(key))return Stop("already-authored");
  if(Leave==null){failed=true;Plugin.Log.LogError("PLAYER QA21 mesa: API LeaveGroup ausente; bloqueada");return false;}
  var energy=hs.Select(h=>h.Energy.value).ToArray();var maxEnergy=hs.Select(h=>h.Energy.maxValue).ToArray();var panic=hs.Select(h=>h.Panic.value).ToArray();var maxPanic=hs.Select(h=>h.Panic.maxValue).ToArray();int count=Game.Instance.formedGroupCount;int money=Player.Instance.stats.money.value,souls=Player.Instance.stats.souls.value;var g=new Group();
  try{
   foreach(var h in hs)g.AddMember(h);
   if(g.members.Count!=4||g.members.Distinct().Count()!=4||hs.Any(h=>h.group!=g)||g.Energy.value!=energy.Sum()||Mathf.Abs(g.Panic.value-panic.Sum())>.001f||Game.Instance.formedGroupCount!=count+1)throw new InvalidOperationException("transacao da equipe divergente");
   LastMoneyDelta=Player.Instance.stats.money.value-money;LastSoulDelta=Player.Instance.stats.souls.value-souls;LastCrewSize=g.members.Count;if(LastMoneyDelta!=0||LastSoulDelta!=0)throw new InvalidOperationException("transacao financeira inesperada na mesa");completed.Add(key);Successes++;LastAuthoredTeamKey=key;LastGate="authored-success";Plugin.Log.LogInfo("PLAYER QA21 mesa: equipe nativa de 4 ocupantes confirmada, sem duplicacao");return true;
  }catch(Exception e){
   bool ok=false;
   try{foreach(var h in hs)if(h.group==g)Leave.Invoke(h,null);for(int i=0;i<hs.Length;i++){hs[i].Energy.maxValue=maxEnergy[i];hs[i].Energy.value=energy[i];hs[i].Panic.maxValue=maxPanic[i];hs[i].Panic.value=panic[i];}Game.Instance.formedGroupCount=count;ok=g.members.Count==0&&hs.All(h=>h.group==null)&&hs.Select(h=>h.Energy.value).SequenceEqual(energy)&&hs.Select(h=>h.Panic.value).SequenceEqual(panic)&&Game.Instance.formedGroupCount==count;}catch{}
   failed=true;Plugin.Log.LogError("PLAYER QA21 mesa bloqueada; rollback "+ok+"; "+e.GetType().Name);return false;
  }
 }
}}

