using System;
using System.Runtime.CompilerServices;
namespace RipMod {
 // Unity main-thread policy; no game state, disk, UI, or Unity dependency.
 // A rolled-back deterministic failure stops automatic mutation for that floor.
 // A rollback failure cannot be trusted: stop all expansion attempts for this process.
 internal sealed class Q45ExpansionRetryGate {
  sealed class Issue { internal readonly string Reason; internal Issue(string reason){Reason=reason;} }
  readonly ConditionalWeakTable<object,Issue> blocked=new ConditionalWeakTable<object,Issue>();
  string hardStop;
  internal string GetObstruction(object floor){
   if(hardStop!=null)return hardStop;
   if(floor!=null&&blocked.TryGetValue(floor,out var problem))return problem.Reason;
   return null;
  }
  internal void StopWorld(object floor,string reason){
   if(floor==null)throw new ArgumentNullException(nameof(floor));
   if(string.IsNullOrEmpty(reason))throw new ArgumentException("A reason is required.",nameof(reason));
   if(!blocked.TryGetValue(floor,out _))blocked.Add(floor,new Issue(reason));
  }
  internal void StopProcess(string reason){
   if(string.IsNullOrEmpty(reason))throw new ArgumentException("A reason is required.",nameof(reason));
   if(hardStop==null)hardStop=reason;
  }
 }
}
