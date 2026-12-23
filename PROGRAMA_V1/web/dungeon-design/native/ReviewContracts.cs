// Candidate for RIP host review. No game API, reflection, file system or native dispatch.
// The host must strictly decode the exact pinned package, then revalidate real events,
// registry IDs, ranges, route, inventory, line of sight, duration and transaction ledger.
using System;
using System.Collections.Generic;
using System.Security.Cryptography;
using System.Text;
using System.Text.RegularExpressions;
namespace PlayerDungeonDesign {
 public static class ReviewContracts {
  public sealed class Spec {
   public readonly bool Monster; public readonly int Gold, Percent, Seconds, Attack; public readonly string Buff;
   public Spec(bool monster,int gold,int percent,int seconds,int attack,string buff) {
    Monster=monster;Gold=gold;Percent=percent;Seconds=seconds;Attack=attack;Buff=buff;
   }
  }
  private static readonly Dictionary<int,Spec> Allowed=new Dictionary<int,Spec>{
   {920100,new Spec(true,12,12,20,5,"focus")},{920101,new Spec(true,18,0,0,3,"none")},
   {920102,new Spec(true,16,15,15,7,"speed")},{920103,new Spec(true,14,20,12,4,"focus")},
   {930100,new Spec(false,20,0,0,0,"none")},{930101,new Spec(false,3,25,18,0,"speed")},
   {930102,new Spec(false,6,25,20,0,"focus")},{930103,new Spec(false,8,15,16,0,"choice")}
  };
  public const string Schema="player-rip-dungeon-catalog/1";
  public const string Authority="proposal-only";
  public const int HeroGoldPerDay=60,InstanceGoldPerDay=60,DayGold=240;
  public static bool VerifyPinnedBytes(byte[] package,string expectedSha256) {
   if(package==null||package.Length<1||package.Length>2*1024*1024||expectedSha256==null||!Regex.IsMatch(expectedSha256,"^[a-f0-9]{64}$"))return false;
   using(var h=SHA256.Create()){var a=new StringBuilder(64);foreach(var b in h.ComputeHash(package))a.Append(b.ToString("x2"));return a.ToString()==expectedSha256;}
  }
  // No caller-controlled boolean can enable it unless supplied by trusted native registry.
  // REVIEW-ONLY until RIP establishes no ID collision and explicitly approves all custom IDs.
  public static int NativePopulationDelta(int id,bool nativeMonster,ISet<int> hostApprovedCustomIds) {
   Spec s;return nativeMonster?(Allowed.TryGetValue(id,out s)&&s.Monster&&hostApprovedCustomIds!=null&&hostApprovedCustomIds.Contains(id)?0:1):0;
  }
  public sealed class Proposal {
   public string EventKey,EffectKey,Hero,Instance,Kind,AuthorityTag;
   public int Id,Value,Seconds;
   public bool RequiresNativeRangeLos;
  }
  private static bool Token(string s){return s!=null&&Regex.IsMatch(s,"^[a-zA-Z0-9_-]{1,64}$");}
  // A valid shape is NOT permission to apply. Host reconstructs challenge state from native
  // callbacks; checks native hero, instance, event evidence, cooldown, buff active period,
  // and uses a durable atomic ledger keyed by (save/day/instance/hero/event/effect).
  public static bool IsBoundedProposal(Proposal p,ISet<int> hostApprovedCustomIds) {
   Spec s;
   if(p==null||p.AuthorityTag!=Authority||!Allowed.TryGetValue(p.Id,out s)||hostApprovedCustomIds==null||!hostApprovedCustomIds.Contains(p.Id))return false;
   if(!Token(p.EventKey)||!Token(p.EffectKey)||!Token(p.Hero)||!Token(p.Instance)||p.Value<=0)return false;
   if(p.Kind=="gold")return p.Value<=s.Gold&&p.Seconds==0&&!p.RequiresNativeRangeLos;
   if(p.Kind=="speed"||p.Kind=="focus")return (p.Kind==s.Buff||s.Buff=="choice")&&p.Value<=s.Percent&&p.Seconds>0&&p.Seconds<=s.Seconds&&!p.RequiresNativeRangeLos;
   if(p.Kind=="timed-hazard")return p.Id==920102&&p.Value<=s.Attack&&p.Seconds==0&&p.RequiresNativeRangeLos;
   return false;
  }
 }
}
