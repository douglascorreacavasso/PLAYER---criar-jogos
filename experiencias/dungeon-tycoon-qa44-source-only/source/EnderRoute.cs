using System;
using System.Collections.Generic;
using System.Linq;

// Shortest native-route cost to each connected node, then argmax over valid destinations.
// Deterministic tie: lower stable graph node ID. Directed edges are preserved.
public static class EnderRoute {
 public static Dictionary<T,double> Costs<T>(T origin,Func<T,IEnumerable<(T node,double cost)>> edges,Func<T,int> id) {
  var found=new Dictionary<T,double>{{origin,0}};
  var q=new SortedSet<(double distance,int tie,T node)>(Comparer<(double distance,int tie,T node)>.Create((a,b)=>{int c=a.distance.CompareTo(b.distance);return c==0?a.tie.CompareTo(b.tie):c;}));
  q.Add((0,id(origin),origin));
  while(q.Count>0) {
   var cur=q.Min;q.Remove(cur);
   if(found[cur.node]!=cur.distance)continue;
   foreach(var e in edges(cur.node)) {
    if(double.IsNaN(e.cost)||double.IsInfinity(e.cost)||e.cost<0)continue;
    double n=cur.distance+e.cost;if(double.IsInfinity(n))continue;
    if(found.TryGetValue(e.node,out double old)&&old<=n)continue;
    if(found.ContainsKey(e.node))q.Remove((old,id(e.node),e.node));
    found[e.node]=n;q.Add((n,id(e.node),e.node));
   }
  }
  return found;
 }
 public static IEnumerable<T> Ranked<T>(Dictionary<T,double> costs,Func<T,int> id) =>
  costs.OrderByDescending(x=>x.Value).ThenBy(x=>id(x.Key)).Select(x=>x.Key);
 public static bool Choose<T>(Dictionary<T,double> costs,Func<T,int> id,Predicate<T> valid,out T choice) {
  foreach(var n in Ranked(costs,id))if(valid(n)){choice=n;return true;}
  choice=default(T);return false;
 }
}
