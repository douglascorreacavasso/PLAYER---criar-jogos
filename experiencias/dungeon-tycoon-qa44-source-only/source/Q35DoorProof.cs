// QA35 diagnostic routing only: no gameplay logic.
using System.Linq;
namespace RipMod {
 internal static class Q35DoorProof {
  public static bool DeleteBefore(string[] args)=>!args.Contains("-ripQA35ReloadOnly")&&!args.Contains("-ripQA35DeleteAfterReload");
  public static bool DeleteAfter(string[] args)=>!args.Contains("-ripQA35ReloadOnly");
  public static bool ExactProtected(bool live,bool sameWallRef,bool sameGuid,bool sameCell,bool protectedByLedger)=>live&&sameWallRef&&sameGuid&&sameCell&&protectedByLedger;
 }
}
