using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Text;
using System.Security.Cryptography;
using static RipMod.Q20Rules;
namespace RipMod {
/// <summary>Isolated-host journal. One write-ahead reservation per committed day use.
/// An interrupted reservation disables future attempts: never guess whether the game applied it.
/// This class is tested in a temporary fixture only; it must not target a personal save directory.</summary>
public sealed class Q20Journal {
 readonly string file;
 public Q20Journal(string isolatedRoot,string gameKey){
  if(string.IsNullOrWhiteSpace(isolatedRoot)||string.IsNullOrWhiteSpace(gameKey)||gameKey.Length>256)throw new ArgumentException("invalid scope");
  string root=Path.GetFullPath(isolatedRoot);
  if(!Directory.Exists(root)||(File.GetAttributes(root)&FileAttributes.ReparsePoint)!=0)throw new ArgumentException("invalid root");
  using(var h=SHA256.Create())file=Path.Combine(root,"player-qa20-"+string.Concat(h.ComputeHash(Encoding.UTF8.GetBytes(gameKey)).Select(x=>x.ToString("x2")))+".journal");
 }
 static bool Hex(string x)=>x!=null&&x.Length==64&&x.All(c=>c>='0'&&c<='9'||c>='a'&&c<='f');
 static void SafePath(string p){if(File.Exists(p)&&(File.GetAttributes(p)&FileAttributes.ReparsePoint)!=0)throw new IOException("link refused");}
 FileStream Lock(){SafePath(file+".lock");return new FileStream(file+".lock",FileMode.OpenOrCreate,FileAccess.ReadWrite,FileShare.None);}
 sealed class Record{public DayState State=new DayState();public string Pending="-",Before="-";}
 Record Read(){
  SafePath(file);if(!File.Exists(file))return new Record();if(new FileInfo(file).Length>4096)throw new IOException("journal large");
  string[] a=File.ReadAllLines(file);if(a.Length!=6||a[0]!="PLAYER-QA20-1"||!int.TryParse(a[1],out int day)||day< -1||!int.TryParse(a[2],out int used)||used<0||used>3||(a[3]!="0"&&a[3]!="1"))throw new IOException("invalid journal");
  string[] pending=a[4].Split('|');if(pending.Length!=2||!(pending[0]=="-"&&pending[1]=="-"||Hex(pending[0])&&Hex(pending[1])))throw new IOException("invalid pending");
  var seen=a[5].Length==0?Array.Empty<string>():a[5].Split(';');if(seen.Length>6||seen.Any(x=>!Hex(x))||seen.Distinct().Count()!=seen.Length)throw new IOException("invalid history");
  return new Record{State=new DayState{Day=day,Used=used,Disabled=a[3]=="1",Seen=new HashSet<string>(seen)},Pending=pending[0],Before=pending[1]};
 }
 void Write(Record r){
  string temp=file+"."+Guid.NewGuid().ToString("N")+".tmp";
  string[] lines={"PLAYER-QA20-1",r.State.Day.ToString(),r.State.Used.ToString(),r.State.Disabled?"1":"0",r.Pending+"|"+r.Before,string.Join(";",r.State.Seen.OrderBy(x=>x,StringComparer.Ordinal))};
  try{byte[] bytes=Encoding.UTF8.GetBytes(string.Join("\n",lines)+"\n");using(var f=new FileStream(temp,FileMode.CreateNew,FileAccess.Write,FileShare.None)){f.Write(bytes,0,bytes.Length);f.Flush(true);}SafePath(file);if(File.Exists(file))File.Replace(temp,file,null);else File.Move(temp,file);}finally{if(File.Exists(temp))File.Delete(temp);}
 }
 public DayState Status(int day){
  try{using(var l=Lock()){var r=Read();if(day<r.State.Day||r.Pending!="-")return new DayState{Day=r.State.Day,Used=r.State.Used,Disabled=true,Seen=new HashSet<string>(r.State.Seen)};return r.State.At(day);}}
  catch{return new DayState{Day=day,Disabled=true};}
 }
 public bool Apply(Q20Rules.IHost host,Q20Rules.Plan p,int day,out string reason){
  reason="guard";if(host==null||p==null||!p.Applies||!Hex(p.Before)||!Hex(p.After))return false;
  try{using(var mutex=Lock()){
   var r=Read();if(r.Pending!="-"||r.State.Disabled||day<0||day<r.State.Day){reason="disabled-or-recovery-required";return false;}
   r.State=r.State.At(day);if(r.State.Used>=3||r.State.Seen.Contains(p.After)){reason="limit-or-repeat";return false;}
   // Reserve durably BEFORE touching the host. Crash after reserve = pending and fail closed.
   r.Pending=p.After;r.Before=p.Before;Write(r);
   bool ok=Q20Rules.TryCommit(host,p,r.State,day,out var next,out reason);r.State=next;
   // On verified rollback or stale snapshot there was no committed effect. A failed rollback disables the journal.
   r.Pending=r.Before="-";Write(r);return ok;
  }}catch{reason="io-or-recovery-required";return false;}
 }
}
}

