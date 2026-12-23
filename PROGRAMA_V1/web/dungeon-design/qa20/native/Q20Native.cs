using System;
using System.Collections.Generic;
using System.Linq;
using HarmonyLib;
using UnityEngine;
namespace RipMod {
 // Candidate, opt-IN for future isolated Unity validation only. Never enabled on this user's personal game.
 public static class Q20Native {
 public static bool Enabled=>string.Equals(Environment.GetEnvironmentVariable("PLAYER_QA20_ENABLE"),"1",StringComparison.Ordinal);
 public static bool HornAllowed(int amount){
   if(!Enabled)return true; // existing QA19 behaviour is not changed while candidate is disabled
   var r=Player.Instance?.research;return r!=null&&Q20Rules.CanHorn(amount,r.completedResearchIDs,r.completedResearchCountFromDungeonBasics);
 }
 public static string Label(int id){switch(id){case Q20Rules.Corneta200:return "Corneta de 200 heróis";case Q20Rules.Corneta500:return "Corneta de 500 heróis";case Q20Rules.Reorganizar:return "Auto-organização sagrada";case Q20Rules.Mente:return "Mente coletiva";default:return null;}}
 public static string Desc(int id){switch(id){case Q20Rules.Corneta200:return "Pesquisa inicial: habilita a corneta com 200 visitantes.";case Q20Rules.Corneta500:return "Pesquisa distante: habilita a corneta com 500 após a inicial.";case Q20Rules.Reorganizar:return "35 almas uma vez. Até três reorganizações por dia. Aplicação física exige host transacional validado.";case Q20Rules.Mente:return "Quatro de energia por ativação, até o fim do dia. Coordenação exige host nativo validado.";default:return null;}}
 public static bool IsFeature(int id)=>Q20Rules.ResearchIds.Contains(id);
 static Vector2 Free(List<ResearchNode> nodes,int radius){
   var used=new List<Vector2>();foreach(var n in nodes){if(n==null)continue;used.Add(n.coordinates);if(n is SoulNode sn&&sn.coordinateList!=null)used.AddRange(sn.coordinateList);}
   for(int y=-radius;y<=radius;y++)for(int x=-radius;x<=radius;x++){if(Math.Max(Math.Abs(x),Math.Abs(y))!=radius)continue;var p=new Vector2(x,y);if(used.All(c=>Vector2.Distance(c,p)>=.95f))return p;}
   throw new InvalidOperationException("Posições livres de pesquisa indisponíveis");
 }
 public static bool Register(){
  if(!Enabled)return false;
  var all=Pooling.ResearchNodes.all;var index=Pooling.ResearchNodes.byID;var realms=Pooling.ResearchNodes.listsByRealmID;var counts=Pooling.ResearchNodes.countByRealmID;
  if(all==null||index==null||realms==null||counts==null||!realms.TryGetValue(0,out var basic)||basic==null||basic.Count==0||!counts.ContainsKey(0))return false;
  if(Q20Rules.ResearchIds.Any(id=>index.ContainsKey(id)||all.Any(n=>n!=null&&n.id==id)))return false; // collision including partial old registration
  // Calculate first, then commit complete set; never rewrite base nodes. Test actual realm coordinates/visibility in isolated Unity.
  var prepared=new List<ResearchNode>();var used=basic.ToList();
  try {
   foreach(int id in Q20Rules.ResearchIds){
    int radius=id==Q20Rules.Corneta200?1:id==Q20Rules.Corneta500?5:2;Vector2 pos=default;
    bool found=false;for(int i=radius;i<=radius+3;i++){try{pos=Free(used,i);found=true;break;}catch(InvalidOperationException){}}
    if(!found)throw new InvalidOperationException("Sem coordenada livre");
    ResearchNode n=id==Q20Rules.Reorganizar?ScriptableObject.CreateInstance<SoulNode>():ScriptableObject.CreateInstance<ResearchNode>();
    n.id=id;n.name="PLAYER_Q20_"+id;n.realmID=0;n.coordinates=pos;n.revealRadius=1;n.rarity=id==Q20Rules.Corneta200?ResearchNode.Rarity.Common:id==Q20Rules.Corneta500||id==Q20Rules.Reorganizar?ResearchNode.Rarity.Legendary:ResearchNode.Rarity.Epic;
    n.alwaysVisible=id==Q20Rules.Corneta200;n.isVisible=n.alwaysVisible;n.isResearched=false;
    n.unlockItems=new List<GridObject>();n.unlockMonsters=new List<MonsterScriptableObject>();n.unlockOverseerAbilities=new List<OverseerAbility>();
    if(n is SoulNode sn)sn.coordinateList=new List<Vector2>{pos};
    prepared.Add(n);used.Add(n);
   }
  }catch{foreach(var n in prepared)UnityEngine.Object.Destroy(n);return false;}
  int prevTotal=Pooling.ResearchNodes.totalAvailableCount,prevCount=counts[0];
  try{foreach(var n in prepared){all.Add(n);index.Add(n.id,n);basic.Add(n);}counts[0]=prevCount+prepared.Count;Pooling.ResearchNodes.totalAvailableCount=prevTotal+prepared.Count;return true;}
  catch{foreach(var n in prepared){basic.Remove(n);all.Remove(n);if(index.TryGetValue(n.id,out var existing)&&existing==n)index.Remove(n.id);UnityEngine.Object.Destroy(n);}counts[0]=prevCount;Pooling.ResearchNodes.totalAvailableCount=prevTotal;return false;}
 }
 // Validate true seat occupancy, camping animation and ungrouped heroes. Native AddMember has energy/panic side effects,
 // so this proposal is only emitted in QA; no native group is created without a later isolated Unity transaction proof.
 public static Dictionary<string,string> TableProposal(Campfire camp,int day){if(!Enabled||camp==null||camp.sittingSpots==null||camp.sittingSpots.Count!=4)return new Dictionary<string,string>();
   var o=camp.GetComponent<GridObject>();if(o==null||o.info==null||!Salas.PorId.TryGetValue(o.info.id,out var spec)||!spec.Composto)return new Dictionary<string,string>();
   var actors=new List<Q20Rules.Actor>();foreach(var sp in camp.sittingSpots){if(!(sp?.occupant is Hero h)||h==null||!h.isAlive||h.isExiting||h.group!=null||!h.sitting||h.anim==null||!h.anim.GetBool("camping"))return new Dictionary<string,string>();actors.Add(new Q20Rules.Actor{Id=h.GetInstanceID().ToString(),Alive=true});}
   return Q20Rules.TableTeam(o.guid.ToString("N"),day,actors);
 }
}
[HarmonyPatch(typeof(Pooling.ResearchNodes),"Load")] static class P_Q20Research {static void Postfix(){if(Q20Native.Enabled)Seguro.Rodar("PLAYER QA20 pesquisa",()=>Q20Native.Register());}}
[HarmonyPatch(typeof(ResearchNode),"get_cost")] static class P_Q20Cost {static void Postfix(ResearchNode __instance,ref int __result){if(Q20Native.Enabled&&__instance!=null&&__instance.id==Q20Rules.Reorganizar)__result=Q20Rules.AlmasPesquisa;}}
[HarmonyPatch(typeof(ResearchNode),"get_localizedName")] static class P_Q20Label {static void Postfix(ResearchNode __instance,ref string __result){if(Q20Native.Enabled&&__instance!=null){string s=Q20Native.Label(__instance.id);if(s!=null)__result=s;}}}
[HarmonyPatch(typeof(ResearchNode),"get_description")] static class P_Q20Desc {static void Postfix(ResearchNode __instance,ref string __result){if(Q20Native.Enabled&&__instance!=null){string s=Q20Native.Desc(__instance.id);if(s!=null)__result=s;}}}
[HarmonyPatch(typeof(ResearchObject),"ResearchPerk")] static class P_Q20Order {
 static bool Prefix(ResearchObject __instance){if(!Q20Native.Enabled||__instance?.myNode==null||__instance.myNode.id!=Q20Rules.Corneta500)return true;var research=Player.Instance?.research;return research!=null&&Q20Rules.Unlocked(Q20Rules.Corneta200,research.completedResearchIDs,research.completedResearchCountFromDungeonBasics);}
}
[HarmonyPatch(typeof(Modos),"Comecar")] static class P_Q20Corneta {
 static bool Prefix(ModoDados m,int quantos){if(!Q20Native.Enabled||m==null||m.Id!="estresse")return true;if(Q20Native.HornAllowed(quantos))return true;Salas.Aviso("Pesquise primeiro esta corneta");return false;}
}
}
