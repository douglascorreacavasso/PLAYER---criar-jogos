using System;using System.Collections.Generic;
namespace RipMod {
public static class Q17Rules {
 public const int Hay=920005,Mutant=920006,Dragon=920007,Scrap=920008,Titan=920009,Train=920010,Cat=920011,MaxHayStages=4,MaxCargo=4;
 public static bool IsId(int id)=>id>=Hay&&id<=Cat;
 public static int HP(int id,int hp)=>checked(hp*(id==Mutant?2:id==Dragon?10:1));
 public static int XP(int id)=>id==Hay?3:id==Dragon?10:id==Titan?5:id==Cat?2:1;
 public static int Gold(int id)=>id==Hay?3:id==Dragon?10:id==Titan?5:1;
 public static bool InCone(double dot,double distance,double range,double minDot)=>distance>0&&distance<=range&&dot>=minDot;
 public static bool NextHay(int stage)=>stage>=0&&stage<MaxHayStages-1;
 public static bool CanClaim(int claimed,int stage)=>stage>=0&&stage<MaxHayStages&&claimed==stage;
 public static bool TryClaim(string key,int stage,Dictionary<string,int> current,out Dictionary<string,int> next){
  next=current;if(key==null||current==null)return false;int old=current.TryGetValue(key,out var n)?n:0;if(!CanClaim(old,stage))return false;
  next=new Dictionary<string,int>(current);next[key]=stage+1;return true;
 }
 public static bool AbortTransport(bool alive,bool validRoom,bool cargoAlive,float now,float deadline)=>!alive||!validRoom||!cargoAlive||now>deadline;
 public static bool CanAttackTrain(bool delivered,bool transporting)=>delivered&&!transporting;
 public static int Reward(int baseValue,int multiplier)=>checked(Math.Max(0,baseValue)*multiplier);
 public static double DragonFactor(double width,double height,double depth,double left,double right,double near,double far,double up){
  double[] v={width,height,depth,left,right,near,far,up};foreach(double x in v)if(double.IsNaN(x)||double.IsInfinity(x)||x<=0)return 0;
  double r=Math.Min(1,Math.Min(Math.Min(left,right)/(width*.5),Math.Min(Math.Min(near,far)/(depth*.5),up/height)));
  return r<1?r*.95:1;
 }
 public static double AbsoluteScale(double original,double factor)=>original*factor;
 public static bool DragonFits(double minX,double minY,double minZ,double maxX,double maxY,double maxZ,double rx0,double ry0,double rz0,double rx1,double ry1,double rz1,double tolerance=.025){
  var v=new[]{minX,minY,minZ,maxX,maxY,maxZ,rx0,ry0,rz0,rx1,ry1,rz1,tolerance};foreach(double x in v)if(double.IsNaN(x)||double.IsInfinity(x))return false;
  return minX<=maxX&&minY<=maxY&&minZ<=maxZ&&rx0<rx1&&ry0<ry1&&rz0<rz1&&tolerance>=0&&minX>=rx0-tolerance&&minY>=ry0-tolerance&&minZ>=rz0-tolerance&&maxX<=rx1+tolerance&&maxY<=ry1+tolerance&&maxZ<=rz1+tolerance;
 }
 public static bool PatrolCandidate(double distance,bool walkable,bool reachable)=>distance>=1.25&&!double.IsNaN(distance)&&!double.IsInfinity(distance)&&walkable&&reachable;

}
}
