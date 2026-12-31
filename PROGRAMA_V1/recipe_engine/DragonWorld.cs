using RipMod;
record DragonTarget(int Id,int X,int Y,int HP,bool Alive,bool Carried,bool ClearRay,bool ExpectedHit);
record DragonWorldSlots(int Side,int BaseHP,int ResolvedAttack,int RewardBase,int HeadX,int HeadY,bool HeadPresent,bool Fit,int TriggerMs,DragonTarget[] Targets,int ExpectedHP,int ExpectedXP,int ExpectedGold);
sealed class DragonWorld {
 readonly DragonWorldSlots S;readonly GridWorld Grid;readonly List<string> Trace=new();
 readonly Dictionary<int,int> Hp=new();readonly HashSet<int> Hits=new();
 bool aimed,fired,rewardClaimed;int cooldown=0,duplicates=0;
 double dx,dy;
 public DragonWorld(DragonWorldSlots s){S=s;Grid=new GridWorld(s.Side,false,false);foreach(var t in s.Targets)Hp.Add(t.Id,t.HP);}
 bool Eligible(DragonTarget t)=>t.Alive&&!t.Carried&&Hp[t.Id]>0&&Grid.Inside(new Cell(t.X,t.Y))&&Grid.Room(new Cell(t.X,t.Y))==Grid.Room(new Cell(S.HeadX,S.HeadY));
 double Distance(DragonTarget t)=>Math.Sqrt(Math.Pow(t.X-S.HeadX,2)+Math.Pow(t.Y-S.HeadY,2));
 bool Aim(int now){
  if(now<cooldown||aimed||!S.HeadPresent||!S.Fit)return false;
  var nearest=S.Targets.Where(Eligible).OrderBy(Distance).ThenBy(t=>t.Id).FirstOrDefault();if(nearest==null||Distance(nearest)<=0)return false;
  dx=(nearest.X-S.HeadX)/Distance(nearest);dy=(nearest.Y-S.HeadY)/Distance(nearest);aimed=true;Trace.Add($"aim from head {S.HeadX},{S.HeadY}; abstract target={nearest.Id}; telegraph until {now+650}");return true;
 }
 bool Fire(int now){
  if(!aimed||fired||now<650)return false;
  foreach(var t in S.Targets){
   double d=Distance(t);double dot=d==0?0:((t.X-S.HeadX)*dx+(t.Y-S.HeadY)*dy)/d;
   if(Eligible(t)&&t.ClearRay&&Q17Rules.InCone(dot,d,6,.85)){Hp[t.Id]=Math.Max(0,Hp[t.Id]-S.ResolvedAttack);Hits.Add(t.Id);}
   Trace.Add(FormattableString.Invariant($"target={t.Id} d={d:F3} dot={dot:F3}; eligible={Eligible(t)}; ray={t.ClearRay}; hit={Hits.Contains(t.Id)}; HP={t.HP}->{Hp[t.Id]}"));
  }
  aimed=false;fired=true;cooldown=now+2600;return true;
 }
 (int xp,int gold) RewardAfterDeath(bool dead){
  if(!dead||rewardClaimed){if(rewardClaimed)duplicates++;return(0,0);}
  rewardClaimed=true;return(Q17Rules.Reward(S.RewardBase,Q17Rules.XP(Q17Rules.Dragon)),Q17Rules.Reward(S.RewardBase,Q17Rules.Gold(Q17Rules.Dragon)));
 }
 public (bool ok,string detail) Run(){
  bool aim=Aim(0);bool early=Fire(649);bool fire=Fire(S.TriggerMs);bool second=Fire(S.TriggerMs);bool earlyAim=Aim(cooldown-1);
  int hp=Q17Rules.HP(Q17Rules.Dragon,S.BaseHP);var before=RewardAfterDeath(false);var reward=RewardAfterDeath(true);var duplicate=RewardAfterDeath(true);
  bool expect=S.Targets.All(t=>Hits.Contains(t.Id)==t.ExpectedHit&&Hp[t.Id]==(t.ExpectedHit?Math.Max(0,t.HP-S.ResolvedAttack):t.HP));
  bool ok=aim&&!early&&fire&&!second&&!earlyAim&&expect&&hp==S.ExpectedHP&&reward.xp==S.ExpectedXP&&reward.gold==S.ExpectedGold&&before==(0,0)&&duplicate==(0,0)&&duplicates==1;
  return(ok,$"3 equal {S.Side}x{S.Side} squares; stationary head={S.HeadX},{S.HeadY}; aim={aim}; early={early}; fire={fire}; duplicateFire={second}; cooldownBlocked={!earlyAim}; targetOracle={expect}; actualHits={Hits.Count}; HP={hp}; XP={reward.xp}; gold={reward.gold}; duplicateReward={duplicates}; ray obstacle is explicit abstract fixture, no physics; {string.Join(" | ",Trace)}");
 }
}
