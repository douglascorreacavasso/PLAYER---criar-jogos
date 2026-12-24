using System;using System.IO;using System.Linq;using System.Security.Cryptography;using System.Text;using Newtonsoft.Json;
namespace RipMod {public static class Q19Ledger {
 static readonly object Sync=new object();
 static string Key(string gameGuid){using(var sha=SHA256.Create())return string.Concat(sha.ComputeHash(Encoding.UTF8.GetBytes(gameGuid)).Select(x=>x.ToString("x2")));}
 public static bool ReserveAt(string saveRoot,string gameGuid,int day,string session,string hero,int id,string eventKey,int charge){lock(Sync){string temp=null;FileStream mutex=null;try{
  if(string.IsNullOrWhiteSpace(gameGuid)||string.IsNullOrEmpty(saveRoot)||!Directory.Exists(saveRoot)||day<0)return false;
  string root=Path.GetFullPath(saveRoot),dir=Path.Combine(root,"RIP_Q19_ledger");if((File.GetAttributes(root)&FileAttributes.ReparsePoint)!=0)return false;
  Directory.CreateDirectory(dir);if((File.GetAttributes(dir)&FileAttributes.ReparsePoint)!=0)return false;
  string file=Path.Combine(dir,Key(gameGuid)+"-"+day+".json");string lockFile=file+".lock";if(File.Exists(lockFile)&&(File.GetAttributes(lockFile)&FileAttributes.ReparsePoint)!=0)return false;mutex=new FileStream(lockFile,FileMode.OpenOrCreate,FileAccess.ReadWrite,FileShare.None);Q19Rules.DayLedger current;
  if(File.Exists(file)){var fi=new FileInfo(file);if(fi.Length>256*1024||(fi.Attributes&FileAttributes.ReparsePoint)!=0)return false;current=JsonConvert.DeserializeObject<Q19Rules.DayLedger>(File.ReadAllText(file));}else current=new Q19Rules.DayLedger{Session=session};
  if(!Q19Rules.Claim(current,session,hero,id,eventKey,charge,out var next))return false;
  // Claim BEFORE effect. An interruption after durable reserve may lose a reward, never duplicate it.
  temp=file+"."+Guid.NewGuid().ToString("N")+".tmp";var bytes=Encoding.UTF8.GetBytes(JsonConvert.SerializeObject(next));using(var fs=new FileStream(temp,FileMode.CreateNew,FileAccess.Write,FileShare.None)){fs.Write(bytes,0,bytes.Length);fs.Flush(true);}if(File.Exists(file))File.Replace(temp,file,null);else File.Move(temp,file);return true;
 }catch(Exception){return false;}finally{if(temp!=null&&File.Exists(temp))try{File.Delete(temp);}catch{}mutex?.Dispose();}}}
}
}