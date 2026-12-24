using System;
using System.IO;
using System.Linq;
using System.Text;
using System.Collections.Generic;
using System.Security.Cryptography;
using System.Globalization;
namespace RipMod {
 public static class Q26DoorLedger {
  const int MaxRecords=4096, MaxBytes=512*1024;
  public sealed class Entry {
   public Guid Door,Owner;public int Helper,X,Z;
   public Entry(Guid door,Guid owner,int helper,int x,int z){Door=door;Owner=owner;Helper=helper;X=x;Z=z;}
   internal bool Valid=>Door!=Guid.Empty&&Owner!=Guid.Empty&&Door!=Owner&&Helper>0&&X>=-10000&&X<=10000&&Z>=-10000&&Z<=10000;
   internal string Line=>string.Join("|",Door.ToString("N"),Owner.ToString("N"),Helper.ToString(CultureInfo.InvariantCulture),X.ToString(CultureInfo.InvariantCulture),Z.ToString(CultureInfo.InvariantCulture));
   internal bool SameSlot(Entry b)=>Owner==b.Owner&&Helper==b.Helper&&X==b.X&&Z==b.Z;
   internal static Entry Parse(string s){var p=s.Split('|');if(p.Length!=5||!Guid.TryParseExact(p[0],"N",out var d)||!Guid.TryParseExact(p[1],"N",out var o)||!int.TryParse(p[2],NumberStyles.Integer,CultureInfo.InvariantCulture,out int h)||!int.TryParse(p[3],NumberStyles.Integer,CultureInfo.InvariantCulture,out int x)||!int.TryParse(p[4],NumberStyles.Integer,CultureInfo.InvariantCulture,out int z))throw new IOException("bad record");var e=new Entry(d,o,h,x,z);if(!e.Valid||e.Line!=s)throw new IOException("noncanonical record");return e;}
  }
  static string Key(string game){if(string.IsNullOrWhiteSpace(game)||game.Length>128)throw new IOException("invalid game scope");using(var h=SHA256.Create())return string.Concat(h.ComputeHash(Encoding.UTF8.GetBytes(game)).Select(b=>b.ToString("x2")));}
  static void SafeExisting(string p){if((File.Exists(p)||Directory.Exists(p))&&(File.GetAttributes(p)&FileAttributes.ReparsePoint)!=0)throw new IOException("link refused");}
  static string PathOf(string root,string game,bool create){
   if(string.IsNullOrWhiteSpace(root)||!Directory.Exists(root))throw new IOException("missing save root");
   root=Path.GetFullPath(root);SafeExisting(root);var dir=Path.Combine(root,"RIP_ledger");
   if(create)Directory.CreateDirectory(dir);if(!Directory.Exists(dir))throw new IOException("missing ledger");SafeExisting(dir);
   var file=Path.Combine(dir,"qa26-doors-"+Key(game)+".txt");SafeExisting(file);SafeExisting(file+".lock");return file;
  }
  static List<Entry> Read(string file,string key){
   if(!File.Exists(file))return new List<Entry>();SafeExisting(file);if(new FileInfo(file).Length>MaxBytes)throw new IOException("oversized ledger");
   var lines=File.ReadAllLines(file,new UTF8Encoding(false,true));if(lines.Length<1||lines[0]!="PLAYER-QA26-1|"+key||lines.Length>MaxRecords+1)throw new IOException("invalid ledger");
   var rows=new List<Entry>();var ids=new HashSet<Guid>();var slots=new HashSet<string>();
   foreach(var l in lines.Skip(1)){var e=Entry.Parse(l);if(!ids.Add(e.Door)||!slots.Add(e.Owner.ToString("N")+"|"+e.Helper+"|"+e.X+"|"+e.Z))throw new IOException("ambiguous ledger");rows.Add(e);}
   return rows;
  }
  static void Write(string file,string key,List<Entry> rows){
   var tmp=file+"."+Guid.NewGuid().ToString("N")+".tmp";
   try{var b=Encoding.UTF8.GetBytes("PLAYER-QA26-1|"+key+"\n"+string.Join("\n",rows.Select(e=>e.Line))+"\n");if(b.Length>MaxBytes)throw new IOException("oversized record");using(var f=new FileStream(tmp,FileMode.CreateNew,FileAccess.Write,FileShare.None)){f.Write(b,0,b.Length);f.Flush(true);}SafeExisting(file);if(File.Exists(file))File.Replace(tmp,file,null);else File.Move(tmp,file);}finally{if(File.Exists(tmp))File.Delete(tmp);}
  }
  public static bool Record(string root,string game,Entry e){
   if(e==null||!e.Valid)return false;
   try{var file=PathOf(root,game,true);using(var l=new FileStream(file+".lock",FileMode.OpenOrCreate,FileAccess.ReadWrite,FileShare.None)){var key=Key(game);var rows=Read(file,key);var existing=rows.FirstOrDefault(x=>x.Door==e.Door);if(existing!=null)return existing.Line==e.Line;if(rows.Count>=MaxRecords||rows.Any(x=>x.SameSlot(e)))return false;rows.Add(e);Write(file,key,rows);return true;}}catch{return false;}
  }
  public static bool Owns(string root,string game,Entry e){
   if(e==null||!e.Valid)return false;
   try{var file=PathOf(root,game,false);if(!File.Exists(file))return false;using(var l=new FileStream(file+".lock",FileMode.OpenOrCreate,FileAccess.ReadWrite,FileShare.None))return Read(file,Key(game)).Any(x=>x.Line==e.Line);}catch{return false;}
  }
  public static bool Protect(bool builtExternalFixed,bool exactWallRef,bool exactSlot,bool helperMatch,bool uniqueGuids,int movedTimes,bool provenOwnership)=>builtExternalFixed&&exactWallRef&&exactSlot&&helperMatch&&uniqueGuids&&movedTimes==0&&provenOwnership;
 }
}
