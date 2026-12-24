// QA33: discriminate creation horizon from confirming the exact already-returned live reference.
namespace RipMod {
 internal static class Q33DoorWindow {
  public static bool ShouldInspect(bool windowOpen,bool pendingAlive) => windowOpen || pendingAlive;
  public static bool MayCreate(bool callerAllowsCreation,bool windowOpen) => callerAllowsCreation && windowOpen;
 }
}
