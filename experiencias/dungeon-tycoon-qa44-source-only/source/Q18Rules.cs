using System;
using System.Linq;
using System.Collections.Generic;
namespace RipMod {
// Pure queue planner: never mutate original arrays on rejection.
public static class Q18Rules {
 public static bool CustomId(int id){switch(id){case 920001:case 920002:case 920003:case 920004:case 920005:case 920006:case 920007:case 920008:case 920009:case 920010:case 920011:case 920103:return true;default:return false;}}
 public static float SharkScale(float current){return 1f;} // native giant multiplier is already 2x; no other actor affected.
 public static int[] Merge(int[] native,int total,int amount,int[] levels){
  if(native==null||native.Length!=3||native.Any(x=>x<0)||native.Sum(x=>(long)x)!=total||total<0||total>100000||!(amount==200||amount==500)||levels==null||levels.Length==0||levels.Any(x=>x<1||x>native.Length))throw new ArgumentException("fila nativa inconsistente");
  var result=(int[])native.Clone();for(int i=0;i<amount;i++)checked{result[levels[i%levels.Length]-1]++;}return result;
 }
 public static float[] Waits(IList<float> existing,int oldTotal,int newTotal){
  if(existing==null||oldTotal<0||newTotal<oldTotal||existing.Count<oldTotal||existing.Any(x=>float.IsNaN(x)||float.IsInfinity(x)||x<0))throw new ArgumentException("tempos nativos invalidos");
  var r=new float[newTotal];for(int i=0;i<oldTotal;i++)r[i]=existing[i];for(int i=oldTotal;i<newTotal;i++)r[i]=.25f;return r;
 }
 public static int RemainingExtra(int current,int ordinary){return Math.Max(0,current-ordinary);}
 public static int CleanRegistry<T>(List<T> entries,Func<T,bool> missing){var seen=new HashSet<T>();entries.RemoveAll(x=>missing(x)||!seen.Add(x));return entries.Count;}
 public static int CountRegular<T>(IEnumerable<T> all,Func<T,bool> isVerifiedCustom){return all.Count(x=>!isVerifiedCustom(x));}
}
}
