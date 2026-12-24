using System;
using System.IO;
using System.Reflection;
using Newtonsoft.Json.Linq;
using UnityEngine;
namespace RipMod {
 public static class Q25Kitchen {
  public static RModelo TryChoose(SalaDados d) {
   if(d==null||!Q25KitchenGuard.AnatomyAllowed(d.Id,d.J))return null;
   try {
    using(var s=typeof(Q25Kitchen).Assembly.GetManifestResourceStream(Q25KitchenGuard.Resource)){
     if(s==null||s.Length<1||s.Length>1024*1024)return null;
     var raw=new byte[(int)s.Length];int offset=0;
     while(offset<raw.Length){int n=s.Read(raw,offset,raw.Length-offset);if(n<=0)return null;offset+=n;}
     if(!Q25KitchenGuard.Validate(raw,Q25KitchenGuard.Pin,d.Tam.x,d.Altura,d.Tam.y,out JObject model))return null;
     if(!Q25KitchenGuard.WarpValid(model,d.Tam.x,d.Tam.y,d.W,d.D,d.X,d.Y,d.Z))return null;
     Plugin.Log.LogInfo("PLAYER QA25: candidate embedded authorial cabinet/stove model, ID "+d.Id+"; native validation pending");
     return new RModelo{Nome=Q25KitchenGuard.Name,J=model,Tex=new Texture2D[((JArray)model["mats"]).Count]};
    }
   }catch(Exception e){Plugin.Log.LogWarning("PLAYER QA25 fallback: "+e.GetType().Name);return null;}
  }
 }
}
