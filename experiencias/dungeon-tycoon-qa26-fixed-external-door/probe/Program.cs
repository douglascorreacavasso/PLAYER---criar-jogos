using System;using System.IO;using System.Linq;using System.Text;using System.Diagnostics;using System.Collections.Generic;using System.Text.Json;using RipMod;
class Program {
 static Q26DoorLedger.Entry E(Guid d,Guid r,int x=7,int z=8,int helper=9100051)=>new Q26DoorLedger.Entry(d,r,helper,x,z);
 static void Main(string[] a){
  if(a[0]=="--read"){var readEntry=E(Guid.Parse(a[3]),Guid.Parse(a[4]));Environment.Exit(Q26DoorLedger.Owns(a[1],a[2],readEntry)?0:2);}
  if(a[0]=="--count"){
   string rt=a[1],gm="synthetic-bound-only";Directory.CreateDirectory(rt);var owner=Guid.NewGuid();var first=E(Guid.NewGuid(),owner);
   if(!Q26DoorLedger.Record(rt,gm,first))throw new Exception("first");
   var f=Directory.GetFiles(Path.Combine(rt,"RIP_ledger"),"*.txt").Single();
   var rows=File.ReadAllLines(f).ToList();for(int j=1;j<4096;j++)rows.Add(Guid.NewGuid().ToString("N")+"|"+Guid.NewGuid().ToString("N")+"|9100051|7|8");File.WriteAllLines(f,rows);
   var bytes=File.ReadAllBytes(f);bool atLimit=Q26DoorLedger.Owns(rt,gm,first)&&!Q26DoorLedger.Record(rt,gm,E(Guid.NewGuid(),Guid.NewGuid()))&&File.ReadAllBytes(f).SequenceEqual(bytes);
   rows.Add(Guid.NewGuid().ToString("N")+"|"+Guid.NewGuid().ToString("N")+"|9100051|7|8");File.WriteAllLines(f,rows);bool over=!Q26DoorLedger.Owns(rt,gm,first)&&!Q26DoorLedger.Record(rt,gm,E(Guid.NewGuid(),Guid.NewGuid()));
   Console.WriteLine(JsonSerializer.Serialize(new{schema="player.qa26.ledger-bound/1",at4096_refuses_append=atLimit,above4096_fail_open=over,bytesAtLimit=bytes.Length}));Environment.Exit(atLimit&&over?0:1);
  }
  string root=a[0],game="synthetic-qa26-session";Directory.CreateDirectory(root);var d=Guid.NewGuid();var r=Guid.NewGuid();var e=E(d,r);var checks=new Dictionary<string,bool>();void C(string n,bool ok){checks.Add(n,ok);if(!ok)throw new Exception(n);}
  C("missing_no_ownership",!Q26DoorLedger.Owns(root,game,e));C("missing_no_side_effect",!Directory.Exists(Path.Combine(root,"RIP_ledger")));
  C("genuine_new_record",Q26DoorLedger.Record(root,game,e));C("exact_match",Q26DoorLedger.Owns(root,game,e));var dir=Path.Combine(root,"RIP_ledger");var file=Directory.GetFiles(dir,"*.txt").Single();var intact=File.ReadAllBytes(file);
  C("idempotent_same",Q26DoorLedger.Record(root,game,e)&&File.ReadAllBytes(file).SequenceEqual(intact));
  C("door_conflict_refused",!Q26DoorLedger.Record(root,game,E(d,Guid.NewGuid()))&&File.ReadAllBytes(file).SequenceEqual(intact));
  C("slot_conflict_refused",!Q26DoorLedger.Record(root,game,E(Guid.NewGuid(),r))&&File.ReadAllBytes(file).SequenceEqual(intact));
  C("unknown_door_not_protected",!Q26DoorLedger.Owns(root,game,E(Guid.NewGuid(),r)));C("wrong_owner",!Q26DoorLedger.Owns(root,game,E(d,Guid.NewGuid())));
  C("wrong_cell",!Q26DoorLedger.Owns(root,game,E(d,r,9)));C("wrong_helper",!Q26DoorLedger.Owns(root,game,E(d,r,7,8,123)));C("other_game",!Q26DoorLedger.Owns(root,game+"-other",e));
  C("empty_guid_refused",!Q26DoorLedger.Record(root,game,E(Guid.Empty,r)));
  C("same_owner_door_refused",!Q26DoorLedger.Record(root,game,E(r,r)));
  using(var locked=new FileStream(file+".lock",FileMode.Open,FileAccess.ReadWrite,FileShare.None)){C("concurrent_lock_fail_open",!Q26DoorLedger.Owns(root,game,e)&&!Q26DoorLedger.Record(root,game,e));}
  C("lock_no_mutation",File.ReadAllBytes(file).SequenceEqual(intact));
  File.WriteAllText(file,"corrupt");C("corrupt_fail_open",!Q26DoorLedger.Owns(root,game,e)&&!Q26DoorLedger.Record(root,game,e)&&File.ReadAllText(file)=="corrupt");File.WriteAllBytes(file,intact);
  var original=File.ReadAllLines(file);File.WriteAllLines(file,original.Concat(new[]{original[1]}));C("duplicate_corrupt_fail_open",!Q26DoorLedger.Owns(root,game,e)&&!Q26DoorLedger.Record(root,game,e));File.WriteAllBytes(file,intact);
  File.WriteAllText(file,new string('x',512*1024+1));C("size_bound_fail_open",!Q26DoorLedger.Owns(root,game,e)&&!Q26DoorLedger.Record(root,game,e));File.WriteAllBytes(file,intact);
  int policyCases=0;for(int mask=0;mask<64;mask++)foreach(int moves in new[]{-1,0,1}){bool bit(int n)=>(mask&(1<<n))!=0;bool expected=mask==63&&moves==0;bool actual=Q26DoorLedger.Protect(bit(0),bit(1),bit(2),bit(3),bit(4),moves,bit(5));if(actual!=expected)throw new Exception("policy");policyCases++;}
  C("all_policy_combinations_fail_open",policyCases==192);
  var p=new ProcessStartInfo("dotnet"){UseShellExecute=false,CreateNoWindow=true};p.ArgumentList.Add(typeof(Program).Assembly.Location);p.ArgumentList.Add("--read");p.ArgumentList.Add(root);p.ArgumentList.Add(game);p.ArgumentList.Add(d.ToString("N"));p.ArgumentList.Add(r.ToString("N"));using(var child=Process.Start(p)){child.WaitForExit();C("fresh_process_readback",child.ExitCode==0);}
  C("original_record_final_exact",File.ReadAllBytes(file).SequenceEqual(intact));
  Console.WriteLine(JsonSerializer.Serialize(new{schema="player.qa26.ledger-pure/1",checks,passed=checks.Count,policyCases,scope="synthetic GUIDs and isolated scratch only; no real save or Unity runtime"}));
 }
}
