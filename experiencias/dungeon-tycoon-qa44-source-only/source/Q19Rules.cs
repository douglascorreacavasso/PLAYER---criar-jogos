using System;using System.Collections.Generic;using System.Linq;
namespace RipMod {
public static class Q19Rules {
 public const int Eco=920103,Fonte=930101;
 public static bool Accepted(int id)=>id==Eco||id==Fonte;
 public static int[] Pattern(int id)=>id==Eco?new[]{1,-1,1}:id==Fonte?new[]{-1,1}:Array.Empty<int>();
 public static int Gold(int id)=>id==Eco?14:id==Fonte?3:0;
 public static int Cooldown(int id)=>id==Eco?16:id==Fonte?20:0;
 public static int Window(int id)=>id==Eco?8:id==Fonte?6:0;
 public static int BuffPercent(int id)=>id==Fonte?25:0;
 public static int BuffSeconds(int id)=>id==Fonte?18:0;
 public static int Side(float signed)=>signed>=.45f?1:signed<=-.45f?-1:0;
 public sealed class Challenge {
  readonly int[] pattern;readonly float start,window;int step,lastSide;float lastTime;bool closed;
  public Challenge(int id,float now,int initialSide){pattern=Pattern(id);if(pattern.Length==0||!Finite(now)||initialSide< -1||initialSide>1)throw new ArgumentException("challenge");start=lastTime=now;window=Window(id);lastSide=initialSide;}
  public bool Closed=>closed;public int Progress=>step;
  public int Feed(float now,int side,float displacement,bool valid){if(closed)return -1;if(!Finite(now)||now<=lastTime||now-lastTime>.75f||!valid||now-start>window||side< -1||side>1||!Finite(displacement)||displacement<0||displacement>.95f){closed=true;return -1;}lastTime=now;if(side==0||displacement<.075f||side==lastSide)return 0;lastSide=side;if(side!=pattern[step]){closed=true;return -1;}if(++step==pattern.Length){closed=true;return 1;}return 0;}
 }
 public static bool Finite(float x)=>!float.IsNaN(x)&&!float.IsInfinity(x);
 public sealed class DayLedger { public string Session;public int Total;public Dictionary<string,int> Heroes=new Dictionary<string,int>();public Dictionary<int,int> Types=new Dictionary<int,int>();public HashSet<string> Events=new HashSet<string>(); }
 public static bool Valid(DayLedger d)=>d!=null&&!string.IsNullOrWhiteSpace(d.Session)&&d.Total>=0&&d.Total<=240&&d.Heroes!=null&&d.Types!=null&&d.Events!=null&&d.Events.Count<=240&&d.Events.Count<=d.Total&&(d.Total==0||d.Events.Count>0)&&d.Events.All(x=>!string.IsNullOrWhiteSpace(x)&&x.Length<=64)&&d.Heroes.Keys.All(x=>!string.IsNullOrWhiteSpace(x)&&x.Length<=64)&&d.Heroes.Count<=240&&d.Types.Keys.All(Accepted)&&d.Heroes.Values.All(x=>x>0&&x<=60)&&d.Types.Values.All(x=>x>0&&x<=60)&&d.Heroes.Values.Sum()==d.Total&&d.Types.Values.Sum()==d.Total;
 public static bool Claim(DayLedger current,string session,string hero,int type,string eventKey,int charge,out DayLedger next){next=null;if(!Valid(current)||current.Session!=session||string.IsNullOrWhiteSpace(hero)||string.IsNullOrWhiteSpace(eventKey)||!Accepted(type)||charge<=0||charge>Gold(type)||current.Events.Contains(eventKey)||current.Total+charge>240)return false;current.Heroes.TryGetValue(hero,out int h);current.Types.TryGetValue(type,out int t);if(h+charge>60||t+charge>60)return false;next=new DayLedger{Session=session,Total=current.Total+charge,Heroes=new Dictionary<string,int>(current.Heroes),Types=new Dictionary<int,int>(current.Types),Events=new HashSet<string>(current.Events)};next.Heroes[hero]=h+charge;next.Types[type]=t+charge;next.Events.Add(eventKey);return true;}
 public static int FitGold(int value,int max,int desired)=>value<0||max<value||desired<0?0:Math.Min(max-value,desired);
}
}
