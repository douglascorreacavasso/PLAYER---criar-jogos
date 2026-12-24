using System;
using System.Linq;
using System.Security.Cryptography;
using Newtonsoft.Json.Linq;
namespace RipMod {
 // Review-only parser, deliberately not wired into RModelo.Ler, Q21Kitchen or any Unity hook.
 public static class QA23KitchenProposal {
  public static bool Validate(byte[] raw,string pin,double width,double height,double depth,out int triangles){
   triangles=0;
   if(raw==null||raw.Length<1||raw.Length>1024*1024||pin==null||pin.Length!=64||
    !FinitePositive(width)||!FinitePositive(height)||!FinitePositive(depth))return false;
   using(var h=SHA256.Create()){if(string.Concat(h.ComputeHash(raw).Select(b=>b.ToString("x2")))!=pin)return false;}
   try{
    var o=JObject.Parse(System.Text.Encoding.UTF8.GetString(raw));
    if((string)o["formato"]!="rip-modelo/1"||(string)o["nome"]!="player-qa23-estacao-fogao-proposta"||(bool?)o["pixel"]!=true)return false;
    var ns=(JArray)o["nos"];var ms=(JArray)o["malhas"];var mats=(JArray)o["mats"];var roots=(JArray)o["raizes"];
    if(ns.Count!=12||ms.Count!=11||mats.Count!=11||roots.Count!=1||(int)roots[0]!=0||(int)ns[0]["pai"]!=-1||(int)ns[0]["malha"]!=-1||((JArray)o["anims"]).Count!=0)return false;
    for(int k=0;k<ns.Count;k++){
     var n=ns[k];if(k>0&&((int)n["pai"]!=0||(int)n["malha"]!=k-1))return false;
     if(!EqualVector(n["t"],new[]{0d,0d,0d})||!EqualVector(n["s"],new[]{1d,1d,1d})||!EqualVector(n["r"],new[]{0d,0d,0d,1d}))return false;
    }
    for(int k=0;k<mats.Count;k++){var mat=mats[k];if(mat["tex"]==null||mat["tex"].Type!=JTokenType.Null)return false;var color=(JArray)mat["cor"];if(color.Count!=4||color.Any(t=>!Numeric(t,0,1)))return false;}
    int count=0;
    for(int k=0;k<ms.Count;k++){
     var arr=(JArray)ms[k];if(arr.Count!=1)return false;var m=arr[0];if((int)m["mat"]!=k)return false;var v=(JArray)m["v"];var indices=(JArray)m["i"];
     if(v.Count<12||v.Count%3!=0||indices.Count<12||indices.Count%3!=0)return false;
     for(int j=0;j<v.Count;j+=3)if(!Numeric(v[j],-width/2-1e-7,width/2+1e-7)||!Numeric(v[j+1],-1e-7,height+1e-7)||!Numeric(v[j+2],-depth/2-1e-7,depth/2+1e-7))return false;
     for(int j=0;j<indices.Count;j+=3){var a=indices[j];var b=indices[j+1];var c=indices[j+2];if(a.Type!=JTokenType.Integer||b.Type!=JTokenType.Integer||c.Type!=JTokenType.Integer)return false;int x=(int)a,y=(int)b,z=(int)c;if(x==y||y==z||z==x||x<0||y<0||z<0||x>=v.Count/3||y>=v.Count/3||z>=v.Count/3)return false;}
     count+=indices.Count/3;
    }
    if(count<200||count>400)return false;triangles=count;return true;
   }catch{return false;}
  }
  static bool FinitePositive(double x)=>!double.IsNaN(x)&&!double.IsInfinity(x)&&x>0;
  static bool Numeric(JToken t,double lo,double hi){if(t==null||(t.Type!=JTokenType.Float&&t.Type!=JTokenType.Integer))return false;double v=(double)t;return !double.IsNaN(v)&&!double.IsInfinity(v)&&v>=lo&&v<=hi;}
  static bool EqualVector(JToken t,double[] expected)=>t is JArray a&&a.Count==expected.Length&&a.Select((x,i)=>Numeric(x,expected[i],expected[i])).All(x=>x);
 }
}

