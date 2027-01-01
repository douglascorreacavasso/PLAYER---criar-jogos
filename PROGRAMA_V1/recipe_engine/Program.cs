using System.Diagnostics;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using RipMod;

record Door(string From,string To,int Cost,bool Open);
record TrainSlots(int Candidates,int FreeSlots,int ArrivalSlots,bool TrainAlive,bool HomeBuilt,bool CargoAlive,bool NativeCallback,bool ArrivalHome,int Now,int Deadline,bool RestoreFault,int ExpectedCargo);
record Contract(string Version,string Context,string Family,string Goal,string SourceDigest,string[] Rooms,Door[] Doors,int BaseHP,int Attack,int HeroHP,int Reward,int PotFree,bool Pending,bool HasPath,bool CanMove,bool Callback,bool TargetRoom,bool Safe,int ExpectedHP,int ExpectedDamage,int ExpectedXP,int ExpectedGold,int ExpectedStore,string ExpectedDestination,TrainSlots? Train=null,HayWorldSlots? HayWorld=null,TrainWorldSlots? TrainWorld=null,DragonWorldSlots? DragonWorld=null,int RosterId=0);
record Step(string Id,string Provides,string[] Requires,string[] Families);
record Recipe(string Family,string[] Steps,string Hash);
record Entry(string ContractHash,string Signature,string Family,string Goal,string RecipeHash,string[] Steps,string SourceDigest,string Provenance,string FirstReceiptHash,string ReceiptProof);
record EdgeStat(string RecipeHash,double Weight,int Successes,int Failures,double TotalMs,double ExecutionMs,string LastReceipt,string LastOutcome);
record CacheFile(string Schema,string SourceDigest,Entry[] Entries,EdgeStat[]? Edges=null);
record Report(string Label,string Outcome,string Route,string ContractHash,string RecipeHash,string Trace,string[] Checks,string[] Failed,double DispatchMs,double SetupMs,double ExecutionMs,double TotalMs,string ReceiptHash,bool NativeValidated=false,double? EdgeWeightBefore=null,double? EdgeWeightAfter=null,string LearningEvent="none");
record Metric(double Median,double P95,double Min,double Max);
static class Program {
 const string Version="player.recipe.graph/8", Context="embedded-pure-rules-microtest";
 static readonly JsonSerializerOptions JS=new(){WriteIndented=true,PropertyNamingPolicy=JsonNamingPolicy.CamelCase};
 static readonly JsonSerializerOptions Canon=new(){PropertyNamingPolicy=JsonNamingPolicy.CamelCase};
 static string SourceDigest="";
 static readonly Dictionary<string,Step> Registry=new(){
  ["typed"]=new("typed","typed",[],["mutant","ender","cat","hay","train","hay-world","train-world","dragon-world","roster-base","roster-extra"]),
  ["route"]=new("route","route",["typed"],["mutant","ender","cat","hay","train","hay-world","train-world","dragon-world","roster-base","roster-extra"]),
  ["mutant-hp"]=new("mutant-hp","hp",["typed"],["mutant"]),
  ["mutant-hit"]=new("mutant-hit","mutant-proof",["hp","route"],["mutant"]),
  ["ender-profile"]=new("ender-profile","profile",["typed"],["ender"]),
  ["ender-first-hit"]=new("ender-first-hit","ender-proof",["profile","route"],["ender"]),
  ["cat-xp"]=new("cat-xp","xp",["typed","route"],["cat"]),
  ["cat-gold"]=new("cat-gold","cat-proof",["xp"],["cat"]),
  ["hay-clear"]=new("hay-clear","lifecycle",["typed"],["hay"]),
  ["hay-arrival"]=new("hay-arrival","hay-proof",["lifecycle","route"],["hay"]),
  ["train-capture"]=new("train-capture","cargo",["typed","route"],["train"]),
  ["train-transit"]=new("train-transit","transit",["cargo"],["train"]),
  ["train-release"]=new("train-release","train-proof",["transit"],["train"]),
  ["grid-topology"]=new("grid-topology","grid",["typed"],["hay-world","train-world","dragon-world"]),
  ["grid-step-contract"]=new("grid-step-contract","grid-step",["grid"],["hay-world","train-world"]),
  ["hay-world-ticks"]=new("hay-world-ticks","hay-world-proof",["grid-step"],["hay-world"]),
  ["train-world-ticks"]=new("train-world-ticks","train-world-proof",["grid-step"],["train-world"]),
  ["dragon-world-fire"]=new("dragon-world-fire","dragon-world-proof",["grid"],["dragon-world"]),
  ["roster-basics"]=new("roster-basics","roster-base-proof",["typed"],["roster-base"]),
  ["roster-extra"]=new("roster-extra","roster-extra-proof",["typed"],["roster-extra"])
 };
 static readonly Dictionary<string,string> Goals=new(){{"mutant","mutant-proof"},{"ender","ender-proof"},{"cat","cat-proof"},{"hay","hay-proof"},{"train","train-proof"},{"hay-world","hay-world-proof"},{"train-world","train-world-proof"},{"dragon-world","dragon-world-proof"},{"roster-base","roster-base-proof"},{"roster-extra","roster-extra-proof"}};
 static readonly Dictionary<string,string> NativeEvidence=new(){{"mutant","QA80 23/24; native fallback reference gap; focal attack/HP/height/damage proved"},{"ender","QA81 27/27 focal"},{"cat","QA82 24/24 focal XP and normal gold sent; deposit not proved"},{"hay","QA79 41/42; lifecycle passed, arrival/regen failed; no native arrival approval"},{"train","QA83 authored rule source + 7 pure unit tests; native gameplay NOT RUN"},{"hay-world","Q77LineageRules + Q79Contract native pure logic; QA79 cross-room regen not proved; standalone grid no game"},{"train-world","QA83 33/35 native; cross-room not proved; standalone shared grid Q17Rules"},{"dragon-world","QA83 Q17Gameplay stationary attack same-room head, cone6/.85, 650ms/2600ms, dynamic base attack; Q17Rules 10x HP/XP/gold; no native validation"},{"roster-base","Q18Rules custom IDs and corrected Shark/Kraken scale; native QA59 separate; no replay"},{"roster-extra","Q17Rules pure Titan and Scrap profile; native QA71 attacks only; Scrap no special behavior"}};
 static string Hash(string s)=>Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(s))).ToLowerInvariant();
 static string HashFile(string p)=>Convert.ToHexString(SHA256.HashData(File.ReadAllBytes(p))).ToLowerInvariant();
 static string J(object x)=>JsonSerializer.Serialize(x,Canon);
 static void Need(bool b,string msg){if(!b)throw new InvalidOperationException(msg);}
 static double Ms(long t)=>Stopwatch.GetElapsedTime(t).TotalMilliseconds;
 static void WriteAtomic(string path,object x){string full=Path.GetFullPath(path);Directory.CreateDirectory(Path.GetDirectoryName(full)!);var tmp=full+".tmp-"+Guid.NewGuid().ToString("N");try{using(var f=new FileStream(tmp,FileMode.CreateNew,FileAccess.Write,FileShare.None)){var buf=Encoding.UTF8.GetBytes(JsonSerializer.Serialize(x,JS));f.Write(buf);f.Flush(true);}File.Move(tmp,full,true);}finally{if(File.Exists(tmp))File.Delete(tmp);}}
 static Contract Normalize(Contract c)=>c with{Rooms=c.Rooms.OrderBy(x=>x,StringComparer.Ordinal).ToArray(),Doors=c.Doors.OrderBy(x=>x.From,StringComparer.Ordinal).ThenBy(x=>x.To,StringComparer.Ordinal).ThenBy(x=>x.Cost).ThenBy(x=>x.Open).ToArray()};
 static string Key(Contract c)=>Hash(J(Normalize(c)));
 static string Signature(Contract c)=>Hash(J(new{c.Version,c.Context,c.Family,c.Goal,c.SourceDigest,rooms=c.Rooms.OrderBy(x=>x).ToArray(),slots="baseHP:int,attack:int,heroHP:int,reward:int,potFree:int,pending:bool,hasPath:bool,canMove:bool,callback:bool,targetRoom:bool,safe:bool,expectedHP:int,expectedDamage:int,expectedXP:int,expectedGold:int,expectedStore:int,expectedDestination:room",trainSlots=c.Family=="train"?"Candidates:int,FreeSlots:int,ArrivalSlots:int,TrainAlive:bool,HomeBuilt:bool,CargoAlive:bool,NativeCallback:bool,ArrivalHome:bool,Now:int,Deadline:int,RestoreFault:bool,ExpectedCargo:int":null,worldSlots=c.Family=="hay-world"?"Side:int,Hit:int,FullHP:int,RunnerHP:int,Capacity:int,MaxTicks:int,BlockAB:bool,BlockBC:bool,KillRunner:bool,CallbackOK:bool,ExpectedSplits:int":null,trainWorldSlots=c.Family=="train-world"?"Side:int,Candidates:int,Capacity:int,MaxTicks:int,BlockAB:bool,BlockBC:bool,CallbackOK:bool,RestoreFault:bool,CargoAlive:bool,HomeBuilt:bool,ExpectedCargo:int":null,dragonWorldSlots=c.Family=="dragon-world"?"Side:int,BaseHP:int,ResolvedAttack:int,RewardBase:int,HeadX:int,HeadY:int,HeadPresent:bool,Fit:bool,TriggerMs:int,Targets:array<id:int,x:int,y:int,hp:int,alive:bool,carried:bool,clearRay:bool,expectedHit:bool>,ExpectedHP:int,ExpectedXP:int,ExpectedGold:int":null,rosterId=c.RosterId,graph="directed-positive-door-v1"}));
 static void Validate(Contract c){
  Need(c.Version==Version&&c.Context==Context&&c.SourceDigest==SourceDigest,"stale contract/runtime/source");
  Need(Goals.TryGetValue(c.Family,out var g)&&g==c.Goal,"family/goal unsupported");
  Need(c.Rooms!=null&&c.Rooms.Length==3&&c.Rooms.OrderBy(x=>x).SequenceEqual(new[]{"A","B","C"}),"rooms must be exactly A/B/C");
  Need(c.Doors!=null&&c.Doors.Length<=6&&c.Doors.Select(x=>(x.From,x.To)).Distinct().Count()==c.Doors.Length&&c.Doors.All(x=>x.From!=x.To&&c.Rooms.Contains(x.From)&&c.Rooms.Contains(x.To)&&x.Cost>0&&x.Cost<=1000),"invalid or ambiguous directed door graph");
  Need(c.BaseHP is >0 and <=10000&&c.Attack is >=0 and <=10000&&c.HeroHP is >0 and <=100000&&c.Reward is >=0 and <=100000&&c.PotFree is >=0 and <=100000,"invalid exact typed slots");
  Need(c.Family=="train"?c.Train!=null&&c.Train.Candidates is >=1 and <=12&&c.Train.FreeSlots is >=0 and <=12&&c.Train.ArrivalSlots is >=0 and <=12&&c.Train.Now is >=0 and <=120&&c.Train.Deadline is >=1 and <=120&&c.Train.ExpectedCargo is >=1 and <=4:c.Train==null,"invalid train typed slots");
  Need(c.Family=="hay-world"?c.HayWorld!=null&&c.HayWorld.Side is >=3 and <=9&&c.HayWorld.Hit is >=1 and <=1000&&c.HayWorld.FullHP is >=1 and <=1000&&c.HayWorld.FullHP<=c.HayWorld.Hit*20&&c.HayWorld.RunnerHP>0&&c.HayWorld.RunnerHP<c.HayWorld.FullHP&&c.HayWorld.Capacity is >=1 and <=12&&c.HayWorld.MaxTicks is >=1 and <=128&&c.HayWorld.ExpectedSplits==3:c.HayWorld==null,"invalid hay world typed slots");
  Need(c.Family=="train-world"?c.TrainWorld!=null&&c.TrainWorld.Side is >=3 and <=9&&c.TrainWorld.Candidates is >=1 and <=12&&c.TrainWorld.Capacity is >=1 and <=12&&c.TrainWorld.MaxTicks is >=1 and <=128&&c.TrainWorld.ExpectedCargo is >=1 and <=4:c.TrainWorld==null,"invalid train world slots");
  Need(c.Family=="dragon-world"?c.DragonWorld!=null&&c.DragonWorld.Side is >=3 and <=9&&c.DragonWorld.BaseHP is >=1 and <=10000&&c.DragonWorld.ResolvedAttack is >=1 and <=10000&&c.DragonWorld.RewardBase is >=0 and <=100000&&c.DragonWorld.TriggerMs is >=0 and <=10000&&c.DragonWorld.HeadX>=0&&c.DragonWorld.HeadX<3*c.DragonWorld.Side&&c.DragonWorld.HeadY>=0&&c.DragonWorld.HeadY<c.DragonWorld.Side&&c.DragonWorld.Targets!=null&&c.DragonWorld.Targets.Length is >=1 and <=16&&c.DragonWorld.Targets.All(t=>t.Id>0&&t.HP is >=0 and <=100000&&t.X>=0&&t.X<3*c.DragonWorld.Side&&t.Y>=0&&t.Y<c.DragonWorld.Side)&&c.DragonWorld.Targets.Select(t=>t.Id).Distinct().Count()==c.DragonWorld.Targets.Length:c.DragonWorld==null,"invalid dragon world slots");
  Need(c.Family=="roster-base"?c.RosterId is >=920001 and <=920003:c.Family=="roster-extra"?c.RosterId==920008||c.RosterId==920009||c.RosterId==920103:c.RosterId==0,"invalid roster ID");
  Need(c.ExpectedHP>=0&&c.ExpectedDamage>=0&&c.ExpectedXP>=0&&c.ExpectedGold>=0&&c.ExpectedStore>=0&&c.Rooms.Contains(c.ExpectedDestination),"invalid expected slots");
 }
 static Recipe ColdPlan(string family,string goal){
  var resolved=new HashSet<string>();var active=new HashSet<string>();var ordered=new List<string>();
  void Visit(string need){if(resolved.Contains(need))return;Need(active.Add(need),"cycle in prerequisites");var candidates=Registry.Values.Where(x=>x.Provides==need&&x.Families.Contains(family)).OrderBy(x=>x.Id).ToArray();Need(candidates.Length==1,"ambiguous or missing verifier "+need);foreach(var p in candidates[0].Requires)Visit(p);ordered.Add(candidates[0].Id);active.Remove(need);resolved.Add(need);}
  Visit(goal);return BuildRecipe(family,ordered.ToArray());
 }
 static Recipe BuildRecipe(string family,string[] steps)=>new(family,steps,Hash(J(new{Version,SourceDigest,family,steps})));
 static bool ValidReceipt(Entry e){try{if(!IsHash(e.FirstReceiptHash)||e.ReceiptProof==null||e.ReceiptProof.Length>12000||Hash(e.ReceiptProof)!=e.FirstReceiptHash)return false;using var doc=JsonDocument.Parse(e.ReceiptProof);var p=doc.RootElement;return p.GetProperty("key").GetString()==e.ContractHash&&p.GetProperty("recipeHash").GetString()==e.RecipeHash&&p.GetProperty("outcome").GetString()=="PASSED_MICROTEST"&&p.GetProperty("scope").GetString()==Context&&p.GetProperty("failed").GetArrayLength()==0&&p.GetProperty("checks").GetArrayLength()>=e.Steps.Length;}catch{return false;}}
 static bool ValidRecipe(Entry e){if(e.SourceDigest!=SourceDigest||!Goals.TryGetValue(e.Family,out var goal)||goal!=e.Goal||e.Steps==null||e.Steps.Length is <1 or >12||e.Steps.Distinct().Count()!=e.Steps.Length)return false;var provides=new HashSet<string>();foreach(var id in e.Steps){if(!Registry.TryGetValue(id,out var s)||!s.Families.Contains(e.Family)||s.Requires.Any(x=>!provides.Contains(x))||!provides.Add(s.Provides))return false;}return provides.Contains(goal)&&BuildRecipe(e.Family,e.Steps).Hash==e.RecipeHash;}
 sealed class Graph {
  readonly Dictionary<string,Entry> exact=new();
  readonly Dictionary<string,List<Entry>> families=new();
  readonly Dictionary<string,EdgeStat> stats=new();
  public EdgeStat[] Edges=>stats.Values.OrderBy(x=>x.RecipeHash).ToArray();
  public double? Weight(string hash)=>stats.TryGetValue(hash,out var x)?x.Weight:null;
  public int Count=>exact.Count;
  public int RejectedLoad{get;private set;}
  public Entry[] Entries=>exact.Values.OrderBy(e=>e.ContractHash).ToArray();
  public void Insert(Entry e){Need(ValidRecipe(e)&&ValidReceipt(e),"invalid recipe/receipt integrity");if(exact.TryGetValue(e.ContractHash,out var old)){Need(old.RecipeHash==e.RecipeHash,"ambiguous exact record");return;}exact.Add(e.ContractHash,e);if(!families.TryGetValue(e.Signature,out var es)){es=[];families[e.Signature]=es;}es.Add(e);if(!stats.ContainsKey(e.RecipeHash))stats.Add(e.RecipeHash,new EdgeStat(e.RecipeHash,.60,0,0,0,0,"",""));}
  public (Recipe recipe,string route,string trace) Resolve(Contract c,string key,string sig,bool cold){
   if(!cold&&exact.TryGetValue(key,out var hit)&&hit.Signature==sig&&hit.Family==c.Family&&hit.Goal==c.Goal&&hit.SourceDigest==SourceDigest&&(Weight(hit.RecipeHash)??0)>=.20)return(BuildRecipe(hit.Family,hit.Steps),"exact",$"{key}->verified_recipe:{hit.RecipeHash}");
   if(!cold&&families.TryGetValue(sig,out var pool)){
    var candidates=pool.Where(e=>e.Family==c.Family&&e.Goal==c.Goal&&e.SourceDigest==SourceDigest&&(Weight(e.RecipeHash)??0)>=.35).GroupBy(e=>e.RecipeHash).Select(g=>g.First()).ToArray();
    // Structural signature is a hard equality gate; weighted edges only among matching recipes. No lexical approximate answer retrieval.
    if(candidates.Length==1){var e=candidates[0];return(BuildRecipe(e.Family,e.Steps),"similar",$"{key}->instance_of:{sig}->related_recipe:{e.RecipeHash};typed_signature_match=1;edge_weight={Weight(e.RecipeHash):F3};fresh_slots");}
   }
   var p=ColdPlan(c.Family,c.Goal);return(p,"cold",$"planner:{c.Goal}->{p.Hash}; no trusted answer cache");
  }
  public (double? before,double? after,string evt) Observe(Recipe recipe,bool passed,double total,double execution,string receipt){
   if(!stats.TryGetValue(recipe.Hash,out var x))return(null,null,"failed_unlearned_no_edge");
   double before=x.Weight;double after=Math.Clamp(before+(passed?.05:-.10),0,1);
   stats[recipe.Hash]=x with{Weight=after,Successes=x.Successes+(passed?1:0),Failures=x.Failures+(passed?0:1),TotalMs=x.TotalMs+total,ExecutionMs=x.ExecutionMs+execution,LastReceipt=receipt,LastOutcome=passed?"PASSED_MICROTEST":"FAILED_MICROTEST"};
   return(before,after,passed?"verified_execution_weight_up":"failed_execution_weight_down_no_new_recipe");
  }
  public void Save(string path)=>WriteAtomic(path,new CacheFile("player.recipe.cache/2",SourceDigest,Entries,Edges));
  public static Graph Load(string path){
   var g=new Graph();if(!File.Exists(path))return g;if(new FileInfo(path).Length>16_000_000){g.RejectedLoad++;return g;}
   try{var f=JsonSerializer.Deserialize<CacheFile>(File.ReadAllText(path),JS);if(f==null||f.Schema!="player.recipe.cache/2"||f.SourceDigest!=SourceDigest||f.Entries==null||f.Entries.Length>10000){g.RejectedLoad++;return g;}
    foreach(var e in f.Entries){if(e==null||!ValidRecipe(e)||!ValidReceipt(e)||!IsHash(e.ContractHash)||!IsHash(e.Signature)||!IsHash(e.FirstReceiptHash)||e.Provenance!=NativeEvidence[e.Family]||g.exact.ContainsKey(e.ContractHash)){g.RejectedLoad++;continue;}g.Insert(e);}
    if(f.Edges==null){g.RejectedLoad++;}else{var used=new HashSet<string>();foreach(var e in f.Edges){if(e==null||!g.stats.ContainsKey(e.RecipeHash)||!used.Add(e.RecipeHash)||!double.IsFinite(e.Weight)||e.Weight<0||e.Weight>1||e.Successes<0||e.Failures<0||!double.IsFinite(e.TotalMs)||e.TotalMs<0||!double.IsFinite(e.ExecutionMs)||e.ExecutionMs<0||((e.Successes+e.Failures)>0&&!IsHash(e.LastReceipt))){g.RejectedLoad++;continue;}g.stats[e.RecipeHash]=e;}if(used.Count!=g.stats.Count)g.RejectedLoad++;}
   }catch(Exception){g=new Graph();g.RejectedLoad++;}return g;
  }
 }
 static bool IsHash(string s)=>s!=null&&s.Length==64&&s.All(c=>c is >= '0' and <= '9'||c is >= 'a' and <= 'f');
 sealed class Fixture {
  public readonly Contract C;public readonly Dictionary<string,List<(string node,double cost)>> Graph; public Dictionary<string,double> Costs=new();public int HP,Damage;public bool FirstConsumed;public List<(int id,bool move,bool attack,bool collider)> Cargo=new();public bool Captured,TransitOK;
  public Fixture(Contract c){C=c;Graph=c.Rooms.ToDictionary(x=>x,x=>new List<(string,double)>());foreach(var d in c.Doors.Where(x=>x.Open))Graph[d.From].Add((d.To,d.Cost));}
 }
 static (string[] checks,string[] failed) Execute(Fixture f,Recipe recipe){
  var c=f.C;var ok=new List<string>();var bad=new List<string>();void C(bool pass,string message){(pass?ok:bad).Add(message);}
  foreach(var id in recipe.Steps){
   switch(id){
    case "typed":Validate(c);C(true,"typed contract validated fresh");break;
    case "route":f.Costs=EnderRoute.Costs("A",n=>f.Graph[n],n=>n[0]);C(f.Costs.ContainsKey(c.ExpectedDestination),$"directed route A->{c.ExpectedDestination} recomputed");break;
    case "mutant-hp":f.HP=Q17Rules.HP(Q17Rules.Mutant,c.BaseHP);C(f.HP==c.ExpectedHP,$"HP actual pure rule {f.HP}");break;
    case "mutant-hit":f.Damage=Math.Min(c.HeroHP,c.Attack*2);C(c.Attack==18&&f.Damage==c.ExpectedDamage,$"two modeled raw hits={f.Damage}; no native encounter");break;
    case "ender-profile":f.HP=EnderRule.Vida(c.BaseHP);C(f.HP==c.ExpectedHP&&EnderRule.Damage()==0,$"actual pure Ender rules HP={f.HP} damage=0");break;
    case "ender-first-hit":bool first=EnderRule.FirstValidHit(f.FirstConsumed,true,true,false,1);f.FirstConsumed=first;C(first&&!EnderRule.FirstValidHit(f.FirstConsumed,true,true,false,1),"first valid hit only (pure rule)");bool chosen=EnderRoute.Choose(f.Costs,n=>n[0],n=>n!="A",out string target);C(chosen&&target==c.ExpectedDestination,$"farthest reachable selected={target}; modeled not actual teleport");break;
    case "cat-xp":int xp=Q17Rules.Reward(c.Reward,Q17Rules.XP(Q17Rules.Cat));C(xp==c.ExpectedXP,$"actual pure XP multiplier={xp}");break;
    case "cat-gold":int sent=Q17Rules.Reward(c.Reward,Q17Rules.Gold(Q17Rules.Cat));int stored=Math.Min(sent,c.PotFree);C(sent==c.ExpectedGold&&stored==c.ExpectedStore,$"modeled capacity gold sent={sent}, stored={stored}; no native deposit proof");break;
    case "hay-clear":C(Q79Contract.CanIssue(c.Pending,c.HasPath,c.CanMove,true,true),"actual pure native contract clear eligibility");break;
    case "hay-arrival":C(Q79Contract.AcceptCallback(c.Callback,true,c.TargetRoom,c.Safe),"actual pure callback/room/safety contract; no native arrival proof");break;
    case "train-capture":{
     var t=c.Train!;int wanted=Math.Min(t.Candidates,Q17Rules.MaxCargo);bool eligible=t.TrainAlive&&t.HomeBuilt&&t.CargoAlive&&t.FreeSlots>=wanted&&f.Costs.ContainsKey(c.ExpectedDestination);
     if(eligible){for(int k=0;k<wanted;k++)f.Cargo.Add((k,k%2==0,k%2!=0,k%2==0));f.Captured=true;}
     C(f.Captured&&f.Cargo.Count==t.ExpectedCargo&&f.Cargo.Count<=Q17Rules.MaxCargo,"modeled native capture reservation and cap="+f.Cargo.Count);
     C(!Q17Rules.CanAttackTrain(false,f.Captured),"pure rule: no attack before delivery");break;}
    case "train-transit":{
     var t=c.Train!;bool abort=Q17Rules.AbortTransport(t.TrainAlive,t.HomeBuilt,t.CargoAlive,t.Now,t.Deadline);
     f.TransitOK=f.Captured&&!abort&&t.NativeCallback&&t.ArrivalHome&&f.Costs.ContainsKey(c.ExpectedDestination);
     C(f.TransitOK,"pure abort predicate + modeled directed route/callback/home; no actual movement proof");
     C(!Q17Rules.CanAttackTrain(false,true),"pure rule: attack blocked while carrying");break;}
    case "train-release":{
     var t=c.Train!;bool success=f.TransitOK&&t.ArrivalSlots>=f.Cargo.Count&&f.Cargo.Count>0;var before=f.Cargo.ToArray();
     // Model parent/control/collider snapshots and finally cleanup in QA83 Q17Gameplay.cs.
     var restored=before.Select((x,i)=>t.RestoreFault&&i==0?(x.id,!x.move,x.attack,x.collider):x).ToArray();f.Cargo.Clear();
     C(success,"modeled safe release capacity and destination");C(restored.SequenceEqual(before)&&f.Cargo.Count==0,"modeled control/collider values restored and cargo cleared (not native)");
     C(Q17Rules.CanAttackTrain(success,false),"pure post-delivery attack gate");break;}
    case "grid-topology":int side=c.HayWorld?.Side??c.TrainWorld?.Side??c.DragonWorld!.Side;var grid=new GridWorld(side,c.HayWorld?.BlockAB??c.TrainWorld?.BlockAB??false,c.HayWorld?.BlockBC??c.TrainWorld?.BlockBC??false);C(Enumerable.Range(0,3).All(i=>grid.Inside(grid.Center(i))&&grid.Room(grid.Center(i))==i),"shared three-square topology verified");break;
    case "grid-step-contract":C(GridWorld.CanStep(false,false,true,true,true)&&!GridWorld.CanStep(true,false,true,true,true)&&GridWorld.CanArrive(true,true,true,true)&&!GridWorld.CanArrive(false,true,true,true),"shared Q79 step/arrival contract fresh");break;
    case "roster-basics":C(Q18Rules.CustomId(c.RosterId),"actual Q18 custom catalog ID");if(c.RosterId!=920003)C(Q18Rules.SharkScale(3)==1,"actual Q18 normalized model scale1; native 2x multiplier not reapplied in pure model");else C(Q18Rules.SharkScale(3)==1&&c.RosterId==920003,"mirror custom ID registered; no extra native split claim");break;
    case "roster-extra":C(Q18Rules.CustomId(c.RosterId),"actual Q18 custom catalog ID");if(c.RosterId==920009){C(Q17Rules.XP(c.RosterId)==5&&Q17Rules.Gold(c.RosterId)==5&&Q17Rules.Reward(7,Q17Rules.XP(c.RosterId))==35,"Titan pure XP/gold5x, no actual deposit");C(Q17Rules.InCone(-1,2.2,2.2,-1)&&Q17Rules.InCone(.96,4,4,.96)&&Q17Rules.InCone(.65,3,3,.65)&&!Q17Rules.InCone(.64,3,3,.65),"three source cone thresholds and boundary");}else if(c.RosterId==920008){C(Q17Rules.HP(c.RosterId,20)==20&&Q17Rules.XP(c.RosterId)==1&&Q17Rules.Gold(c.RosterId)==1,"Scrap base native profile pure only; no special rule");}break;
    case "dragon-world-fire":var dw=new DragonWorld(c.DragonWorld!);var dr=dw.Run();C(dr.ok,dr.detail);break;
    case "train-world-ticks":var tw=new TrainWorld(c.TrainWorld!);var tr=tw.Run();C(tr.ok,tr.detail);break;
    case "hay-world-ticks":var w=new HayWorld(c.HayWorld!);var result=w.Run();C(result.ok,result.detail);C(new HayWorld(c.HayWorld!).SupportTerminalCheck(),"support death terminal, duplicate cannot split");break;
    default:throw new InvalidOperationException("unknown verifier");
   }
  }return(ok.ToArray(),bad.ToArray());
 }
 static Report Run(string label,Contract c,Graph graph,bool cold=false,bool learn=true){
  long t=Stopwatch.GetTimestamp();GridMemory.Begin(cold);Validate(c);string key=Key(c),sig=Signature(c);var (p,route,trace)=graph.Resolve(c,key,sig,cold);double dispatch=Ms(t);long s=Stopwatch.GetTimestamp();var f=new Fixture(c);double setup=Ms(s);long e=Stopwatch.GetTimestamp();var (checks,failed)=Execute(f,p);double exec=Ms(e);double total=Ms(t);string outcome=failed.Length==0?"PASSED_MICROTEST":"FAILED_MICROTEST";var proof=J(new{label,key,recipeHash=p.Hash,outcome,checks,failed,scope=Context,nonce=Guid.NewGuid().ToString("N")});var rh=Hash(proof);
  double? before=null,after=null;string evt="none";
  if(learn){if(failed.Length==0)graph.Insert(new Entry(key,sig,c.Family,c.Goal,p.Hash,p.Steps,SourceDigest,NativeEvidence[c.Family],rh,proof));(before,after,evt)=graph.Observe(p,failed.Length==0,total,exec,rh);}
  return new(label,outcome,route,key,p.Hash,trace,checks,failed,dispatch,setup,exec,total,rh,false,before,after,evt);
 }
 static Contract Make(string family,int variant=0){
  // Holdout variants have separately specified expected data; no expectation computed by verifier under test.
  Door[] doors=variant==2?[new("A","B",4,true),new("B","C",5,true),new("A","C",1,false)]:variant==1&&family=="hay"?[new("A","B",3,true),new("B","C",4,true)]:[new("A","B",2,true),new("B","C",3,true)];
  int hp=family=="mutant"?(variant==0?60:45):family=="ender"?(variant==0?20:30):20;int attack=family=="mutant"?18:0;
  int reward=family=="cat"?(variant==0?79:41):0;int pot=family=="cat"?(variant==0?41:15):0;
  return new(Version,Context,family,Goals[family],SourceDigest,["A","B","C"],doors,hp,attack,222,reward,pot,false,false,true,true,true,true,
   family=="mutant"?(variant==0?120:90):family=="ender"?(variant==0?100:150):0,family=="mutant"?36:0,family=="cat"?(variant==0?158:82):0,reward,pot,"C",family=="train"?new TrainSlots(variant==0?2:variant==1?6:3,4,4,true,true,true,true,true,10+variant,20,false,variant==0?2:variant==1?4:3):null,family=="hay-world"?new HayWorldSlots(variant==0?3:variant==1?5:7,variant==0?10:13,variant==0?20:30,variant==0?8:11,6,128,false,false,false,true,3):null,family=="train-world"?new TrainWorldSlots(3,variant==0?2:variant==1?6:3,4,128,false,false,true,false,true,true,variant==0?2:variant==1?4:3):null,family=="dragon-world"?MakeDragon(variant):null,family=="roster-base"?920001+variant:family=="roster-extra"?(variant==0?920008:variant==1?920009:920103):0);
 }
 static DragonWorldSlots MakeDragon(int variant){
  int x=variant==0?10:15;int hp=variant==0?20:30,attack=variant==0?12:18,reward=variant==0?7:11;
  DragonTarget[] targets=variant==0?[new(1,11,4,50,true,false,true,true),new(2,13,5,50,true,false,true,true),new(3,9,4,50,true,false,true,false),new(4,10,6,50,true,false,true,false),new(5,17,4,50,true,false,true,false),new(6,14,4,50,true,false,false,false),new(7,12,4,50,true,true,true,false),new(8,12,3,0,false,false,true,false)]:[new(1,16,4,50,true,false,true,true),new(2,17,5,50,true,false,true,true),new(3,14,4,50,true,false,true,false),new(4,15,6,50,true,false,true,false),new(5,18,4,50,true,false,true,false),new(6,17,4,50,true,false,false,false),new(7,16,5,50,true,true,true,false),new(8,17,3,0,false,false,true,false)];
  return new DragonWorldSlots(9,hp,attack,reward,x,4,true,true,650+variant,targets,variant==0?200:300,variant==0?70:110,variant==0?70:110);
 }
 static Metric Stats(IEnumerable<double> vals){var v=vals.OrderBy(x=>x).ToArray();return new(v[v.Length/2],v[(int)Math.Floor((v.Length-1)*.95)],v[0],v[^1]);}
 static object Bench(IEnumerable<Report> xs){var a=xs.ToArray();return new{n=a.Length,dispatch_ms=Stats(a.Select(x=>x.DispatchMs)),setup_ms=Stats(a.Select(x=>x.SetupMs)),execution_ms=Stats(a.Select(x=>x.ExecutionMs)),total_ms=Stats(a.Select(x=>x.TotalMs)),passed=a.Count(x=>x.Outcome=="PASSED_MICROTEST")};}
 static void Check(bool ok,string name,List<string> passed){Need(ok,name);passed.Add(name);}
 static void VerifyPins(string sourceDir){
  var pins=JsonSerializer.Deserialize<Dictionary<string,string>>(File.ReadAllText(Path.Combine(sourceDir,"source-pins.json")))!;
  foreach(var k in new[]{"Q17Rules.cs","EnderRule.cs","EnderRoute.cs","Q79Contract.cs","Q77LineageRules.cs","HayWorld.cs","GridWorld.cs","TrainWorld.cs","DragonWorld.cs","Q18Rules.cs","Program.cs","provenance.json"})
   Need(pins.TryGetValue(k,out var v)&&HashFile(Path.Combine(sourceDir,k))==v,"portable source pin mismatch "+k);
  SourceDigest=Hash(J(pins.OrderBy(x=>x.Key).ToArray()));
 }
 static int Worker(string engineDir,string suppliedData){
  string parent=Path.GetFullPath(Environment.GetEnvironmentVariable("PLAYER_RECIPE_DATA_ROOT")??throw new InvalidOperationException("profile root required"));string data=Path.GetFullPath(suppliedData);Need(data==Path.Combine(parent,"recipe-graph"),"isolated recipe profile required");Directory.CreateDirectory(data);
  string cachePath=Path.Combine(data,"cache.json");var graph=Graph.Load(cachePath);GridMemory.Initialize(data,SourceDigest);var strict=new JsonSerializerOptions{PropertyNamingPolicy=JsonNamingPolicy.CamelCase,UnmappedMemberHandling=System.Text.Json.Serialization.JsonUnmappedMemberHandling.Disallow};
  Console.WriteLine(J(new{ok=true,ready=true,sourceDigest=SourceDigest,nativeValidated=false,cacheCount=graph.Count,rejectedLoad=graph.RejectedLoad}));Console.Out.Flush();
  string? line;while((line=Console.ReadLine())!=null){
   try{Need(line.Length<=100000,"request too large");using var doc=JsonDocument.Parse(line);var b=doc.RootElement;string cmd=b.GetProperty("command").GetString()??"";object result;
    if(cmd=="shutdown"){Console.WriteLine(J(new{ok=true,shutdown=true}));Console.Out.Flush();return 0;}
    if(cmd=="status"){result=new{ok=true,sourceDigest=SourceDigest,cacheCount=graph.Count,rejectedLoad=graph.RejectedLoad,nativeValidated=false,neuralWeightsUpdated=false,edges=graph.Edges,recipes=graph.Entries.Select(e=>new{e.Family,e.Goal,e.RecipeHash,e.ContractHash,e.Steps,e.FirstReceiptHash}).ToArray(),gridSegments=GridMemory.Export(),families=Goals.Keys.OrderBy(x=>x).ToArray()};}
    else if(cmd=="template"){var family=b.GetProperty("family").GetString()??"";int variant=b.GetProperty("variant").GetInt32();Need(Goals.ContainsKey(family)&&variant is >=0 and <=2,"invalid template");result=new{ok=true,contract=Make(family,variant),nativeValidated=false};}
    else if(cmd=="reset"){Need(b.GetProperty("confirm").GetBoolean(),"explicit reset confirmation required");string? backup=null;if(File.Exists(cachePath)){string dir=Path.Combine(data,"backups");Directory.CreateDirectory(dir);backup="cache-"+DateTime.UtcNow.ToString("yyyyMMdd-HHmmss")+"-"+Guid.NewGuid().ToString("N")[..8]+".json";File.Copy(cachePath,Path.Combine(dir,backup),false);}graph=new Graph();graph.Save(cachePath);GridMemory.Reset();result=new{ok=true,reset=true,backup,cacheCount=graph.Count,nativeValidated=false};}
    else if(cmd=="batch"){
     Need(graph.RejectedLoad==0,"cache rejected, explicit reset required");long check=Stopwatch.GetTimestamp();string previousDigest=SourceDigest;VerifyPins(engineDir);Need(previousDigest==SourceDigest,"source generation changed, restart required");double pinsMs=Ms(check);
     var items=b.GetProperty("items");Need(items.ValueKind==JsonValueKind.Array&&items.GetArrayLength() is >0 and <=32,"batch 1..32 required");var contracts=new List<(Contract c,string label,bool cold)>();
     foreach(var x in items.EnumerateArray()){var c=JsonSerializer.Deserialize<Contract>(x.GetProperty("contract").GetRawText(),strict)??throw new InvalidOperationException("contract required");Validate(c);string label=x.GetProperty("label").GetString()??"";Need(label.Length is >0 and <=80,"label length invalid");contracts.Add((c,label,x.GetProperty("cold").GetBoolean()));}
     bool learnBatch=b.TryGetProperty("learn",out var lb)&&lb.GetBoolean();if(learnBatch)Need(contracts.Select(x=>Key(x.c)).Distinct().Count()==contracts.Count,"learning batch requires distinct exact contracts");var reports=contracts.Select(x=>{var r=Run(x.label,x.c,graph,x.cold,learnBatch);if(learnBatch&&r.Outcome=="PASSED_MICROTEST")GridMemory.Defer(r.ReceiptHash);return r;}).ToArray();string batchId=Hash(J(reports.Select(x=>x.ReceiptHash).ToArray()));long t=Stopwatch.GetTimestamp();string directory=Path.Combine(data,"batches");Directory.CreateDirectory(directory);WriteAtomic(Path.Combine(directory,batchId+".json"),new{batchId,reports,scope=Context,learn=learnBatch});double receiptMs=Ms(t);double cacheMs=0;if(learnBatch){t=Stopwatch.GetTimestamp();graph.Save(cachePath);GridMemory.FinalizeBatch(batchId);cacheMs=Ms(t);}
     result=new{ok=true,batchId,reports,cacheCount=graph.Count,receiptMs,pinsMs,cacheMs,learn=learnBatch,nativeValidated=false,neuralWeightsUpdated=false};
    }
    else if(cmd=="run"){
     Need(graph.RejectedLoad==0,"cache rejected, explicit reset required");long pinStart=Stopwatch.GetTimestamp();string previousDigest=SourceDigest;VerifyPins(engineDir);Need(previousDigest==SourceDigest,"source generation changed, restart required");double pinsMs=Ms(pinStart);var c=JsonSerializer.Deserialize<Contract>(b.GetProperty("contract").GetRawText(),strict)??throw new InvalidOperationException("contract required");string label=b.GetProperty("label").GetString()??"";Need(label.Length is >0 and <=80,"label length invalid");bool cold=b.GetProperty("cold").GetBoolean(),learn=b.GetProperty("learn").GetBoolean();
     var report=Run(label,c,graph,cold,learn);long t=Stopwatch.GetTimestamp();string receiptDir=Path.Combine(data,"receipts");Directory.CreateDirectory(receiptDir);string receiptPath=Path.Combine(receiptDir,report.ReceiptHash+".json");Need(!File.Exists(receiptPath),"receipt collision");WriteAtomic(receiptPath,report);double receiptMs=Ms(t);double cacheMs=0;
     if(learn&&report.LearningEvent!="none"&&report.LearningEvent!="failed_unlearned_no_edge"){t=Stopwatch.GetTimestamp();graph.Save(cachePath);if(report.Outcome=="PASSED_MICROTEST")GridMemory.Commit(report.ReceiptHash);cacheMs=Ms(t);}
     result=new{ok=true,report,cacheCount=graph.Count,receiptMs,cacheMs,pinsMs,neuralWeightsUpdated=false};
    }else throw new InvalidOperationException("unknown worker command");
    Console.WriteLine(J(result));Console.Out.Flush();
   }catch(Exception e){graph=Graph.Load(cachePath);try{GridMemory.Initialize(data,SourceDigest);}catch{}Console.WriteLine(J(new{ok=false,error=e.Message,nativeValidated=false}));Console.Out.Flush();}
  }return 0;
 }
 static int Main(string[] args){
  try{
   Need(args.Length>=2,"usage: benchmark <candidate folder>");string dir=Path.GetFullPath(args[1]);Need(Directory.Exists(dir)&&File.Exists(Path.Combine(dir,"source-pins.json")),"candidate path");VerifyPins(dir);
   // Constrain only this benchmark process, not other applications.
   if(OperatingSystem.IsWindows()){using var p=Process.GetCurrentProcess();long allowed=p.ProcessorAffinity.ToInt64();long first=allowed&-allowed;Need(first!=0,"no CPU affinity");p.ProcessorAffinity=(nint)first;}
   if(args[0]=="worker"){Need(args.Length==3,"worker candidate data dir required");return Worker(dir,args[2]);}
   Need(args[0]=="benchmark","only isolated benchmark or worker supported");
   string runDir=Path.Combine(dir,"runs","run-"+DateTime.UtcNow.ToString("yyyyMMdd-HHmmss")+"-"+Guid.NewGuid().ToString("N")[..6]);Directory.CreateDirectory(runDir);
   var cache=new Graph();var receipts=new List<Report>();var tests=new List<string>();var families=new[]{"mutant","ender","cat","hay"};
   foreach(var family in families){var c=Make(family);var a=Run(family+"-first",c,cache);receipts.Add(a);Check(a.Route=="cold"&&a.Outcome=="PASSED_MICROTEST"&&!a.NativeValidated,"cold "+family,tests);var b=Run(family+"-exact",c,cache);receipts.Add(b);Check(b.Route=="exact"&&b.Outcome=="PASSED_MICROTEST"&&b.ReceiptHash!=a.ReceiptHash,"exact rerun "+family,tests);var h=Run(family+"-holdout",Make(family,1),cache,learn:false);receipts.Add(h);Check(h.Route=="similar"&&h.Outcome=="PASSED_MICROTEST","similar typed holdout "+family,tests);var h2=Run(family+"-graph-holdout",Make(family,2),cache,learn:false);receipts.Add(h2);Check(h2.Route=="similar"&&h2.Outcome=="PASSED_MICROTEST","similar new directed graph "+family,tests);}
   Check(cache.Count==4,"only successful first contracts learned, holdouts not trained",tests);
   // Exact hit on altered expected result is impossible because expected data participates in contract hash.
   var neg=Make("mutant") with{ExpectedDamage=35};var nr=Run("changed expected negative",neg,cache);receipts.Add(nr);Check(nr.Route=="similar"&&nr.Outcome=="FAILED_MICROTEST"&&cache.Count==4,"similar false result rejected",tests);
   var blocked=Make("ender") with{Doors=[new("A","B",2,true),new("B","C",3,false)]};var br=Run("blocked directed room",blocked,cache);receipts.Add(br);Check(br.Outcome=="FAILED_MICROTEST"&&cache.Count==4,"closed door revalidated cold physics model",tests);
   var stale=Make("hay") with{Callback=false};var sr=Run("false native callback fixture",stale,cache);receipts.Add(sr);Check(sr.Outcome=="FAILED_MICROTEST"&&cache.Count==4,"failed arrival not cached",tests);
   var pending=Make("hay") with{Pending=true};var pr=Run("pending stale path",pending,cache);receipts.Add(pr);Check(pr.Outcome=="FAILED_MICROTEST"&&cache.Count==4,"pending request not accepted",tests);
   try{Run("invalid source",Make("cat") with{SourceDigest=new string('0',64)},cache);Need(false,"source should reject");}catch(InvalidOperationException e){Check(e.Message.Contains("stale contract"),"changed source invalidates",tests);}
   try{Run("wrong goal",Make("cat") with{Goal="hay-proof"},cache);Need(false,"goal should reject");}catch(InvalidOperationException e){Check(e.Message.Contains("family/goal"),"typed goal mismatch rejected",tests);}
   string cp=Path.Combine(runDir,"cache.json");long ts=Stopwatch.GetTimestamp();cache.Save(cp);double diskSave=Ms(ts);ts=Stopwatch.GetTimestamp();var loaded=Graph.Load(cp);double diskLoad=Ms(ts);Check(loaded.Count==4&&loaded.RejectedLoad==0,"durable graph reload",tests);
   var rr=Run("reload exact fresh microtest",Make("cat"),loaded,false,false);receipts.Add(rr);Check(rr.Route=="exact"&&rr.Outcome=="PASSED_MICROTEST","reload still executes",tests);
   var tamperedPath=Path.Combine(runDir,"tampered-cache.json");var entries=loaded.Entries;entries[0]=entries[0] with{RecipeHash=new string('0',64)};WriteAtomic(tamperedPath,new CacheFile("player.recipe.cache/2",SourceDigest,entries,loaded.Edges));var bad=Graph.Load(tamperedPath);Check(bad.Count==3&&bad.RejectedLoad>=1,"tampered recipe fails load",tests);
   var wrongSourcePath=Path.Combine(runDir,"wrong-source-cache.json");WriteAtomic(wrongSourcePath,new CacheFile("player.recipe.cache/2",new string('0',64),loaded.Entries,loaded.Edges));var wrong=Graph.Load(wrongSourcePath);Check(wrong.Count==0&&wrong.RejectedLoad==1,"stale graph rejected",tests);
   var reset=new Graph();var res=Run("reset cold",Make("mutant"),reset,learn:false);Check(res.Route=="cold"&&reset.Count==0,"reset does not use old graph",tests);receipts.Add(res);
   // Ambiguity explicit negative: construct two different valid topological step orders for same Cat family under distinct contract hashes.
   var amb=new Graph();var h1=loaded.Entries.Single(x=>x.Family=="cat");
   // Deliberate graph ambiguity from an added valid route before typed-independent proof: use Ender profile and route reordered.
   var ee=loaded.Entries.Single(x=>x.Family=="ender");
   var altReal=BuildRecipe("ender",["typed","route","ender-profile","ender-first-hit"]);amb.Insert(ee);// Construct a second genuinely executed independent recipe/receipt to exercise ambiguity refusal.
   var altContract=Make("ender",2);var altKey=Key(altContract);var (altChecks,altFailed)=Execute(new Fixture(altContract),altReal);Need(altFailed.Length==0,"alternate recipe execution failed");
   var altProof=J(new{label="independent reordered verify recipe",key=altKey,recipeHash=altReal.Hash,outcome="PASSED_MICROTEST",checks=altChecks,failed=altFailed,scope=Context,nonce=Guid.NewGuid().ToString("N")});
   amb.Insert(new Entry(altKey,Signature(altContract),"ender",Goals["ender"],altReal.Hash,altReal.Steps,SourceDigest,NativeEvidence["ender"],Hash(altProof),altProof));
   var am=Run("ambiguous similar recipe",Make("ender",1),amb,learn:false);receipts.Add(am);Check(am.Route=="cold"&&am.Outcome=="PASSED_MICROTEST","ambiguity abstains to planner",tests);
   // Warmup JIT without training holdouts. Interleaved timing, no artificial delay.
   var coldRows=new List<Report>();var exactRows=new List<Report>();var similarRows=new List<Report>();
   for(int i=0;i<80;i++){var f=families[i%4];Run("warmup",Make(f),loaded,i%2==0,false);Run("warmup",Make(f,1),loaded,false,false);}
   for(int i=0;i<1200;i++){var f=families[i%4];if(i%2==0){coldRows.Add(Run("bench",Make(f),loaded,true,false));exactRows.Add(Run("bench",Make(f),loaded,false,false));}else{exactRows.Add(Run("bench",Make(f),loaded,false,false));coldRows.Add(Run("bench",Make(f),loaded,true,false));}similarRows.Add(Run("bench",Make(f,1),loaded,false,false));}
   Check(coldRows.All(x=>x.Route=="cold"&&x.Outcome=="PASSED_MICROTEST")&&exactRows.All(x=>x.Route=="exact"&&x.Outcome=="PASSED_MICROTEST")&&similarRows.All(x=>x.Route=="similar"&&x.Outcome=="PASSED_MICROTEST"),"benchmark route/holdout integrity",tests);
   Check(loaded.Count==4,"benchmark no hidden learning",tests);
   var summary=new{schema="player.recipe.graph.benchmark/1",scope=Context,nativeValidated=false,sourceDigest=SourceDigest,tests_passed=tests.Count,tests,cache_count=loaded.Count,persistence_ms=new{save=diskSave,load=diskLoad},cold=Bench(coldRows),exact=Bench(exactRows),similar=Bench(similarRows),comparison="Only microtest routing/setup/execution; real native Unity game speed not measured. Fresh verification every run.",receipts};
   WriteAtomic(Path.Combine(runDir,"benchmark-receipt.json"),summary);
   var nodes=new List<object>();var edges=new List<object>();
   nodes.Add(new{id="project",type="project",label="PLAYER Recipe Graph Microtest",detail="Pure-rule microtests; no native approval",status="partial"});
   foreach(var ent in loaded.Entries){string q="case_"+ent.ContractHash[..12],p="recipe_"+ent.RecipeHash[..12];nodes.Add(new{id=q,type="verified_microtest_case",label=ent.Family+" exact contract",detail=ent.Provenance+"; microtest receipt "+ent.FirstReceiptHash,status="active"});nodes.Add(new{id=p,type="recipe",label=ent.Family+" typed verifier recipe",detail=string.Join(" -> ",ent.Steps)+"; execution required each time",status="active"});edges.Add(new{source="project",target=q,relation="has_verified_microtest"});edges.Add(new{source=q,target=p,relation="verified_recipe"});}
   foreach(var h in receipts.Where(x=>x.Route=="similar")){var id="query_"+h.ReceiptHash[..12];nodes.Add(new{id,type="holdout",label=h.Label,detail=h.Outcome+"; no result reused",status=h.Outcome=="PASSED_MICROTEST"?"active":"rejected"});var target="recipe_"+h.RecipeHash[..12];if(loaded.Entries.Any(x=>"recipe_"+x.RecipeHash[..12]==target))edges.Add(new{source=id,target,relation="instance_of_verified_recipe",weight=1.0});}
   WriteAtomic(Path.Combine(runDir,"development-graph.json"),new{schema="development.learning.graph/1",id="player-recipe-graph-microtest-r1",owner="PLAYER",scope=Context,neural_weights_updated=false,focus=new[]{"project"},nodes,edges});
   Console.WriteLine(JsonSerializer.Serialize(new{runDir,tests=tests.Count,sourceDigest=SourceDigest,cold=Bench(coldRows),exact=Bench(exactRows),similar=Bench(similarRows),nativeValidated=false},JS));return 0;
  }catch(Exception ex){Console.Error.WriteLine(ex);return 1;}
 }
}
