using RipMod;
record TrainWorldSlots(int Side,int Candidates,int Capacity,int MaxTicks,bool BlockAB,bool BlockBC,bool CallbackOK,bool RestoreFault,bool CargoAlive,bool HomeBuilt,int ExpectedCargo);
sealed class TrainWorld {
 record Cargo(int Id,bool CanMove,bool CantAttack,bool Collider,bool Carried,int Room);
 readonly TrainWorldSlots S;readonly GridWorld Grid;readonly List<Cargo> CargoState=new(),Original=new();
 readonly List<string> Trace=new();bool Carrying,Delivered;int ticks,moves,releases,duplicates;Cell Pos;string reason="none";
 public TrainWorld(TrainWorldSlots s){S=s;Grid=new GridWorld(s.Side,s.BlockAB,s.BlockBC);Pos=Grid.Center(0);}
 public bool Capture(){
  if(Carrying||Delivered)return false;
  int n=Math.Min(S.Candidates,Q17Rules.MaxCargo);if(n>S.Capacity||!S.HomeBuilt){reason="capacity or room";return false;}
  for(int i=0;i<n;i++){var c=new Cargo(i,i%2==0,i%2!=0,i%2==0,false,0);Original.Add(c);CargoState.Add(c with{CanMove=false,CantAttack=true,Collider=false,Carried=true});}
  Carrying=true;Trace.Add($"capture {n}; disabled movement/attack/collider; proxy state only");return true;
 }
 public bool Release(bool arrived){
  if(!Carrying){duplicates++;return false;}
  bool success=arrived&&Grid.Room(Pos)==2&&S.HomeBuilt&&S.CargoAlive&&S.Capacity>=CargoState.Count;
  for(int i=0;i<Original.Count;i++){var n=Original[i] with{Room=success?2:0};CargoState[i]=S.RestoreFault&&i==0?n with{CanMove=!n.CanMove}:n;}
  Carrying=false;Delivered=success;releases++;Trace.Add($"release {(success?"destination":"abort")}; restored={CargoState.SequenceEqual(Original.Select(c=>c with{Room=success?2:0}))}");return success;
 }
 public (bool ok,string detail) Run(){
  bool captured=Capture();bool noEarlyAttack=!Q17Rules.CanAttackTrain(false,Carrying);
  var actual=new List<Cell>{Pos};bool arrived=false;
  if(captured){
   var route=Grid.Plan(Pos,Grid.Center(2));
   if(route==null){reason="door blocked";}
   else foreach(var next in route.Skip(1)){
    ticks++;
    if(Q17Rules.AbortTransport(true,S.HomeBuilt,S.CargoAlive,ticks,S.MaxTicks)){reason="abort predicate";break;}
    if(!GridWorld.CanStep(false,false,true,Carrying,true)||!Grid.Neighbors(Pos).Contains(next)){reason="invalid step";break;}
    Pos=next;actual.Add(next);moves++;
    if(!CargoState.All(x=>x.Carried&&!x.CanMove&&x.CantAttack&&!x.Collider))throw new InvalidOperationException("cargo state lost during journey");
    Trace.Add($"tick {ticks}: train+{CargoState.Count} proxy cargo -> {Pos.X},{Pos.Y}");
    if(Pos==Grid.Center(2)){arrived=GridWorld.CanArrive(S.CallbackOK,true,Grid.Room(Pos)==2,true);if(!arrived)reason="callback rejected";break;}
   }
   if(arrived)Grid.ObserveArrival(actual);
   Release(arrived);
   Release(arrived); // duplicate release must not modify state
  }
  bool restored=CargoState.SequenceEqual(Original.Select(c=>c with{Room=Delivered?2:0}));
  bool ok=captured&&CargoState.Count==S.ExpectedCargo&&moves==2*S.Side&&arrived&&Delivered&&restored&&releases==1&&duplicates==1&&noEarlyAttack&&Q17Rules.CanAttackTrain(Delivered,Carrying);
  return(ok,$"3 equal {S.Side}x{S.Side} rooms; cargo={CargoState.Count}; moves={moves}; ticks={ticks}; delivered={Delivered}; restored={restored}; releases={releases}; duplicateRejected={duplicates}; noEarlyAttack={noEarlyAttack}; afterAttack={Q17Rules.CanAttackTrain(Delivered,Carrying)}; stop={reason}; {GridMemory.Metrics}; events={string.Join(" | ",Trace)}");
 }
}
