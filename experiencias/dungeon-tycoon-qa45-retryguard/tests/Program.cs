using System;
using RipMod;
class Q45GateTests {
 static int checks, failures;
 static void Check(bool ok,string title){checks++;if(!ok)failures++;Console.WriteLine((ok?"PASS ":"FAIL ")+title);}
 // Two distinct floor instances with equal value semantics: identity, not equality.
 sealed class Floor {
  public override bool Equals(object o)=>o is Floor;
  public override int GetHashCode()=>7;
 }
 static void Main(){
  var a=new Floor();var b=new Floor();var c=new Floor();
  var g=new Q45ExpansionRetryGate();
  Check(g.GetObstruction(a)==null&&g.GetObstruction(null)==null,"fresh gate, missing floor is not terminal");
  Check(a.Equals(b)&&!object.ReferenceEquals(a,b),"identity control");
  int transientAttempts=0;for(int t=0;t<900;t++)if(g.GetObstruction(a)==null)transientAttempts++;
  Check(transientAttempts==900,"transient waits do not poison recovery (30 min simulated at 2s)");
  g.StopWorld(a,"unsupported native world layout");
  int retries=0;for(int t=0;t<1800;t++)if(g.GetObstruction(a)==null)retries++;
  Check(retries==0&&g.GetObstruction(a)=="unsupported native world layout","deterministic rejection blocks retry for 60 min simulated");
  g.StopWorld(a,"second failure"); Check(g.GetObstruction(a)=="unsupported native world layout","first cause preserved");
  Check(g.GetObstruction(b)==null,"new world can progress, identity not Equals");
  g.StopWorld(b,"rollback completed, transaction rejected");Check(g.GetObstruction(b)!=null&&g.GetObstruction(c)==null,"successful rollback scopes stop to affected floor");
  g.StopProcess("rollback failed");int hardRetries=0;
  for(int i=0;i<3600;i++)if(g.GetObstruction(i%3==0?a:i%3==1?b:c)==null)hardRetries++;
  Check(hardRetries==0,"global hard-stop blocks 120 min simulated across three session floors");
  Check(g.GetObstruction(null)=="rollback failed","hard-stop works even before floor initialization");
  g.StopProcess("later failure");Check(g.GetObstruction(c)=="rollback failed","first hard cause immutable");
  Check(new Q45ExpansionRetryGate().GetObstruction(c)==null,"restart creates new candidate process gate");
  Console.WriteLine("RESULT "+(checks-failures)+"/"+checks);if(failures!=0)Environment.ExitCode=1;
 }
}
