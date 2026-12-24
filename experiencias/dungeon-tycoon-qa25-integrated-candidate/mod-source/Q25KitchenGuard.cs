using System;
using System.Linq;
using System.Collections.Generic;
using System.Security.Cryptography;
using Newtonsoft.Json;
using Newtonsoft.Json.Linq;
namespace RipMod {
 public static class Q25KitchenGuard {
  public const string Pin="5809928792a86b4078e789257fa3b76f355d530a6e7c4a0ac9596da2c5fc9263";
  public const string Name="player-autoral-qa25-kitchen";
  public const string Resource="RipMod.QA25.Kitchen";
  public static string Hash(byte[] b){using(var h=SHA256.Create())return string.Concat(h.ComputeHash(b).Select(x=>x.ToString("x2")));}
  public static bool AnatomyAllowed(int id,JObject a){
   if(a==null)return false;
   string expected=id==910005||id==910105?"724d3f1c644577a3cda5e21e5fa8e8909b1288c871828df33d2bf1278201289b":id==910006||id==910106?"168bcd32683698a73a553f09a1472d3fe1a8b7cba4aee2d9c605121c5b7e7086":null;
   return expected!=null&&Hash(System.Text.Encoding.UTF8.GetBytes(a.ToString(Formatting.None)))==expected;
  }
  static bool N(JToken t,double lo,double hi){if(t==null||(t.Type!=JTokenType.Integer&&t.Type!=JTokenType.Float))return false;double x=(double)t;return !double.IsNaN(x)&&!double.IsInfinity(x)&&x>=lo&&x<=hi;}
  static bool V(JToken t,params double[] a)=>t is JArray j&&j.Count==a.Length&&j.Select((x,i)=>N(x,a[i],a[i])).All(x=>x);
  public static bool Validate(byte[] raw,string pin,double width,double height,double depth,out JObject model) {
   model=null;
   if(raw==null||raw.Length<1||raw.Length>1024*1024||pin==null||pin.Length!=64||!Finite(width)||!Finite(height)||!Finite(depth)||width<=0||height<=0||depth<=0||Hash(raw)!=pin)return false;
   try{
    var o=JObject.Parse(System.Text.Encoding.UTF8.GetString(raw));
    if((string)o["formato"]!="rip-modelo/1"||(string)o["nome"]!=Name||(bool?)o["pixel"]!=true||!V(o["raizes"],0)||((JArray)o["anims"]).Count!=0)return false;
    var ns=(JArray)o["nos"];if(ns.Count!=1||(int)ns[0]["pai"]!=-1||(int)ns[0]["malha"]!=0||!V(ns[0]["t"],0,0,0)||!V(ns[0]["s"],1,1,1)||!V(ns[0]["r"],0,0,0,1))return false;
    var ms=(JArray)o["malhas"];var mats=(JArray)o["mats"];if(ms.Count!=1||mats.Count!=89||((JArray)ms[0]).Count!=89)return false;
    foreach(var mat in mats){if(mat["tex"]==null||mat["tex"].Type!=JTokenType.Null||!(mat["cor"] is JArray c)||c.Count!=4||c.Any(t=>!N(t,0,1)))return false;}
    int count=0;var used=new HashSet<int>();
    foreach(var p in (JArray)ms[0]){
     int k=(int)p["mat"];if(k<0||k>=89||!used.Add(k))return false;
     var v=(JArray)p["v"];var f=(JArray)p["i"];if(v.Count<12||v.Count%3!=0||v.Count>6000||f.Count<12||f.Count%3!=0||f.Count>1200||((JArray)p["n"]).Count!=0||((JArray)p["uv"]).Count!=0)return false;
     for(int j=0;j<v.Count;j+=3)if(!N(v[j],-1e-6,width+1e-6)||!N(v[j+1],-1e-6,height+1e-6)||!N(v[j+2],-1e-6,depth+1e-6))return false;
     for(int j=0;j<f.Count;j+=3){if(f[j].Type!=JTokenType.Integer||f[j+1].Type!=JTokenType.Integer||f[j+2].Type!=JTokenType.Integer)return false;int a=(int)f[j],b=(int)f[j+1],c=(int)f[j+2];if(a==b||a==c||b==c||a<0||b<0||c<0||a>=v.Count/3||b>=v.Count/3||c>=v.Count/3)return false;}
     count+=f.Count/3;
    }
    if(count!=1616||used.Count!=89)return false;model=o;return true;
   }catch{return false;}
  }
  static bool Finite(double a)=>!double.IsNaN(a)&&!double.IsInfinity(a);
  // Only verifies sampled monotonic, finite native warp over every mesh coordinate plus
  // anatomy endpoints. Does not establish native Unity collision/placement certification.
  public static bool WarpValid(JObject model,float width,float depth,int w,int d,Func<float,float> x,Func<float,float> y,Func<float,float> z){
   if(model==null||x==null||y==null||z==null||w<3||d<3||w>64||d>64||width<=0||depth<=0)return false;
   try{
    var xs=new SortedSet<float>{0,width};var ys=new SortedSet<float>{0};var zs=new SortedSet<float>{0,depth};
    foreach(var p in (JArray)model["malhas"][0]){var v=(JArray)p["v"];for(int j=0;j<v.Count;j+=3){xs.Add((float)v[j]);ys.Add((float)v[j+1]);zs.Add((float)v[j+2]);}}
    return Axis(xs,x,1f,w+1f)&&Axis(zs,z,1f,d+1f)&&Axis(ys,y,0f,100f);
   }catch{return false;}
  }
  static bool Axis(SortedSet<float> a,Func<float,float> map,float low,float high){float prev=float.NegativeInfinity;foreach(float k in a){float val=map(k);if(!Finite(val)||val<low-1e-5f||val>high+1e-5f||val<prev-1e-5f)return false;prev=val;}return true;}
 }
}
