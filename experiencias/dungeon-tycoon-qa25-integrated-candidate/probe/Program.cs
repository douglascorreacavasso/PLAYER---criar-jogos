using System;using System.IO;using System.Linq;using System.Text;using System.Collections.Generic;using System.Reflection.Metadata;using System.Reflection.PortableExecutable;using Newtonsoft.Json;using Newtonsoft.Json.Linq;using RipMod;
class Program {
 static byte[] Bytes(JObject j)=>Encoding.UTF8.GetBytes(j.ToString(Formatting.None));
 static void Main(string[] a){
  var checks=new Dictionary<string,bool>();void Check(string n,bool v){checks.Add(n,v);if(!v)throw new Exception(n);}
  var raw=File.ReadAllBytes(a[0]);var rooms=JArray.Parse(File.ReadAllText(a[1]));JObject an=(JObject)rooms.Single(q=>(int)q["id"]==910005)["anatomia"];JObject an2=(JObject)rooms.Single(q=>(int)q["id"]==910006)["anatomia"];
  Check("exact_anatomia_910005",Q25KitchenGuard.AnatomyAllowed(910005,an));Check("exact_anatomia_910006",Q25KitchenGuard.AnatomyAllowed(910006,an2));Check("clone_910105",Q25KitchenGuard.AnatomyAllowed(910105,an));Check("clone_910106",Q25KitchenGuard.AnatomyAllowed(910106,an2));Check("wrong_id_rejected",!Q25KitchenGuard.AnatomyAllowed(42,an));Check("cross_anatomia_rejected",!Q25KitchenGuard.AnatomyAllowed(910005,an2));var changed=(JObject)an.DeepClone();changed["tam"][0]=3.5;Check("anatomia_changed_rejected",!Q25KitchenGuard.AnatomyAllowed(910005,changed));
  double w=(double)an["tam"][0],d=(double)an["tam"][1],h=(double)an["altura"];
  bool Valid(byte[] b,string pin)=>Q25KitchenGuard.Validate(b,pin,w,h,d,out _);
  Check("valid_composed_model",Q25KitchenGuard.Validate(raw,Q25KitchenGuard.Pin,w,h,d,out JObject model));Check("wrong_hash_rejected",!Valid(raw,new string('0',64)));Check("malformed_rejected",!Valid(Encoding.UTF8.GetBytes("{}"),Q25KitchenGuard.Hash(Encoding.UTF8.GetBytes("{}"))));
  foreach(var n in new[]{"texture","bounds","index","root","budget","duplicate_material","wrong_name","normal_array"}){
   var j=JObject.Parse(Encoding.UTF8.GetString(raw));switch(n){
   case "texture":j["mats"][0]["tex"]="unknown.png";break;
   case "bounds":j["malhas"][0][0]["v"][0]=w+1;break;
   case "index":j["malhas"][0][0]["i"][0]=99999;break;
   case "root":j["nos"][0]["t"][0]=1;break;
   case "budget":var f=(JArray)j["malhas"][0][0]["i"];f.Add(0);f.Add(1);f.Add(2);break;
   case "duplicate_material":j["malhas"][0][1]["mat"]=j["malhas"][0][0]["mat"];break;
   case "wrong_name":j["nome"]="unknown";break;
   case "normal_array":((JArray)j["malhas"][0][0]["n"]).Add(1);break;
   }
   var b=Bytes(j);Check(n+"_rejected",!Valid(b,Q25KitchenGuard.Hash(b)));
  }
  Func<float,float> goodx=x=>1.05f+x*6.9f/(float)w,goody=y=>.02f+y,goodz=z=>1.05f+z*4.9f/(float)d;
  Check("monotone_sampled_warp",Q25KitchenGuard.WarpValid(model,(float)w,(float)d,7,5,goodx,goody,goodz));
  Check("reversed_warp_rejected",!Q25KitchenGuard.WarpValid(model,(float)w,(float)d,7,5,x=>7.95f-x*6.9f/(float)w,goody,goodz));
  Check("nan_warp_rejected",!Q25KitchenGuard.WarpValid(model,(float)w,(float)d,7,5,x=>float.NaN,goody,goodz));
  Check("off_grid_rejected",!Q25KitchenGuard.WarpValid(model,(float)w,(float)d,7,5,x=>100,goody,goodz));
  using(var fs=File.OpenRead(a[2]))using(var pe=new PEReader(fs)){
   var md=pe.GetMetadataReader();var resource=md.ManifestResources.Select(x=>md.GetManifestResource(x)).Single(x=>md.GetString(x.Name)==Q25KitchenGuard.Resource);
   var rva=pe.PEHeaders.CorHeader.ResourcesDirectory.RelativeVirtualAddress;var rd=pe.GetSectionData(rva).GetReader((int)resource.Offset,pe.PEHeaders.CorHeader.ResourcesDirectory.Size-(int)resource.Offset);int size=rd.ReadInt32();var bytes=rd.ReadBytes(size);
   Check("embedded_resource_exact",bytes.SequenceEqual(raw)&&Q25KitchenGuard.Hash(bytes)==Q25KitchenGuard.Pin);
  }
  Console.WriteLine(JsonConvert.SerializeObject(new{schema="player.qa25.native-guard-proof/1",checks,passed=checks.Count,scope="actual guard and embedded PE resource; synthetic monotonic delegates, no Unity runtime",runtime=false},Formatting.Indented));
 }
}
