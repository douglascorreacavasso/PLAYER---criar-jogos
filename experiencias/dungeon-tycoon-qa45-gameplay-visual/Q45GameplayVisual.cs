using System;
using System.Collections;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using UnityEngine;
using HarmonyLib;
namespace RipMod {
internal static class Q45GameplayVisual {
 static bool Scope()=>Arena.Ativa&&!Arena.SomenteConstrucao&&Environment.GetCommandLineArgs().Contains("-ripQA45GameplayVisual")&&Q34ArenaScope.Fresh(SavesIsolados.Pasta)&&Q44Expansion.Enabled;
 static bool Finite(Vector3 v)=>!float.IsNaN(v.x)&&!float.IsNaN(v.y)&&!float.IsNaN(v.z)&&!float.IsInfinity(v.x)&&!float.IsInfinity(v.y)&&!float.IsInfinity(v.z);
 static GridObject BuildInside(Room room,GridObject model){
  var g=Salas.Chao;var cells=new HashSet<Vector2Int>(room.cells.Select(c=>c.GetPosition()));
  foreach(var p in cells.OrderBy(x=>x.x).ThenBy(x=>x.y))foreach(var angle in new[]{0f,90f}){
   var q=Quaternion.Euler(0,angle,0);var oc=Preview.Position.GetOccupiedCells(p,model.size,q,false).Item1;
   if(oc.Count==0||!oc.All(c=>cells.Contains(c)&&g.IsInGrid(c)&&Preview.Room.IsInsideRoom(g,c)&&g.GetCellFromGridPosition(c).cellObject==null))continue;
   var o=g.BuildObject(model,p,q,true);if(o!=null&&!Dungeon.Instance.objects.all.Contains(o))Dungeon.Instance.objects.AddObject(o,true);return o;
  }
  return null;
 }
 public static IEnumerator Run(Arena a){
  if(!Scope()){a.Prova(false,"QA45 visual scope","isolated fresh scene only");yield break;}
  if(!a.Quiescencia(Game.Instance.heroes.Count(h=>h!=null),0,"QA45 visual setup only"))yield break;
  Game.Instance.gameMode=Game.GameMode.BUILD;var p=Player.Instance.research;var g=Salas.Chao;Q44Expansion.Align(p);
  if(g.gridWidth!=100&&!Q44Expansion.Apply(100)){a.Prova(false,"QA45 visual first expansion",Q44Expansion.Failure);yield break;}
  var second=Pooling.ResearchNodes.byID[Q44Expansion.Second];p.ActivateResearch(second);p.researchVisitors.x=p.researchVisitors.y;p.ValidateResearch();yield return Arena.Pausa(.8f);
  if(g.gridWidth!=200&&!Q44Expansion.Apply(200)){a.Prova(false,"QA45 visual second expansion",Q44Expansion.Failure);yield break;}
  a.Prova(g.gridWidth==200&&p.completedResearchIDs.Count(x=>x==Q44Expansion.Second)==1,"QA45 visual terrain","200; progress fixture injected, not visitor gameplay");
  var all=Itens.NaLoja.ToArray();a.Prova(all.Length==26&&all.All(x=>Pooling.GridObjects.byID.ContainsKey(x.Id)&&p.unlockedGridObjectIDs.Contains(x.Id)),"QA45 native catalog availability","count "+all.Length);
  var rooms=new List<Room>();var modules=new[]{910120,910121,910122,910123,910124,910125};int doorCount=0;
  foreach(var id in modules){
   var model=Pooling.GridObjects.byID[id];var d=Salas.PorId[id];var r=Q44Rooms.Build(d,model,out var note);
   if(r==null||!r.isBuilt){a.Prova(false,"QA45 visual built module "+id,note);continue;}
   rooms.Add(r);yield return Arena.Pausa(3.0f);
   var sr=r.GetComponent<SalaRip>();int protectedDoors=sr?.D.Portas.Count(q=>{var w=sr.Parede(q);return w!=null&&w.HasDoor()&&w.myDoor!=null&&w.myDoor.isBuilt&&w.myDoor.buildPosition==sr.Cel(q)&&Q26DoorOwnership.IsProtected(w.myDoor);})??0;doorCount+=protectedDoors;
   a.Prova(protectedDoors==d.Portas.Count,"QA45 visual seam doors "+id,protectedDoors+"/"+d.Portas.Count);
   yield return a.Foto("qa45-module-"+id,r.gameObject,1.12f,true);
  }
  a.Prova(rooms.Count==6&&doorCount==12,"QA45 modules simultaneous","six rooms, twelve native protected doors");
  if(rooms.Count==0)yield break;
  var target=rooms.OrderByDescending(x=>x.startPosition.x+x.startPosition.y).First();
  var roomCells=new HashSet<Vector2Int>(rooms.SelectMany(r=>r.cells.Select(c=>c.GetPosition())));
  var chestModel=Pooling.GridObjects.all.OfType<LootContainer>().FirstOrDefault(c=>c.MaxGold>0);
  var chest=chestModel!=null?BuildInside(target,chestModel) as LootContainer:null;
  a.Prova(chest!=null&&chest.isBuilt,"QA45 gameplay chest inside module","native legal interior");
  var data=Modelos.Monstros.Where(x=>!x.Gigante&&!x.Chefe&&x.Divide<=1).Select(x=>Player.Instance.monsters.all.FirstOrDefault(y=>y!=null&&y.id==x.Id)).FirstOrDefault(x=>x!=null);
  var spModel=data==null?null:Pooling.GridObjects.all.OfType<Spawner>().FirstOrDefault(s=>s.GetType()==typeof(Spawner)&&Convert.ToInt32(Traverse.Create(s).Field("spawnerSize").GetValue())==data.size&&!s.isBossSpawner);
  var sp=spModel!=null?BuildInside(target,spModel) as Spawner:null;a.Prova(sp!=null&&sp.isBuilt,"QA45 gameplay spawner inside module","native legal interior");
  if(sp==null||data==null){a.Prova(false,"QA45 active gameplay","no legal spawner");yield break;}
  sp.AssignMonster(data,false);
  Game.Instance.dateTimeManager.timeMode=DateTimeManager.TimeMode.Default;Game.Instance.gameMode=Game.GameMode.PLAY;
  yield return Arena.Pausa(.8f);
  var enemyGo=Traverse.Create(sp).Field("myMonster").GetValue<GameObject>();if(enemyGo==null){sp.Spawn(false);yield return Arena.Pausa(.3f);enemyGo=Traverse.Create(sp).Field("myMonster").GetValue<GameObject>();}
  var e=enemyGo!=null?enemyGo.GetComponent<Enemy>():null;
  a.Prova(e!=null&&e.isAlive,"QA45 module enemy active","native spawner lifecycle");
  var initialHeroes=new[]{Arena.Guerreiro(),Arena.Guerreiro()};yield return Arena.Pausa(.8f);
  a.Prova(initialHeroes.All(h=>h!=null),"QA45 native heroes spawned","two native hero instances");
  if(e!=null)yield return a.Foto("qa45-active-enemy",enemyGo,1.9f,true);
  var last=new Dictionary<int,Vector3>();float moved=0;int samples=0,moduleHits=0,activeSamples=0;bool finite=true;bool over=false;
  float start=Time.realtimeSinceStartup;
  for(int tick=0;tick<35;tick++){
   var heroes=Game.Instance.heroes.Where(h=>h!=null).ToArray();if(heroes.Length>12){over=true;break;}
   if(heroes.Length>0)activeSamples++;
   foreach(var h in heroes){var pos=h.transform.position;if(!Finite(pos)){finite=false;continue;}int key=h.GetInstanceID();if(last.TryGetValue(key,out var prior))moved+=Vector3.Distance(pos,prior);last[key]=pos;if(g.IsInGrid(g.ToGridPosition(pos))&&roomCells.Contains(g.ToGridPosition(pos)))moduleHits++;}
   if(e!=null&&e.isAlive)finite&=Finite(e.transform.position);
   samples++;yield return Arena.Pausa(1f);
  }
  if(initialHeroes.FirstOrDefault(h=>h!=null) is Hero hero)yield return a.Foto("qa45-active-hero",hero.gameObject,2.0f,false);
  a.Prova(!over&&samples==35&&Time.realtimeSinceStartup-start>=34f,"QA45 active play observation duration","35 samples; no actor cap exceeded");
  a.Prova(finite&&activeSamples>0&&moved>1.0f,"QA45 active native actor motion","active samples "+activeSamples+"; total movement "+moved.ToString("0.00"));
  a.Prova(moduleHits>0,"QA45 natural path enters a new module","observed hero-module cell hits "+moduleHits+"; no teleport");
  a.Prova(rooms.All(r=>r!=null&&r.isBuilt)&&g.gridWidth==200,"QA45 active play preserves built modules","after movement, no alterations");
  a.Prova(Q34ArenaScope.OnlyExpectedLedger(SavesIsolados.Pasta),"QA45 no personal or synthetic save written","only authorized door ledger");
 }
}
}

