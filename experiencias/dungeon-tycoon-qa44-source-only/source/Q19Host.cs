using System;using System.IO;using System.Linq;using System.Collections.Generic;using System.Security.Cryptography;using System.Text;using HarmonyLib;using UnityEngine;using Newtonsoft.Json;using PlayerDungeonDesign;
namespace RipMod {
public class Q19Host : MonoBehaviour {
 public static Q19Host I;Game game;string session;int day=-1;float next;readonly HashSet<int> approved=new HashSet<int>{Q19Rules.Eco,Q19Rules.Fonte};
 sealed class Encounter {public Hero H;public Transform T;public Room R;public Vector3 Anchor,Right,Prev;public Q19Rules.Challenge State;public string Key;}
 readonly Dictionary<int,Encounter> active=new Dictionary<int,Encounter>();readonly Dictionary<int,float> cooldown=new Dictionary<int,float>();readonly Dictionary<Hero,StatusEffect> owned=new Dictionary<Hero,StatusEffect>();
 static readonly System.Reflection.FieldInfo Effects=AccessTools.Field(typeof(Entity),"statusEffects");
 void Awake(){I=this;}
 void OnDestroy(){CancelAll();if(I==this)I=null;}
 HashSet<StatusEffect> Status(Hero h)=>Effects==null?null:Effects.GetValue(h) as HashSet<StatusEffect>;
 void RemoveBuff(Hero h,StatusEffect effect){if(h==null||effect==null)return;var s=Status(h);if(s!=null&&s.Contains(effect))h.RemoveStatusEffect(effect);}
 public void CancelAll(){foreach(var kv in owned.ToArray())try{RemoveBuff(kv.Key,kv.Value);}catch{}owned.Clear();foreach(var k in active.Keys)cooldown[k]=Time.time+20f;active.Clear();}
 bool Eligible(Hero h,Room r,Transform target){if(h==null||r==null||target==null||!r.isBuilt||!r.IsReachable||!h.isAlive||h.isExiting||h.isBeingCarried||h.currentlyInRoom!=r||h.pathfindingAgent==null||!h.pathfindingAgent.canMove||!game.heroes.Contains(h))return false;
  var from=target.position+Vector3.up*.6f;var to=h.transform.position+Vector3.up*.6f;var d=to-from;float dist=d.magnitude;if(dist<.35f||dist>2.5f)return false;
  foreach(var hit in Physics.RaycastAll(from,d.normalized,dist,~0,QueryTriggerInteraction.Ignore)){var c=hit.collider;if(c!=null&&!c.transform.IsChildOf(target)&&!c.transform.IsChildOf(h.transform))return false;}return true;
 }
 void Update(){if(!Q19Catalog.Ready())return;if(Time.unscaledTime<next)return;next=Time.unscaledTime+.20f;try{var g=Game.Instance;
  if(g!=game){CancelAll();cooldown.Clear();game=g;session=Guid.NewGuid().ToString("N");day=-1;}
  if(game==null||GameManager.state.ToString()!="IN_GAME"||game.gameMode!=Game.GameMode.PLAY||!game.dateTimeManager.dayStarted||game.heroes==null||Dungeon.Instance==null){CancelAll();return;}
  if(day!=game.dateTimeManager.daysElapsed){CancelAll();cooldown.Clear();day=game.dateTimeManager.daysElapsed;}
  foreach(var kv in owned.ToArray()){var h=kv.Key;if(h==null||!h.isAlive||h.isExiting||!game.heroes.Contains(h)){RemoveBuff(h,kv.Value);owned.Remove(h);continue;}var s=Status(h);if(s==null||!s.Contains(kv.Value))owned.Remove(h);}
  var ids=new HashSet<int>();int examined=0;
  foreach(var e in UnityEngine.Object.FindObjectsOfType<Enemy>()){if(examined>=64)break;if(e==null||!e.isAlive||e.myMonsterData==null||e.myMonsterData.id!=Q19Rules.Eco||!Modelos.Moldes.ContainsKey(Q19Rules.Eco))continue;examined++;Visit(Q19Rules.Eco,e.transform,e.currentlyInRoom,ids);}
  foreach(var obj in Dungeon.Instance.objects.all){if(examined>=64)break;if(obj==null||obj.info==null||obj.info.id!=Q19Rules.Fonte||!obj.isBuilt||!Itens.PorId.ContainsKey(Q19Rules.Fonte))continue;examined++;Visit(Q19Rules.Fonte,obj.transform,obj.containingRoom,ids);}
  foreach(int k in active.Keys.Where(x=>!ids.Contains(x)).ToArray()){active.Remove(k);cooldown[k]=Time.time+20f;}
  foreach(int k in cooldown.Keys.Where(x=>cooldown[x]<Time.time-60f).ToArray())cooldown.Remove(k);
 }catch(Exception ex){CancelAll();Plugin.Log.LogWarning("RIP QA19 desafio suspenso: "+ex.GetType().Name);}}
 void Visit(int id,Transform target,Room room,HashSet<int> seen){int key=target.GetInstanceID();seen.Add(key);float now=Time.time;if(cooldown.TryGetValue(key,out var until)&&now<until)return;
  if(!active.TryGetValue(key,out var a)){if(active.Count>=32)return;Hero h=game.heroes.Where(x=>Eligible(x,room,target)).OrderBy(x=>Vector3.Distance(x.transform.position,target.position)).FirstOrDefault();if(h==null)return;Vector3 right=target.right;right.y=0;if(right.sqrMagnitude<.25f)return;right.Normalize();var p=h.transform.position;a=new Encounter{H=h,T=target,R=room,Anchor=target.position,Right=right,Prev=p,Key=Guid.NewGuid().ToString("N"),State=new Q19Rules.Challenge(id,now,Q19Rules.Side(Vector3.Dot(p-target.position,right)))};active.Add(key,a);Show(target,id==Q19Rules.Eco?"Desafio: direita - esquerda - direita":"Desafio: esquerda - direita");return;}
  bool valid=a.T==target&&a.R==room&&Vector3.Distance(a.Anchor,target.position)<=.35f&&Vector3.Dot(a.Right,target.right)>=.8f&&Eligible(a.H,room,target);Vector3 pNow=valid?a.H.transform.position:a.Prev;float move=Vector3.Distance(pNow,a.Prev);int side=Q19Rules.Side(Vector3.Dot(pNow-a.Anchor,a.Right));if(valid&&!a.H.isMoving&&move>.075f)valid=false;a.Prev=pNow;int result=a.State.Feed(now,side,move,valid);if(result==0)return;active.Remove(key);cooldown[key]=now+Q19Rules.Cooldown(id);if(result>0&&Eligible(a.H,room,target))Reward(id,a,target);
 }
 void Show(Transform t,string s){try{var cam=Camera.main;if(cam!=null){var point=cam.WorldToScreenPoint(t.position+Vector3.up*1.2f);if(point.z>0)FloatingTextGenerator.Instance.CreateUIFloatingText(s,point,FloatingText.Type.POSITIVE);}}catch{} }
 void Reward(int id,Encounter a,Transform target){var h=a.H;string hero=h.GetInstanceID().ToString(),instance=target.GetInstanceID().ToString();int gold=h.loot==null?0:Q19Rules.FitGold(h.loot.value,h.loot.maxValue,Q19Rules.Gold(id));var status=Status(h);bool speed=id==Q19Rules.Fonte&&status!=null&&!owned.ContainsKey(h)&&!status.Any(x=>x!=null&&x.EffectType==StatusEffect.Type.SpeedBuff);
  bool Bound(string kind,int value,int seconds)=>ReviewContracts.IsBoundedProposal(new ReviewContracts.Proposal{AuthorityTag=ReviewContracts.Authority,EventKey=a.Key,EffectKey=a.Key+"-"+kind,Hero=hero,Instance=instance,Id=id,Kind=kind,Value=value,Seconds=seconds},approved);
  if(gold>0&&!Bound("gold",gold,0))gold=0;if(speed&&!Bound("speed",25,18))speed=false;if(gold==0&&!speed)return;
  if(!Q19Ledger.ReserveAt(SavesIsolados.Pasta,game.guid,day,session,hero,id,a.Key,Q19Rules.Gold(id)))return;
  if(gold>0){int before=h.loot.value;h.loot.value=before+gold;int granted=h.loot.value-before;if(granted>0)Show(target,"+"+granted+" ouro");}
  if(speed){var effect=new StatusEffect(18f,StatusEffect.Type.SpeedBuff,1.25f,StatusEffect.OriginType.Timed);h.AddStatusEffect(effect);if(status.Contains(effect)){owned[h]=effect;Show(target,"Agilidade +25%");}}
 }
}
[HarmonyPatch(typeof(Game),"OnSaveGame")]static class P_Q19BeforeSave{static void Prefix(){Q19Host.I?.CancelAll();}}
[HarmonyPatch(typeof(DateTimeManager),"EndDay")]static class P_Q19EndDay{static void Prefix(){Q19Host.I?.CancelAll();}}
}
