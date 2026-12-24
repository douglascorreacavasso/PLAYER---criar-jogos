// QA32 proposal. Pure decision core; no Unity or persistence dependency.
namespace RipMod {
 internal enum Q32DoorSeedAction { Wait, AcceptExisting, AcceptCreated, TryCreate }
 internal static class Q32DoorSeedDecision {
  public static Q32DoorSeedAction Decide(bool validWall,bool wallHasDoor,bool liveAttached,bool exactAttached,bool livePending,bool attachmentIsPending,bool pendingMatchesHelper,bool otherLiveHelper){
   if(!validWall)return Q32DoorSeedAction.Wait;
   if(wallHasDoor||liveAttached){
    if(!wallHasDoor||!liveAttached||!exactAttached)return Q32DoorSeedAction.Wait;
    if(!livePending)return Q32DoorSeedAction.AcceptExisting;
    if(attachmentIsPending&&pendingMatchesHelper)return Q32DoorSeedAction.AcceptCreated;
    return Q32DoorSeedAction.Wait;
   }
   if(livePending||otherLiveHelper)return Q32DoorSeedAction.Wait;
   return Q32DoorSeedAction.TryCreate;
  }
 }
}
