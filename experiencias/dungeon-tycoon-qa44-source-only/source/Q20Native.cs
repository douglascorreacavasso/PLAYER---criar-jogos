using System;
using System.Collections.Generic;
using System.Linq;
using HarmonyLib;
using UnityEngine;
namespace RipMod {
 // Candidate, opt-IN for future isolated Unity validation only. Never enabled on this user's personal game.
 public static class Q20Native {
 const int BasicRealm=-1; public static bool Enabled=>string.Equals(Environment.GetEnvironmentVariable("PLAYER_QA20_ENABLE"),"1",StringComparison.Ordinal);
 public static bool HornAllowed(int amount){
   if(!Enabled)return true; // existing QA19 behaviour is not changed while candidate is disabled
   var r=Player.Instance?.research;return r!=null&&Q20Rules.CanHorn(amount,r.completedResearchIDs,r.completedResearchCountFromDungeonBasics);
 }
 public static string Label(int id){switch(id){case Q20Rules.Corneta200:return "Corneta de 200 heróis";case Q20Rules.Corneta500:return "Corneta de 500 heróis";case Q20Rules.Reorganizar:return "Auto-organização (em teste)";case Q20Rules.Mente:return "Mente coletiva (em teste)";default:return null;}}
 public static bool DerivedHorn(int id){var r=Player.Instance?.research;return Enabled&&r!=null&&(id==Q20Rules.Corneta200||id==Q20Rules.Corneta500)&&r.completedResearchCountFromDungeonBasics>=Q20Rules.AdvancedBasics;}
 public static void AlignAdvancedHorns(){if(!Enabled)return;foreach(var id in new[]{Q20Rules.Corneta200,Q20Rules.Corneta500})if(DerivedHorn(id)&&Pooling.ResearchNodes.byID.TryGetValue(id,out var n)&&n!=null){n.isVisible=true;n.isResearched=true;}}
 static Sprite Icon(int id){
  const int N=32;var t=new Texture2D(N,N,TextureFormat.RGBA32,false);var p=new Color32[N*N];
  for(int y=0;y<N;y++)for(int x=0;x<N;x++){
   bool shape=id==Q20Rules.Corneta200||id==Q20Rules.Corneta500?((x>=6&&x<=19&&Math.Abs(y-15)<=2+(x-6)/4)||(x>=20&&x<=25&&Math.Abs(y-15)<=7)||(x>=9&&x<=13&&y>=7&&y<=13)):id==Q20Rules.Reorganizar?((x>=6&&x<=25&&Math.Abs(y-10)<=2)||(y>=6&&y<=25&&Math.Abs(x-22)<=2)||(x>=6&&x<=25&&Math.Abs(y-22)<=2)||(y>=6&&y<=25&&Math.Abs(x-8)<=2)):((x>=6&&x<=25&&y>=6&&y<=25)&&(x<10||x>21||y<10||y>21||x==15||y==15));
   if(shape)p[y*N+x]=new Color32((byte)(x%3==0?245:191),(byte)(x%3==0?183:115),45,255);
  }
  t.SetPixels32(p);t.Apply();t.filterMode=FilterMode.Point;return Sprite.Create(t,new Rect(0,0,N,N),new Vector2(.5f,.5f),100f);
 }
 public static string Desc(int id){if(DerivedHorn(id))return "Liberada pelo seu desenvolvimento atual; nenhuma pesquisa ou recurso adicional necessario.";switch(id){case Q20Rules.Corneta200:return "Pesquisa inicial: habilita a corneta com 200 visitantes.";case Q20Rules.Corneta500:return "Pesquisa distante: habilita a corneta com 500 após a inicial.";case Q20Rules.Reorganizar:return "35 almas uma vez. Até três reorganizações por dia. Aplicação física exige host transacional validado.";case Q20Rules.Mente:return "Quatro de energia por ativação, até o fim do dia. Coordenação exige host nativo validado.";default:return null;}}
 public static bool IsFeature(int id)=>Q20Rules.ResearchIds.Contains(id);
 static Vector2 Free(List<ResearchNode> nodes,int radius){
   var used=new List<Vector2>();foreach(var n in nodes){if(n==null)continue;used.Add(n.coordinates);if(n is SoulNode sn&&sn.coordinateList!=null)used.AddRange(sn.coordinateList);}
   for(int y=-radius;y<=radius;y++)for(int x=-radius;x<=radius;x++){if(Math.Max(Math.Abs(x),Math.Abs(y))!=radius)continue;var p=new Vector2(x,y);if(used.All(c=>Vector2.Distance(c,p)>=.95f))return p;}
   throw new InvalidOperationException("Posições livres de pesquisa indisponíveis");
 }
 public static bool Register(){
  if(!Enabled)return false;
  var all=Pooling.ResearchNodes.all;var index=Pooling.ResearchNodes.byID;var realms=Pooling.ResearchNodes.listsByRealmID;var counts=Pooling.ResearchNodes.countByRealmID;
  if(all==null||index==null||realms==null||counts==null||!realms.TryGetValue(BasicRealm,out var basic)||basic==null||basic.Count==0||!counts.ContainsKey(BasicRealm))return false;
  if(Q20Rules.ResearchIds.Any(id=>index.ContainsKey(id)||all.Any(n=>n!=null&&n.id==id)))return false; // collision including partial old registration
  // Calculate first, then commit complete set; never rewrite base nodes. Test actual realm coordinates/visibility in isolated Unity.
  var prepared=new List<ResearchNode>();var used=basic.ToList();
  try {
   foreach(int id in Q20Rules.ResearchIds){
    int radius=id==Q20Rules.Corneta200?1:id==Q20Rules.Corneta500?5:2;Vector2 pos=default;
    bool found=false;for(int i=radius;i<=radius+3;i++){try{pos=Free(used,i);found=true;break;}catch(InvalidOperationException){}}
    if(!found)throw new InvalidOperationException("Sem coordenada livre");
    ResearchNode n=id==Q20Rules.Reorganizar?ScriptableObject.CreateInstance<SoulNode>():ScriptableObject.CreateInstance<ResearchNode>();
    n.id=id;n.name="PLAYER_Q20_"+id;n.realmID=BasicRealm;n.coordinates=pos;n.revealRadius=1;n.rarity=id==Q20Rules.Corneta200?ResearchNode.Rarity.Common:id==Q20Rules.Corneta500||id==Q20Rules.Reorganizar?ResearchNode.Rarity.Legendary:ResearchNode.Rarity.Epic;
    n.icon=Icon(id);n.alwaysVisible=id==Q20Rules.Corneta200;n.isVisible=n.alwaysVisible;n.isResearched=false;
    n.unlockItems=new List<GridObject>();n.unlockMonsters=new List<MonsterScriptableObject>();n.unlockOverseerAbilities=new List<OverseerAbility>();
    if(n is SoulNode sn)sn.coordinateList=new List<Vector2>{pos};
    prepared.Add(n);used.Add(n);
   }
  }catch{foreach(var n in prepared)UnityEngine.Object.Destroy(n);return false;}
  int prevTotal=Pooling.ResearchNodes.totalAvailableCount,prevCount=counts[BasicRealm];
  try{foreach(var n in prepared){all.Add(n);index.Add(n.id,n);basic.Add(n);}counts[BasicRealm]=prevCount+prepared.Count;Pooling.ResearchNodes.totalAvailableCount=prevTotal+prepared.Count;return true;}
  catch{foreach(var n in prepared){basic.Remove(n);all.Remove(n);if(index.TryGetValue(n.id,out var existing)&&existing==n)index.Remove(n.id);UnityEngine.Object.Destroy(n);}counts[BasicRealm]=prevCount;Pooling.ResearchNodes.totalAvailableCount=prevTotal;return false;}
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
 static bool Prefix(ResearchObject __instance){if(!Q20Native.Enabled||__instance?.myNode==null)return true;int id=__instance.myNode.id;
 if(Q20Native.DerivedHorn(id))return false;
 if(id==Q20Rules.Reorganizar||id==Q20Rules.Mente){Salas.Aviso("Recurso em validacao: nenhum custo foi cobrado.");return false;}
 if(id!=Q20Rules.Corneta500)return true;var research=Player.Instance?.research;return research!=null&&Q20Rules.Unlocked(Q20Rules.Corneta200,research.completedResearchIDs,research.completedResearchCountFromDungeonBasics);}
}
[HarmonyPatch(typeof(Modos),"Comecar")] static class P_Q20Corneta {
 static bool Prefix(ModoDados m,int quantos){if(!Q20Native.Enabled||m==null||m.Id!="estresse")return true;if(Q20Native.HornAllowed(quantos))return true;Salas.Aviso("Pesquise primeiro esta corneta");return false;}
}
}


namespace RipMod {
[HarmonyPatch(typeof(PlayerResearch),"Load")] static class P_Q21HornLoad {static void Postfix(){if(Q20Native.Enabled)Q20Native.AlignAdvancedHorns();}}
[HarmonyPatch(typeof(PlayerResearch),"CompleteResearch")] static class P_Q21HornComplete {static void Postfix(){if(Q20Native.Enabled)Q20Native.AlignAdvancedHorns();}}
[HarmonyPatch(typeof(ResearchPanel),"UpdateVisibility")] static class P_Q21HornVisibility {static void Prefix(){if(Q20Native.Enabled)Q20Native.AlignAdvancedHorns();}}
}


namespace RipMod {
[HarmonyPatch(typeof(ResearchObject),"SetResearchData")] static class P_Q21ActualNode {static void Prefix(ResearchNode __0){if(__0!=null&&Q20Native.DerivedHorn(__0.id)){__0.isVisible=true;__0.isResearched=true;}}}
[HarmonyPatch(typeof(ResearchObject),"ShowResearchData")] static class P_Q21ActualResearchVisible {static void Prefix(ResearchObject __instance,ref bool __0){var n=__instance?.myNode;if(n!=null&&Q20Native.DerivedHorn(n.id)){n.isVisible=true;n.isResearched=true;__0=false;}}}
}

