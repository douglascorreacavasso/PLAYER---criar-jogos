using System;
using System.Collections.Generic;
using System.Linq;
using System.Security.Cryptography;
using System.Text;
namespace RipMod {
public static class Q20Rules {
 public const int Corneta200=940200,Corneta500=940500,Reorganizar=940035,Mente=940004,AlmasPesquisa=35,ManaMente=4,MaxDisparos=3,AdvancedBasics=15;
 public static readonly int[] ResearchIds={Corneta200,Corneta500,Reorganizar,Mente};
 public static bool Unlocked(int id,IEnumerable<int> completed,int basics) {
  if(!ResearchIds.Contains(id))return false;
  var set=new HashSet<int>(completed??Array.Empty<int>());
  if(set.Contains(id))return true;
  // Capacidade derivada de desenvolvimento: não altera researchIDs/save; limiar candidato a validar na partida.
  return basics>=AdvancedBasics&&(id==Corneta200||id==Corneta500||id==Reorganizar);
 }
 public static bool CanHorn(int amount,IEnumerable<int> completed,int basics) {
  return amount==200?Unlocked(Corneta200,completed,basics):amount==500?Unlocked(Corneta200,completed,basics)&&Unlocked(Corneta500,completed,basics):false;
 }
 public readonly struct Cell:IEquatable<Cell> {
  public readonly int X,Y;public Cell(int x,int y){X=x;Y=y;}
  public bool Equals(Cell b)=>X==b.X&&Y==b.Y; public override bool Equals(object o)=>o is Cell c&&Equals(c);
  public override int GetHashCode()=>unchecked(X*100003+Y);public override string ToString()=>X+","+Y;
  public IEnumerable<Cell> Neighbors(){yield return new Cell(X+1,Y);yield return new Cell(X-1,Y);yield return new Cell(X,Y+1);yield return new Cell(X,Y-1);}
  public int Dist(Cell b)=>Math.Abs(X-b.X)+Math.Abs(Y-b.Y);
 }
 public enum Kind { Decoration,Rest,Treasure,Monster,Machine,Room,Door,Other }
 public sealed class Piece {
  public string Id,Type,Zone;public Kind Kind;public Cell Pos;public int W,H;public bool Blocks,Fixed;
  public Piece CopyAt(Cell p)=>new Piece{Id=Id,Type=Type,Zone=Zone,Kind=Kind,Pos=p,W=W,H=H,Blocks=Blocks,Fixed=Fixed};
  public IEnumerable<Cell> Cells(){for(int x=0;x<W;x++)for(int y=0;y<H;y++)yield return new Cell(Pos.X+x,Pos.Y+y);}
  public string Format()=>Id+"|"+Type+"|"+Kind+"|"+Zone+"|"+W+"|"+H+"|"+Blocks+"|"+Fixed+"|"+Pos;
 }
 public sealed class Board {
  public int W,H;public Cell Entrance;public HashSet<Cell> Floor=new HashSet<Cell>();public Dictionary<Cell,string> Zones=new Dictionary<Cell,string>();public List<Piece> Pieces=new List<Piece>();
  public Board Copy(List<Piece> ps)=>new Board{W=W,H=H,Entrance=Entrance,Floor=new HashSet<Cell>(Floor),Zones=new Dictionary<Cell,string>(Zones),Pieces=ps.Select(p=>p.CopyAt(p.Pos)).ToList()};
 }
 static bool Safe(string s)=>s!=null&&s.Length>=1&&s.Length<=96&&s.All(c=>char.IsLetterOrDigit(c)||c=='_'||c=='-'||c=='.');
 static string SHA(string s){using(var a=SHA256.Create())return string.Concat(a.ComputeHash(Encoding.UTF8.GetBytes(s)).Select(b=>b.ToString("x2")));}
 public static string Digest(Board b)=>SHA(b.W+"x"+b.H+"|"+b.Entrance+"|"+string.Join(";",b.Floor.OrderBy(p=>p.X).ThenBy(p=>p.Y).Select(p=>p.ToString()+":"+((b.Zones.TryGetValue(p,out var z))?z:"")))+"|"+string.Join(";",b.Pieces.OrderBy(p=>p.Id,StringComparer.Ordinal).Select(p=>p.Format())));
 static bool ValidId(Piece p)=>p!=null&&Safe(p.Id)&&Safe(p.Type)&&Safe(p.Zone)&&Enum.IsDefined(typeof(Kind),p.Kind)&&p.W>0&&p.H>0&&p.W<=16&&p.H<=16;
 public static bool Valid(Board b,out Dictionary<Cell,int> distances){
  distances=new Dictionary<Cell,int>();if(b==null||b.W<1||b.H<1||b.W>128||b.H>128||b.Floor==null||b.Zones==null||b.Pieces==null||b.Pieces.Count>256||b.Floor.Count==0||!b.Floor.Contains(b.Entrance)||b.Floor.Any(c=>c.X<0||c.Y<0||c.X>=b.W||c.Y>=b.H)||b.Zones.Count!=b.Floor.Count||b.Zones.Any(z=>!b.Floor.Contains(z.Key)||!Safe(z.Value)))return false;
  var ids=new HashSet<string>();var occupied=new HashSet<Cell>();var solid=new HashSet<Cell>();
  foreach(var p in b.Pieces){if(!ValidId(p)||!ids.Add(p.Id)||p.Pos.X<0||p.Pos.Y<0||p.Pos.X>b.W-p.W||p.Pos.Y>b.H-p.H)return false;
   foreach(var c in p.Cells())if(!b.Floor.Contains(c)||!b.Zones.TryGetValue(c,out var zone)||zone!=p.Zone||!occupied.Add(c))return false; else if(p.Blocks)solid.Add(c);
  }
  if(solid.Contains(b.Entrance))return false;
  var q=new Queue<Cell>();q.Enqueue(b.Entrance);distances.Add(b.Entrance,0);
  while(q.Count>0){var c=q.Dequeue();foreach(var n in c.Neighbors())if(b.Floor.Contains(n)&&!solid.Contains(n)&&!distances.ContainsKey(n)){distances[n]=distances[c]+1;q.Enqueue(n);}}
  if(distances.Count!=b.Floor.Count-solid.Count)return false;
  var reachable=distances;foreach(var p in b.Pieces)if(p.Kind==Kind.Rest||p.Kind==Kind.Monster||p.Kind==Kind.Treasure||p.Kind==Kind.Machine||p.Kind==Kind.Door){
   bool connected=false; foreach(var c in p.Cells())if(distances.ContainsKey(c)||c.Neighbors().Any(n=>reachable.ContainsKey(n))){connected=true;break;} if(!connected)return false;
  }return true;
 }
 static int Near(Piece p,Dictionary<Cell,int> distances){int best=int.MaxValue;foreach(var c in p.Cells())foreach(var n in c.Neighbors().Concat(new[]{c}))if(distances.TryGetValue(n,out var d))best=Math.Min(best,d);return best==int.MaxValue?9999:best;}
 public static int Score(Board b){if(!Valid(b,out var d))return int.MinValue;
  int diameter=Math.Max(1,d.Values.Max()),score=0;var rest=b.Pieces.Where(p=>p.Kind==Kind.Rest).ToList();var monsters=b.Pieces.Where(p=>p.Kind==Kind.Monster).ToList();
  foreach(var p in b.Pieces){int depth=Near(p,d),ratio=100*depth/diameter;
   if(p.Kind==Kind.Treasure)score+=100-Math.Abs(ratio-65);
   else if(p.Kind==Kind.Rest)score+=100-Math.Abs(ratio-35);
   else if(p.Kind==Kind.Monster)score+=100-Math.Abs(ratio-75);
   else if(p.Kind==Kind.Machine)score+=100-Math.Abs(ratio-50);
  }
  foreach(var r in rest)foreach(var m in monsters)score+=Math.Min(30,3*r.Pos.Dist(m.Pos)); // proxy de descanso longe de conflito.
  return score;
 }
 static bool Compatible(Piece a,Piece b)=>!a.Fixed&&!b.Fixed&&a.Zone==b.Zone&&a.W==b.W&&a.H==b.H&&a.Kind!=Kind.Room&&b.Kind!=Kind.Room&&a.Kind!=Kind.Door&&b.Kind!=Kind.Door;
 public static bool Invariant(Board a,Board b){if(a==null||b==null||a.W!=b.W||a.H!=b.H||!a.Entrance.Equals(b.Entrance)||!a.Floor.SetEquals(b.Floor)||a.Zones.Count!=b.Zones.Count||a.Zones.Any(z=>!b.Zones.TryGetValue(z.Key,out var v)||v!=z.Value)||a.Pieces.Count!=b.Pieces.Count||!Valid(b,out _))return false;
  var old=a.Pieces.ToDictionary(x=>x.Id);return b.Pieces.All(p=>old.TryGetValue(p.Id,out var x)&&p.Type==x.Type&&p.Kind==x.Kind&&p.Zone==x.Zone&&p.W==x.W&&p.H==x.H&&p.Fixed==x.Fixed&&p.Blocks==x.Blocks&&(!(x.Fixed||x.Kind==Kind.Room||x.Kind==Kind.Door)||x.Pos.Equals(p.Pos)));
 }
 public sealed class DayState {public int Day=-1,Used=0;public bool Disabled;public HashSet<string> Seen=new HashSet<string>();public DayState At(int day)=>new DayState{Day=day,Used=day==Day?Used:0,Disabled=Disabled,Seen=day==Day?new HashSet<string>(Seen):new HashSet<string>()};}
 public sealed class Plan {public Board Layout;public string Before,After,Reason;public bool Exhaustive;public int Candidates,Score;public bool Applies=>Layout!=null;}
 public static Plan Propose(Board b,DayState state,int day,int budget=2048) {
  var p=new Plan{Reason="guard",Score=int.MinValue};if(state==null||day<0||day<state.Day||state.Disabled||budget<1||budget>50000||!Valid(b,out _))return p;var s=state.At(day);if(s.Used>=MaxDisparos){p.Reason="limit";return p;}
  p.Before=Digest(b);int bestScore=Score(b);p.Score=bestScore;var seen=new HashSet<string>(s.Seen){p.Before};var visited=new HashSet<string>{p.Before};
  var q=new Queue<Board>();q.Enqueue(b);var best=new SortedDictionary<string,Board>(StringComparer.Ordinal);int steps=0;bool complete=true;
  while(q.Count>0&&steps<budget){var cur=q.Dequeue();steps++;var items=cur.Pieces;
   for(int i=0;i<items.Count&&visited.Count<budget;i++)for(int j=i+1;j<items.Count&&visited.Count<budget;j++){if(!Compatible(items[i],items[j]))continue;
    if(visited.Count>=budget){complete=false;continue;}var tmp=items.Select(x=>x.CopyAt(x.Pos)).ToList();tmp[i]=items[i].CopyAt(items[j].Pos);tmp[j]=items[j].CopyAt(items[i].Pos);var cand=b.Copy(tmp);var key=Digest(cand);if(!visited.Add(key)||!Invariant(b,cand))continue;
    q.Enqueue(cand);int sc=Score(cand);if(sc>bestScore){bestScore=sc;best.Clear();}if(sc==bestScore&&!seen.Contains(key))best[key]=cand;
   }
  }
  if(visited.Count>=budget)complete=false; // conservative: budget boundary is not proof of exhaustiveness.
  p.Candidates=visited.Count;p.Exhaustive=complete&&q.Count==0;p.Score=bestScore;
  if(best.Count==0){p.Reason=p.Exhaustive?"no-new-optimum-in-enumerated-swap-space":"budget-or-no-safe-improvement";return p;}
  var winner=best.ElementAt(s.Used%best.Count);p.Layout=winner.Value;p.After=winner.Key;p.Reason=p.Exhaustive?"optimal-in-swap-space":"bounded-candidate";return p;
 }
 static bool SameSlots(Board a,Board b){
  string Slot(Piece x)=>x.Zone+"|"+x.W+"|"+x.H+"|"+x.Pos;
  return a.Pieces.Select(Slot).OrderBy(s=>s,StringComparer.Ordinal).SequenceEqual(b.Pieces.Select(Slot).OrderBy(s=>s,StringComparer.Ordinal));
 }
 public interface IHost { Board Read(); bool ApplyLayout(Board proposed,string expectedHash);bool Restore(Board old); }
 public static bool TryCommit(IHost host,Plan p,DayState s,int day,out DayState next,out string reason){
  next=s;reason="guard";if(host==null||p==null||s==null||!p.Applies||day<0||day<s.Day||s.Disabled)return false;var n=s.At(day);if(n.Used>=MaxDisparos||n.Seen.Contains(p.After))return false;
  Board old=null;try{old=host.Read();if(old!=null)old=old.Copy(old.Pieces);if(!Valid(old,out _)||Digest(old)!=p.Before||Digest(p.Layout)!=p.After||p.After==p.Before||!Invariant(old,p.Layout)||Score(p.Layout)!=p.Score||p.Score<Score(old)||!SameSlots(old,p.Layout)){reason="stale-or-invariant";return false;}}catch{reason="snapshot-failed";return false;}
  bool ok=false;try{ok=host.ApplyLayout(p.Layout,p.Before)&&Digest(host.Read())==p.After&&Invariant(old,host.Read());}catch{}
  if(!ok){bool restored=false;try{restored=host.Restore(old)&&Digest(host.Read())==p.Before;}catch{} if(!restored){n.Disabled=true;next=n;reason="rollback-unverified-disabled";}else reason="rolled-back";return false;}
  n.Used++;n.Seen.Add(p.Before);n.Seen.Add(p.After);next=n;reason="committed";return true;
 }
 public sealed class Actor {public string Id,Team;public bool Alive,Leaving;public Cell Pos; }
 public sealed class Knowledge {public string Witness,Target;public Kind Kind;public Cell Position;public int Day;public bool Exists,Reachable;}
 public sealed class Hive {
  public int Day=-1;public bool Active;public string Team;
  public bool Activate(int day,bool researched,Func<int,bool> charge){if(!researched||day<0||day<Day||charge==null)return false;if(Active&&Day==day)return false;try{if(!charge(ManaMente))return false;}catch{return false;}Day=day;Active=true;Team="coletiva-"+day;return true;}
  public void End(int day){if(day>=Day){Active=false;Day=day;}}
  public Dictionary<string,string> FormTeams(IEnumerable<Actor> actors,int day){return !Active||day!=Day||actors==null?new Dictionary<string,string>():actors.Where(x=>x!=null&&x.Alive&&!x.Leaving&&Safe(x.Id)).GroupBy(a=>a.Id).ToDictionary(a=>a.Key,a=>Team);}
  public Dictionary<string,string> Objectives(IEnumerable<Actor> actors,IEnumerable<Knowledge> known,int day){
   var result=new Dictionary<string,string>();if(!Active||day!=Day||actors==null||known==null)return result;
   var alive=actors.Where(a=>a!=null&&a.Alive&&!a.Leaving&&Safe(a.Id)).GroupBy(x=>x.Id).Select(g=>g.First()).ToArray();var ids=new HashSet<string>(alive.Select(x=>x.Id));
   var t=known.Where(k=>k!=null&&ids.Contains(k.Witness)&&Safe(k.Target)&&k.Day==day&&k.Exists&&k.Reachable&&(k.Kind==Kind.Monster||k.Kind==Kind.Treasure)).GroupBy(k=>k.Target).Where(g=>g.Select(x=>x.Kind+"|"+x.Position).Distinct().Count()==1).Select(g=>g.First()).OrderBy(k=>k.Kind==Kind.Monster?0:1).ThenBy(k=>alive.Sum(a=>(long)a.Pos.Dist(k.Position))).ThenBy(k=>k.Target,StringComparer.Ordinal).FirstOrDefault();
   if(t!=null)foreach(var a in alive)result[a.Id]=t.Target;return result;
  }
 }
 public static Dictionary<string,string> TableTeam(string table,int day,IEnumerable<Actor> four) {
  var result=new Dictionary<string,string>();if(day<0||!Safe(table)||four==null)return result;var a=four.ToList();
  if(a.Count!=4||a.Any(x=>x==null||!x.Alive||x.Leaving||!Safe(x.Id))||a.Select(x=>x.Id).Distinct().Count()!=4)return result;
  var withTeam=a.Where(x=>!string.IsNullOrEmpty(x.Team)).ToList();if(withTeam.Count>0)return result;string id="mesa-"+SHA(table+"|"+day+"|"+string.Join("|",a.Select(x=>x.Id).OrderBy(x=>x))).Substring(0,16);foreach(var x in a)result[x.Id]=id;return result;
 }
 // Rede neural mínima (camada densa 4->1 logística); aprende recompensa observada, não criatividade.
 public sealed class Policy {
  public double[] W=new double[5];public int Count;
  public bool Legal()=>W!=null&&W.Length==5&&W.All(x=>!double.IsNaN(x)&&!double.IsInfinity(x)&&Math.Abs(x)<=4)&&Count>=0&&Count<=100000;
  static bool Inputs(double[] x)=>x!=null&&x.Length==4&&x.All(v=>!double.IsNaN(v)&&!double.IsInfinity(v)&&v>=0&&v<=1);
  public double Predict(double[] x){if(!Legal()||!Inputs(x))return .5;double z=W[4];for(int i=0;i<4;i++)z+=W[i]*x[i];return 1/(1+Math.Exp(-z));}
  public Policy Copy()=>new Policy{W=(double[])W.Clone(),Count=Count};
  public bool Learn(double[] x,double observedReward){if(!Legal()||!Inputs(x)||double.IsNaN(observedReward)||double.IsInfinity(observedReward)||observedReward<0||observedReward>1||Count>=100000)return false;double e=observedReward-Predict(x),eta=.15;for(int i=0;i<4;i++)W[i]=Math.Max(-4,Math.Min(4,W[i]+eta*e*x[i]));W[4]=Math.Max(-4,Math.Min(4,W[4]+eta*e));Count++;return true;}
  public static Policy Inherit(IEnumerable<Policy> survivors){var ss=(survivors??Array.Empty<Policy>()).Where(s=>s!=null&&s.Legal()&&s.Count>0).ToArray();if(ss.Length==0)return new Policy();return new Policy{W=Enumerable.Range(0,5).Select(i=>ss.Average(s=>s.W[i])).ToArray(),Count=(int)ss.Average(s=>s.Count)};}
 }
 public enum Role { Layout,Hero,Monster }
 public sealed class Observation {public string Id;public double[] Features;public double Reward;}
 public sealed class ModelBank {
  readonly Dictionary<Role,Policy> models=new Dictionary<Role,Policy>{{Role.Layout,new Policy()},{Role.Hero,new Policy()},{Role.Monster,new Policy()}};
  public Policy Snapshot(Role r)=>models[r].Copy();
  static bool Legit(Observation o)=>o!=null&&Safe(o.Id)&&o.Features!=null&&o.Features.Length==4&&o.Features.All(x=>!double.IsNaN(x)&&!double.IsInfinity(x)&&x>=0&&x<=1)&&!double.IsNaN(o.Reward)&&!double.IsInfinity(o.Reward)&&o.Reward>=0&&o.Reward<=1;
  public bool TrainReviewed(Role r,IEnumerable<Observation> train,IEnumerable<Observation> reserve,out double prior,out double candidate){
   prior=candidate=double.NaN;if(!models.ContainsKey(r)||train==null||reserve==null)return false;
   var a=train.Take(4001).ToArray();var b=reserve.Take(1001).ToArray();
   if(a.Length<32||a.Length>4000||b.Length<16||b.Length>1000||a.Concat(b).Any(o=>!Legit(o))||a.Concat(b).Select(o=>o.Id).Distinct().Count()!=a.Length+b.Length)return false;
   // Distinct sampled feature/target observations prevent exact-train data reuse in reserve.
   string Key(Observation o)=>string.Join("|",o.Features.Select(f=>f.ToString("R",System.Globalization.CultureInfo.InvariantCulture)))+"|"+o.Reward.ToString("R",System.Globalization.CultureInfo.InvariantCulture);
   if(a.Select(Key).Intersect(b.Select(Key)).Any())return false;
   var old=models[r];var proposed=old.Copy();foreach(var o in a)if(!proposed.Learn(o.Features,o.Reward))return false;
   prior=b.Average(o=>Math.Abs(old.Predict(o.Features)-o.Reward));candidate=b.Average(o=>Math.Abs(proposed.Predict(o.Features)-o.Reward));
   if(candidate+0.002>=prior)return false;models[r]=proposed;return true;
  }
  public bool InheritReviewed(Role r,IEnumerable<Policy> survived,IEnumerable<Observation> reserve){
   if(r==Role.Layout||!models.ContainsKey(r)||reserve==null)return false;var b=reserve.Take(1001).ToArray();if(b.Length<16||b.Length>1000||b.Any(o=>!Legit(o))||b.Select(o=>o.Id).Distinct().Count()!=b.Length)return false;
   var p=Policy.Inherit(survived);if(p.Count==0)return false;
   double old=b.Average(o=>Math.Abs(models[r].Predict(o.Features)-o.Reward)),next=b.Average(o=>Math.Abs(p.Predict(o.Features)-o.Reward));if(next>old+1e-9)return false;models[r]=p;return true;
  }
  public string Recommend(Role r,IEnumerable<KeyValuePair<string,double[]>> legalChoices){
   if(!models.ContainsKey(r)||legalChoices==null)return null;var options=legalChoices.Take(257).ToArray();if(options.Length==0||options.Length>256||options.Any(k=>!Safe(k.Key)||k.Value==null||k.Value.Length!=4||k.Value.Any(f=>double.IsNaN(f)||double.IsInfinity(f)||f<0||f>1)))return null;
   var p=models[r];if(p.Count==0)return null;
   return options.OrderByDescending(k=>p.Predict(k.Value)).ThenBy(k=>k.Key,StringComparer.Ordinal).First().Key;
  }
 }
}
}

