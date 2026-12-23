// Candidate isolated from native QA17. C# 7 / .NET compatible; no Unity reflection, no file writes.
// Host supplies exact approved bytes and a strict JSON decoder (duplicate keys MUST reject).
using System;
using System.Collections.Generic;
using System.Security.Cryptography;
using System.Text;
using System.Text.RegularExpressions;
namespace RipPlayerBridge {
 public sealed class Approved {
  public int Id, NodeCount, OriginalClipCount;
  public string Slug, SourceSha, ModelSha, HierarchySha, PatchSha, RelativeModelPath;
  public string[] OriginalClipNames;
 }
 public sealed class Channel {
  public int Node; public string Kind; public bool Step;
  public double[] Times, Values;
 }
 public sealed class VisualClip {
  public string Name; public double Duration;
  public Channel[] Channels;
 }
 public sealed class Binding {
  public int Id; public string Slug; public VisualClip Clip;
  private readonly HashSet<string> states;
  internal Binding(int id,string slug,VisualClip clip,IEnumerable<string> allowed) {
   Id=id; Slug=slug; Clip=clip; states=new HashSet<string>(allowed,StringComparer.Ordinal);
  }
  // Native host must call AFTER native event/state and supply VISUAL callback only.
  // Does not teleport, damage, roam, move, override physics or dispatch arbitrary input events.
  public bool OnNativeState(int id,string state,Action<VisualClip> visualOnly) {
   if (id!=Id || state==null || !states.Contains(state) || Clip==null || visualOnly==null) return false;
   visualOnly(Clip);return true;
  }
 }
 public static class Guard {
  static readonly Dictionary<int,string> Slugs=new Dictionary<int,string>{
   {920004,"ender-girl"},{920005,"hay-golem"},{920006,"mutant-iron-golem"},{920007,"dragon"},
   {920008,"scrap-robot"},{920009,"titan"},{920010,"train"},{920011,"robot-cat"}};
  // These states select the one demonstration clip only, never authorize a gameplay event.
  static readonly Dictionary<int,string[]> VisualStates=new Dictionary<int,string[]>{
   {920004,new[]{"idle","happy"}},{920005,new[]{"idle","push"}},
   {920006,new[]{"patrol","roam"}},{920007,new[]{"headAim"}},
   {920010,new[]{"patrol"}},{920011,new[]{"idle"}}};
  static void Need(bool pass,string msg) { if(!pass)throw new FormatException(msg); }
  static string Sha(byte[] data) {
   using(var h=SHA256.Create()){var b=h.ComputeHash(data);var s=new StringBuilder(64);
    foreach(var x in b)s.Append(x.ToString("x2"));return s.ToString();}
  }
  static bool Digest(string s){return s!=null&&Regex.IsMatch(s,"^[a-f0-9]{64}$");}
  static IDictionary<string,object> Obj(object o){
   var d=o as IDictionary<string,object>;Need(d!=null,"expected object");return d;}
  static object Get(IDictionary<string,object>d,string key){object v;Need(d.TryGetValue(key,out v),"missing "+key);return v;}
  static void Fields(IDictionary<string,object>d,params string[] keys){
   Need(d.Count==keys.Length,"unknown/missing field");foreach(var k in keys)Get(d,k);}
  static string Str(object o){var s=o as string;Need(s!=null,"expected string");return s;}
  static double Number(object o,double max=100000){
   Need(o is double||o is float||o is int||o is long||o is decimal,"expected numeric");
   double v=Convert.ToDouble(o,System.Globalization.CultureInfo.InvariantCulture);
   Need(!Double.IsNaN(v)&&!Double.IsInfinity(v)&&Math.Abs(v)<=max,"number bound");return v;}
  static int Int(object o){double v=Number(o,Int32.MaxValue);Need(Math.Floor(v)==v,"integer required");return (int)v;}
  static bool Bool(object o){Need(o is bool,"expected bool");return (bool)o;}
  static IList<object> Arr(object o){var a=o as IList<object>;Need(a!=null,"expected array");return a;}
  static double[] Numbers(object o,int max){var a=Arr(o);Need(a.Count>0&&a.Count<=max,"array bound");
   double[] n=new double[a.Count];for(int i=0;i<n.Length;i++)n[i]=Number(a[i]);return n;}
  public static Binding Validate(Approved a,int nativeId,string nativeRelativePath,byte[] model,byte[] patch,
      Func<byte[],IDictionary<string,object>> strictDecode) {
   string slug;Need(a!=null&&Slugs.TryGetValue(nativeId,out slug),"native id");
   slug=Slugs[nativeId];Need(a.Id==nativeId&&a.Slug==slug&&VisualStates.ContainsKey(nativeId),"not a reviewed visual profile");
   // Native path binding is NOT selected from package. Require an exact whitelisted relative path.
   Need(a.RelativeModelPath!=null&&a.RelativeModelPath.Length<240&&Regex.IsMatch(a.RelativeModelPath,@"^[a-zA-Z0-9_/-]+\.rmodelo\.json$")&&!a.RelativeModelPath.StartsWith("/")&&!a.RelativeModelPath.Contains("..")&&nativeRelativePath==a.RelativeModelPath,"path not whitelisted");
   Need(a.NodeCount>0&&a.NodeCount<=6000&&a.OriginalClipCount>=0&&a.OriginalClipCount<=128&&a.OriginalClipNames!=null&&a.OriginalClipNames.Length==a.OriginalClipCount,"approved model metadata");
   Need(Digest(a.ModelSha)&&Digest(a.SourceSha)&&Digest(a.HierarchySha)&&Digest(a.PatchSha),"approved digests");
   Need(model!=null&&model.Length<=64*1024*1024&&patch!=null&&patch.Length<=8*1024*1024&&strictDecode!=null,"byte budget");
   Need(Sha(model)==a.ModelSha&&Sha(patch)==a.PatchSha,"unapproved/stale bytes");
   var root=strictDecode(patch);
   Fields(root,"schema","version","target","edit","rule","compatibility");
   Need(Str(Get(root,"schema"))=="player-rip-animacao/1"&&Int(Get(root,"version"))==1,"schema");
   var t=Obj(Get(root,"target"));Fields(t,"id","slug","sourceSha256","rmodeloSha256","hierarchySha256");
   Need(Int(Get(t,"id"))==nativeId&&Str(Get(t,"slug"))==slug&&Str(Get(t,"sourceSha256"))==a.SourceSha&&Str(Get(t,"rmodeloSha256"))==a.ModelSha&&Str(Get(t,"hierarchySha256"))==a.HierarchySha,"target mismatch");
   var comp=Obj(Get(root,"compatibility"));Fields(comp,"visual","runtime","meshUnchanged","noSkinIK");
   Need(Str(Get(comp,"runtime"))=="pending-native-integration"&&Str(Get(comp,"visual"))=="RIP transform nodal t/r/s only"&&Bool(Get(comp,"meshUnchanged"))&&Bool(Get(comp,"noSkinIK")),"incompatible runtime claims");
   // The exact approved patch SHA covers every rule field/value. Rules are NEVER dispatched.
   var rule=Obj(Get(root,"rule"));Fields(rule,"type","states","events","speed","radius","cooldown","start","goal","fixture","nativeSpec","previewParametersOnly","nativeAuthority","noDirectHPModification");
   Need(Bool(Get(rule,"previewParametersOnly"))&&Bool(Get(rule,"noDirectHPModification"))&&Str(Get(rule,"nativeAuthority"))=="pending-rip-native-review","rule authority forbidden");
   var edit=Obj(Get(root,"edit"));Fields(edit,"mode","kind","sourceIndex","clip");
   Need(Str(Get(edit,"mode"))=="append-only","only append");
   string kind=Str(Get(edit,"kind"));int source=Int(Get(edit,"sourceIndex"));
   Need((kind=="procedural-transform"&&source==-1)||(kind=="original-transform-variant"&&source>=0&&source<a.OriginalClipCount),"source clip invalid");
   var c=Obj(Get(edit,"clip"));Fields(c,"nome","dur","canais");string name=Str(Get(c,"nome"));
   Need(Regex.IsMatch(name,"^player_dungeon_[a-z_]{1,80}$")&&Array.IndexOf(a.OriginalClipNames,name)<0,"clip name collision");
   double dur=Number(Get(c,"dur"));Need(dur>0&&dur<=120,"duration");
   var channels=Arr(Get(c,"canais"));Need(channels.Count>0&&channels.Count<=20000,"channels");
   var seen=new HashSet<string>();var clip=new VisualClip{Name=name,Duration=dur,Channels=new Channel[channels.Count]};
   int valueBudget=0;
   for(int i=0;i<channels.Count;i++){
    var v=Obj(channels[i]);Fields(v,"no","tipo","tempos","valores","passo");
    int node=Int(Get(v,"no"));string type=Str(Get(v,"tipo"));
    Need(node>=0&&node<a.NodeCount&&(type=="r"||type=="s"||type=="t")&&seen.Add(node+":"+type),"invalid/duplicate channel");
    double[] tm=Numbers(Get(v,"tempos"),20000),vs=Numbers(Get(v,"valores"),80000);
    int n=type=="r"?4:3;Need(vs.Length==tm.Length*n,"value count");
    valueBudget+=vs.Length;Need(valueBudget<=1000000,"total value budget");
    for(int j=0;j<tm.Length;j++){
     Need(tm[j]>=0&&tm[j]<=dur+.00002&&(j==0||tm[j]>tm[j-1]),"time order/bounds");
     if(type=="r"){double norm=0;for(int k=0;k<4;k++) norm+=vs[j*4+k]*vs[j*4+k];Need(Math.Abs(Math.Sqrt(norm)-1)<.014,"nonunit quaternion");}
    }
    clip.Channels[i]=new Channel{Node=node,Kind=type,Times=tm,Values=vs,Step=Bool(Get(v,"passo"))};
   }
   return new Binding(nativeId,slug,clip,VisualStates[nativeId]);
  }
 }
}
