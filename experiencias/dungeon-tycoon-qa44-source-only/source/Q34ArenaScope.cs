// QA34 checks the isolated QA31 diagnostic only. Does not write or traverse user saves.
using System;using System.IO;using System.Linq;using System.Text;
namespace RipMod {
 internal static class Q34ArenaScope {
  static bool Safe(string p)=>(File.GetAttributes(p)&FileAttributes.ReparsePoint)==0;
  public static bool Fresh(string root){try{return Directory.Exists(root)&&Safe(root)&&!Directory.EnumerateFileSystemEntries(root).Any();}catch{return false;}}
  static bool IsHex(string key)=>key.Length==64&&key.All(c=>(c>='0'&&c<='9')||(c>='a'&&c<='f'));
  public static bool OnlyExpectedLedger(string root){
   try{
    if(!Directory.Exists(root)||!Safe(root))return false;
    foreach(var item in Directory.EnumerateFileSystemEntries(root)){
     if(Path.GetFileName(item)!="RIP_ledger"||!Directory.Exists(item)||!Safe(item))return false;
     foreach(var f in Directory.EnumerateFileSystemEntries(item)){
      if(!File.Exists(f)||!Safe(f))return false;
      var n=Path.GetFileName(f);const string pre="qa26-doors-";
      if(!n.StartsWith(pre,StringComparison.Ordinal))return false;
      bool isLock=n.EndsWith(".txt.lock",StringComparison.Ordinal);
      var suffix=isLock?".txt.lock":".txt";
      if(!n.EndsWith(suffix,StringComparison.Ordinal)||n.Length!=pre.Length+64+suffix.Length)return false;
      var key=n.Substring(pre.Length,64);if(!IsHex(key))return false;
      var length=new FileInfo(f).Length;
      if(isLock){if(length!=0)return false;continue;}
      if(length<=0||length>512*1024)return false;
      using(var sr=new StreamReader(f,new UTF8Encoding(false,true)))if(sr.ReadLine()!="PLAYER-QA26-1|"+key)return false;
     }
    }
    return true;
   }catch{return false;}
  }
 }
}
