using RipMod;
record HayWorldSlots(int Side,int Hit,int FullHP,int RunnerHP,int Capacity,int MaxTicks,bool BlockAB,bool BlockBC,bool KillRunner,bool CallbackOK,int ExpectedSplits);
sealed class HayWorld {

 public sealed record Actor(string Token,int Id,string Role,Cell Pos,int HP,bool Fleeing,bool Arrived,Cell Target);
 readonly HayWorldSlots S;readonly HayLineage L=new();readonly Dictionary<string,Actor> Actors=new();readonly List<string> Trace=new();readonly HashSet<int> Visited=new(){0};
 int sequence=1,ticks=0,moves=0,regenerations=0,pairs=0,deaths=0,duplicateRejects=0;string? stopped;
 public HayWorld(HayWorldSlots s){S=s;Grid=new GridWorld(s.Side,s.BlockAB,s.BlockBC);L.Root(1);var p=new Cell(s.Side/2,s.Side/2);Actors.Add("root",new("root",1,"root",p,s.FullHP,false,false,p));Trace.Add("root at "+p);}
 readonly GridWorld Grid;
 readonly Dictionary<string,Queue<Cell>> Routes=new();
 readonly Dictionary<string,List<Cell>> Actual=new();
 int Room(Cell p)=>Grid.Room(p);
 bool Inside(Cell p)=>Grid.Inside(p);
 bool HasCapacity(Cell p)=>Actors.Values.Count(a=>a.HP>0&&Room(a.Pos)==Room(p))<S.Capacity;
 public void Hit(string token,int damage){
  if(!Actors.TryGetValue(token,out var a)||a.HP<=0){duplicateRejects++;return;}if(damage<=0)throw new ArgumentException("positive damage required");
  int hp=Math.Max(0,a.HP-damage);Actors[token]=a with{HP=hp};Trace.Add($"hit {token} {a.HP}->{hp}");if(hp>0)return;
  deaths++;if(!L.Death(token,a.Id))throw new InvalidOperationException("ledger mismatch");if(L.Death(token,a.Id))throw new InvalidOperationException("duplicate death accepted");duplicateRejects++;
  if(!L.Eligible(token)){Trace.Add("terminal "+token);return;}
  // Choose adjacent reachable room first; real path rebuilt for each generation.
  var destinations=Enumerable.Range(0,3).Where(r=>r!=Room(a.Pos)).Select(r=>new Cell(r*S.Side+S.Side/2,S.Side/2)).Where(HasCapacity).Select(p=>(p,path:Grid.Plan(a.Pos,p))).Where(x=>x.path!=null).OrderBy(x=>Visited.Contains(Room(x.p))).ThenBy(x=>x.path!.Count).ThenBy(x=>x.p.X).ToArray();
  if(destinations.Length==0||Actors.Values.Count(x=>x.HP>0&&Room(x.Pos)==Room(a.Pos))+2>S.Capacity){stopped="blocked or capacity";Trace.Add(stopped);return;}
  var target=destinations[0].p;if(!L.ReservePair(token,out string support,out string runner))throw new InvalidOperationException("pair reservation refused");int si=++sequence,ri=++sequence;
  if(!L.Bind(support,si)||!L.Bind(runner,ri))throw new InvalidOperationException("pair binding failed");
  Actors.Add(support,new(support,si,"support",a.Pos,S.FullHP,false,false,a.Pos));
  Actors.Add(runner,new(runner,ri,"runner",a.Pos,S.RunnerHP,true,false,target));Routes[runner]=new Queue<Cell>(destinations[0].path!.Skip(1));Actual[runner]=new List<Cell>{a.Pos};pairs++;Trace.Add($"split {token} -> {support}+{runner}; route {Room(a.Pos)}->{Room(target)}; HP {S.RunnerHP}");
 }
 public void Tick(){
  ticks++;foreach(var a in Actors.Values.Where(a=>a.Fleeing&&a.HP>0).ToArray()){
   if(ticks>S.MaxTicks){Actors[a.Token]=a with{Fleeing=false};stopped="deadline";Trace.Add(stopped);continue;}
   if(S.KillRunner){Hit(a.Token,S.FullHP);stopped="runner died before arrival";continue;}
   if(!GridWorld.CanStep(false,false,true,true,a.HP>0)){stopped="path contract";continue;}
   if(!Routes.TryGetValue(a.Token,out var route)||route.Count==0){Actors[a.Token]=a with{Fleeing=false};stopped="no path";continue;}
   Cell next=route.Dequeue();if(Room(next)!=Room(a.Pos)&&!HasCapacity(next)){Actors[a.Token]=a with{Fleeing=false};stopped="intermediate capacity";Trace.Add(stopped);continue;}if(!Grid.Neighbors(a.Pos).Contains(next))throw new InvalidOperationException("jump");
   moves++;Actual[a.Token].Add(next);var b=a with{Pos=next};Actors[a.Token]=b;Trace.Add($"tick {ticks} move {a.Token} {a.Pos.X},{a.Pos.Y}->{next.X},{next.Y} hp={a.HP}");
   if(next==a.Target){bool accepted=GridWorld.CanArrive(S.CallbackOK,b.HP>0,Room(next)==Room(a.Target),Inside(next)&&Actors.Values.Count(x=>x.HP>0&&Room(x.Pos)==Room(next))<=S.Capacity); // capacity includes runner itself, default >=4
    if(accepted&&L.Arrive(a.Token,a.Id)){Actors[a.Token]=b with{HP=S.FullHP,Fleeing=false,Arrived=true};regenerations++;Grid.ObserveArrival(Actual[a.Token]);Visited.Add(Room(next));Trace.Add($"arrival {a.Token}; regen {a.HP}->{S.FullHP}");}
    else{Actors[a.Token]=b with{Fleeing=false};stopped="arrival rejected";Trace.Add(stopped);}
   }
  }
 }
 public bool SupportTerminalCheck(){
  while(Actors["root"].HP>0)Hit("root",S.Hit);if(!Actors.ContainsKey("1S"))return false;int prior=L.Splits;while(Actors["1S"].HP>0)Hit("1S",S.Hit);Hit("1S",S.Hit);return L.Valid()&&L.Splits==prior&&Actors["1S"].HP==0&&!L.Eligible("1S");
 }
 public (bool ok,string detail) Run(){
  string token="root";for(int generation=0;generation<4;generation++){
   if(!Actors.TryGetValue(token,out var live)||live.HP<=0)break;while(Actors[token].HP>0)Hit(token,S.Hit);
   Hit(token,S.Hit); // duplicate click must not split twice
   if(generation==3)break;string next=(generation+1)+"R";if(!Actors.ContainsKey(next))break;
   while(Actors[next].Fleeing&&Actors[next].HP>0&&ticks<=S.MaxTicks+1)Tick();if(!Actors[next].Arrived)break;token=next;
  }
  bool ok=L.Valid()&&L.Splits==S.ExpectedSplits&&pairs==S.ExpectedSplits&&regenerations==S.ExpectedSplits&&deaths==S.ExpectedSplits+1&&moves>0&&Visited.Count==3&&Actors.Values.Count(x=>x.Role=="runner")==pairs&&Actors.Values.Count(x=>x.Role=="support")==pairs&&duplicateRejects>=deaths*2&&Actors.Values.All(x=>Inside(x.Pos));
  return(ok,$"3 equal {S.Side}x{S.Side} rooms; splits={L.Splits}; pairs={pairs}; regens={regenerations}; deaths={deaths}; ticks={ticks}; moves={moves}; duplicateRejected={duplicateRejects}; stop={stopped??"none"}; {GridMemory.Metrics}; events={string.Join(" | ",Trace)}");
 }
}
