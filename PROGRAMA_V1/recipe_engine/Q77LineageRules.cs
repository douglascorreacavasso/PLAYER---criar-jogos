using System;
using System.Collections.Generic;
using System.Linq;
namespace RipMod {
 public sealed class HayMember {
  public string Role=""; public int Generation,Instance; public string Status="reserved"; public bool Arrived; public string Parent=""; public bool PairReserved;
  public HayMember Copy()=>new HayMember{Role=Role,Generation=Generation,Instance=Instance,Status=Status,Arrived=Arrived,Parent=Parent,PairReserved=PairReserved};
 }
 public sealed class HayLineage {
  public const int MaxSplits=3;
  public int Splits;
  public Dictionary<string,HayMember> Members=new Dictionary<string,HayMember>();
  public HayLineage Copy()=>new HayLineage{Splits=Splits,Members=Members.ToDictionary(x=>x.Key,x=>x.Value.Copy())};
  public bool Valid()=>Splits>=0&&Splits<=MaxSplits&&Members!=null&&Members.Count<=1+2*Splits&&Members.Values.All(x=>x!=null&&(x.Role=="root"||x.Role=="support"||x.Role=="runner")&&x.Generation>=0&&x.Generation<=MaxSplits&&(x.Status=="reserved"||x.Status=="alive"||x.Status=="dead"||x.Status=="cancelled"))&&Members.Values.Where(x=>x.Instance!=0).Select(x=>x.Instance).Distinct().Count()==Members.Values.Count(x=>x.Instance!=0);
  public bool Root(int instance){if(instance==0||Members.Count!=0)return false;Members.Add("root",new HayMember{Role="root",Status="alive",Instance=instance});return true;}
  public bool Bind(string token,int instance){if(instance==0||!Members.TryGetValue(token,out var m)||m.Status!="reserved"||Members.Values.Any(x=>x.Instance==instance))return false;m.Instance=instance;m.Status="alive";return true;}
  public bool Death(string token,int instance){if(token==null||!Members.TryGetValue(token,out var m)||m.Status!="alive"||m.Instance!=instance)return false;m.Status="dead";return true;}
  public bool Arrive(string token,int instance){if(!Members.TryGetValue(token,out var m)||m.Role!="runner"||m.Status!="alive"||m.Instance!=instance||m.Arrived)return false;m.Arrived=true;return true;}
  public bool Eligible(string token){return token!=null&&Members.TryGetValue(token,out var m)&&m.Status=="dead"&&!m.PairReserved&&Splits<MaxSplits&&m.Generation<MaxSplits&&(m.Role=="root"||m.Role=="runner"&&m.Arrived);}
  public bool ReservePair(string token,out string support,out string runner){support=runner=null;if(!Eligible(token))return false;var m=Members[token];int g=m.Generation+1;support=g+"S";runner=g+"R";if(Members.ContainsKey(support)||Members.ContainsKey(runner))return false;m.PairReserved=true;Splits++;Members.Add(support,new HayMember{Role="support",Generation=g,Parent=token});Members.Add(runner,new HayMember{Role="runner",Generation=g,Parent=token});return Valid();}
  public bool CancelPair(string support,string runner){if(!Members.TryGetValue(support,out var s)||!Members.TryGetValue(runner,out var r)||s.Status=="dead"||r.Status=="dead"||s.Role!="support"||r.Role!="runner"||s.Parent!=r.Parent)return false;s.Status=r.Status="cancelled";return true;}
 }
}
