using System;
using System.Linq;
using RipMod;
using UnityEngine;
using Pathfinding;
class Program {
 static int n,pass;
 static void Check(bool ok,string name){n++;if(ok)pass++;Console.WriteLine((ok?"PASS ":"FAIL ")+name);}
 static int W=>Fixture.Floor.gridWidth;static int Scans=>AstarPath.active.scans;
 static bool NodePreserved(){var q=(GridNode)Fixture.Graph.GetNode(0,0);return q.Tag==7&&q.Penalty==77&&!q.Walkable&&!q.WalkableErosion;}
 static void Main(){
  Environment.SetEnvironmentVariable("PLAYER_QA44_ENABLE","1");
  Fixture.Reset();var oldCell=Fixture.Floor.cells[0,0];
  Game.Instance.heroes.Add(new object());Q44Expansion.Tick();
  Check(W==50&&Scans==0&&Q44Expansion.Pending,"actual Tick waits for actor quiescence");
  Game.Instance.heroes.Clear();Q44Expansion.Tick();
  Check(W==100&&Scans==1&&!Q44Expansion.Pending&&ReferenceEquals(oldCell,Fixture.Floor.cells[0,0]),"actual Apply expands after wait; old cell retained");
  Check(NodePreserved(),"old graph fields restored after successful expansion");
  Check(Player.Instance.research.completedResearchIDs.Count(i=>i==Q44Expansion.First)==1,"first research once");
  Fixture.Reset();var bad=new GameObject("fixture incompatible child");bad.transform.SetParent(Fixture.Floor.transform,false);Q44Expansion.Tick();int reads=Fixture.Floor.layoutReads;
  Check(W==50&&Scans==0&&Q44Expansion.Failure=="unsupported native world layout","actual Tick rejects deterministic incompatible layout");
  bad.transform.Detach();for(int i=0;i<1800;i++)Q44Expansion.Tick();
  Check(W==50&&Scans==0&&Fixture.Floor.layoutReads==reads&&!Q44Expansion.Pending,"1800 actual Tick calls do not re-enter rejected layout");
  Check(!Q44Expansion.Apply(100)&&Fixture.Floor.layoutReads==reads,"direct Apply uses same local obstruction");
  Fixture.Reset();Q44Expansion.Tick();
  Check(W==100&&Scans==1&&NodePreserved(),"new floor reference can expand after local rejection");
  Fixture.Reset();var og=Fixture.Floor.cells;AstarPath.active.throwAt.Add(1);Q44Expansion.Tick();
  Check(W==50&&ReferenceEquals(Fixture.Floor.cells,og)&&Scans==2&&Fixture.Graph.width==50&&NodePreserved(),"injected Scan failure invokes real rollback and restores fixture state");
  int scans=Scans;for(int i=0;i<60;i++)Q44Expansion.Tick();
  Check(W==50&&Scans==scans&&!Q44Expansion.Pending&&Q44Expansion.Failure.Contains("fixture Scan fault 1"),"actual Tick will not replay after successful rollback");
  Fixture.Reset();Q44Expansion.Tick();Check(W==100&&Scans==1,"fresh floor resumes after successful rollback");
  Fixture.Reset();AstarPath.active.throwAt.UnionWith(new[]{1,2});Q44Expansion.Tick();
  Check(W==50&&Scans==2&&Q44Expansion.Failure.Contains("ROLLBACK")&&!Q44Expansion.Pending,"injected rollback Scan failure reaches real catch and hard-stop");
  int blocked=0;for(int i=0;i<3;i++){Fixture.Reset();for(int t=0;t<1200;t++)Q44Expansion.Tick();if(W==50&&Scans==0&&!Q44Expansion.Apply(100)&&Scans==0&&Q44Expansion.Failure.Contains("ROLLBACK"))blocked++;}
  Check(blocked==3,"3600 actual Tick calls across three new floors + direct Apply respect process latch");
  Console.WriteLine("RESULT "+pass+"/"+n);Environment.ExitCode=pass==n?0:1;
 }
}
