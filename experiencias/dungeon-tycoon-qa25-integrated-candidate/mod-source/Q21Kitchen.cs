using System;using System.IO;using System.Security.Cryptography;using System.Linq;
namespace RipMod {
public static class Q21Kitchen {
 public const string Pin="39b4087ae04428c101da9d25bb7b4c3346d943acc96f99fb9de8d7be63d5a68a";
 public static RModelo Choose(SalaDados d){
  if(d==null)return null;
  var qa25=Q25Kitchen.TryChoose(d);if(qa25!=null)return qa25;
  if(d.Id==910005||d.Id==910006||d.Id==910105||d.Id==910106){
   var p=Path.Combine(RModelo.Pasta,"player-qa21-kitchen.rmodelo.json");
   if(File.Exists(p)){
    using(var sha=SHA256.Create()){
     string actual=string.Concat(sha.ComputeHash(File.ReadAllBytes(p)).Select(b=>b.ToString("x2")));
     if(actual==Pin){var m=RModelo.Ler("player-qa21-kitchen");if(m!=null){Plugin.Log.LogInfo("PLAYER QA21: interior estilizado, preservado ID "+d.Id);return m;}}
    }
   }
   Plugin.Log.LogWarning("PLAYER QA21: interior indisponivel; preservado original.");
  }
  return RModelo.Ler(d.Modelo);
 }
}}
