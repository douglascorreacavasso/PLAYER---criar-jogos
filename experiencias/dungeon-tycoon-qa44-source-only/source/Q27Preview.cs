// QA27 focused preview diagnostics. No Harmony/gameplay changes and no save/build.
using System; using System.Collections; using System.Collections.Generic; using System.IO; using System.Linq;
using UnityEngine; using Newtonsoft.Json.Linq;
namespace RipMod {
using GridObjects=Pooling.GridObjects;
internal static class Q27Preview {
 sealed class Pose {public Vector2Int P; public int A; public string Case; public bool? Expected;}
 static readonly int[] Angles={0,90,180,270};
 static bool InBounds(SalaDados s,Vector2Int p,int a){
  var cells=Preview.Position.GetOccupiedCells(p,s.Tamanho,Quaternion.Euler(0,a,0)).Item1;
  return cells.Count>0&&cells.All(c=>Salas.Chao.IsInGrid(c)&&Salas.Chao.GetCellFromGridPosition(c)!=null);
 }
 static bool Overlap(SalaDados s,Vector2Int p,int a){
  var oc=Preview.Position.GetOccupiedCells(p,s.Tamanho,Quaternion.Euler(0,a,0));
  return InBounds(s,p,a)&&oc.Item1.Any(c=>c.x!=oc.Item2.x&&c.x!=oc.Item3.x&&c.y!=oc.Item2.y&&c.y!=oc.Item3.y&&Salas.Chao.GetCellFromGridPosition(c).GetRoomsCellIsIn().Count>0);
 }
 static Pose Find(SalaDados s,string label,bool? expected,Func<Vector2Int,int,bool> test){
  var g=Salas.Chao;
  foreach(int a in Angles)for(int x=0;x<g.gridWidth;x++)for(int y=0;y<g.gridHeight;y++){
   var p=new Vector2Int(x,y);if(test(p,a))return new Pose{P=p,A=a,Case=label,Expected=expected};
  }
  return null;
 }
 static Pose Outside(SalaDados s){
  var g=Salas.Chao;
  foreach(int a in Angles)foreach(var p in new[]{Vector2Int.zero,new Vector2Int(g.gridWidth-1,g.gridHeight-1),new Vector2Int(-1,0)}){
   if(!InBounds(s,p,a))return new Pose{P=p,A=a,Case="out-of-grid",Expected=false};
  }
  return null;
 }
 static JArray V(Vector3 p){return new JArray(p.x,p.y,p.z);}
 static JArray C(Vector2Int p){return new JArray(p.x,p.y);}
 static JObject Sample(SalaDados s,PreviewObject o,Pose want,string stage){
  var p=o.position;int a=Salas.Ang(o.rotation);var h=o.highlightPlane;
  bool inside=InBounds(s,p,a),free=inside&&Salas.SemContato(s,p,a);
  bool overlap=inside&&Overlap(s,p,a);
  bool share=inside&&Salas.CabeSala(s,p,a,false);
  bool match=inside&&Salas.PortaEncaixa(s,p,a);
  int renderCount=0;float? aligned=null;var c=o.GetComponentInChildren<SalaRip>(true);
  if(c!=null&&c.decor!=null&&h!=null){var b=new Bounds();foreach(var r in c.decor.GetComponentsInChildren<MeshRenderer>()){if(!r.enabled)continue;if(renderCount++==0)b=r.bounds;else b.Encapsulate(r.bounds);}if(renderCount>0)aligned=new Vector2(b.center.x-h.position.x,b.center.z-h.position.z).magnitude;}
  return new JObject{["stage"]=stage,["frame"]=Time.frameCount,["requestedCell"]=C(want.P),["requestedAngle"]=want.A,["actualCell"]=C(p),["actualAngle"]=a,
   ["poseExact"]=p==want.P&&a==want.A&&Quaternion.Angle(o.rotation,Quaternion.Euler(0,want.A,0))<0.1f,
   ["previewRotation"]=V(o.rotation.eulerAngles),["objectPosition"]=V(o.transform.position),["objectRotation"]=V(o.transform.rotation.eulerAngles),
   ["highlightPosition"]=h!=null?(JToken)V(h.position):JValue.CreateNull(),["highlightRotation"]=h!=null?(JToken)V(h.rotation.eulerAngles):JValue.CreateNull(),
   ["inBounds"]=inside,["free"]=free,["sharedEligible"]=share,["doorMatches"]=match,["overlap"]=overlap,["valid"]=o.isValid,["tooltip"]=o.tooltipText??"",
   ["enabledRenderers"]=renderCount,["alignment"]=aligned.HasValue?(JToken)new JValue(aligned.Value):JValue.CreateNull()};
 }
 static bool? Expectation(SalaDados s,string name){
  // Contract discrepancy is deliberately unresolved for free terrain on Encaixe=true.
  if(name=="shared-match")return true;
  if(name=="isolated-free")return s.Encaixe?(bool?)null:true;
  if(name=="shared-wrong-door")return s.Encaixe?(bool?)false:null;
  return false;
 }
 static IEnumerator Probe(Arena a,SalaDados s,GridObject prefab,Pose pose,string label){
  string key="QA27 "+s.Id+" "+label;
  if(pose==null){a.Prova(false,key+" candidate","No geometric fixture found; no inference.");yield break;}
  pose.Expected=Expectation(s,label);a.Prova(true,key+" candidate","cell="+pose.P+" angle="+pose.A+" expected="+(pose.Expected.HasValue?pose.Expected.Value.ToString():"unresolved/observational"));
  var pv=Dungeon.Instance.objects.preview;JObject[] samples=new JObject[3];
  try{
   pv.SetPreview(prefab,false);var o=pv.previewObject;
   if(o==null||o.objectPrefab!=prefab){a.Prova(false,key+" native-preview","Missing/mismatched prefab");yield break;}
   // Set both inputs before the sole real UpdatePosition call.
   o.position=pose.P;o.rotation=Quaternion.Euler(0,pose.A,0);o.UpdatePosition(Salas.Chao);
   samples[0]=Sample(s,o,pose,"instant");
   a.Nota(key+" "+samples[0].ToString(Newtonsoft.Json.Formatting.None));
   yield return null;
   if(o==null||pv.previewObject!=o){a.Prova(false,key+" frame1 identity","Preview changed");yield break;}
   samples[1]=Sample(s,o,pose,"frame1");a.Nota(key+" "+samples[1].ToString(Newtonsoft.Json.Formatting.None));
   yield return null;
   if(o==null||pv.previewObject!=o){a.Prova(false,key+" frame2 identity","Preview changed");yield break;}
   samples[2]=Sample(s,o,pose,"frame2");a.Nota(key+" "+samples[2].ToString(Newtonsoft.Json.Formatting.None));
   foreach(var r in samples){
    string phase=(string)r["stage"];bool exact=(bool)r["poseExact"],valid=(bool)r["valid"];
    a.Prova(exact,key+" "+phase+" pose",exact?"Exact requested cell/angle":"Pose drift; native validity may concern another position.");
    if(pose.Expected.HasValue)a.Prova(exact&&valid==pose.Expected.Value,key+" "+phase+" native outcome","valid="+valid+" expected="+pose.Expected+" exactPose="+exact);
    else a.Nota(key+" "+phase+" no contractual verdict; observed valid="+valid);
    if(valid&&exact){float? d=(float?)r["alignment"];a.Prova(d.HasValue&&d.Value<1.1f,key+" "+phase+" alignment",d.HasValue?d.Value.ToString("0.000"):"No rendered bounds");}
   }
  }finally{pv.ClearPreview(false);}
 }
 public static IEnumerator Run(Arena a){
  if(!Arena.Ativa||!Arena.SomenteConstrucao||SavesIsolados.Pasta==null||!string.Equals(Path.GetFullPath(SavesIsolados.Pasta),Path.GetFullPath(Path.Combine(Arena.Pasta,"saves")),StringComparison.OrdinalIgnoreCase)||Directory.GetFiles(SavesIsolados.Pasta).Length!=0){
   a.Prova(false,"QA27 isolated fresh arena","guard");yield break;
  }
  if(!a.Quiescencia(Game.Instance.heroes.Count(h=>h!=null),0,"QA27 preview only"))yield break;
  Game.Instance.gameMode=Game.GameMode.BUILD;yield return Arena.Pausa(.4f);
  int objectCount=Dungeon.Instance.objects.all.Count;
  int roomCount=Dungeon.Instance.objects.rooms.Count;
  foreach(int id in new[]{910005,910013}){
   if(!Salas.PorId.TryGetValue(id,out var s)||!GridObjects.byID.TryGetValue(id,out var m)||!(m is Room)||s.Composto||s.Encaixe!=(id==910005)){
    a.Prova(false,"QA27 fixture "+id,"Exact original config missing/mismatch");continue;
   }
   a.Nota("QA27 config "+id+" Encaixe="+s.Encaixe+" fixed="+s.Fixas+" size="+s.Tamanho);
   yield return Probe(a,s,m,Find(s,"shared-match",true,(p,x)=>InBounds(s,p,x)&&Salas.CabeSala(s,p,x,false)),"shared-match");
   yield return Probe(a,s,m,Find(s,"isolated-free",null,(p,x)=>InBounds(s,p,x)&&Salas.SemContato(s,p,x)),"isolated-free");
   yield return Probe(a,s,m,Find(s,"overlap",false,(p,x)=>Overlap(s,p,x)),"overlap");
   yield return Probe(a,s,m,Outside(s),"out-of-grid");
   yield return Probe(a,s,m,Find(s,"shared-wrong-door",null,(p,x)=>InBounds(s,p,x)&&!Salas.SemContato(s,p,x)&&Salas.CabeSala(s,p,x,true)&&!Salas.PortaEncaixa(s,p,x)),"shared-wrong-door");
  }
  a.Prova(Dungeon.Instance.objects.all.Count==objectCount&&Dungeon.Instance.objects.rooms.Count==roomCount,"QA27 no build/delete","original counts preserved");
  a.Prova(Directory.GetFiles(SavesIsolados.Pasta).Length==0,"QA27 no save","fresh arena remains empty");
 }
}
}
