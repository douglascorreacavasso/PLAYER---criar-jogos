using System;using System.Collections.Generic;using System.Linq;using System.Reflection;using System.Reflection.Emit;using HarmonyLib;using UnityEngine;
namespace RipMod {
public static class Q18Native {
 static readonly FieldInfo Waits=AccessTools.Field(typeof(HeroSpawnManager),"randomWaitTimes"), StartCount=AccessTools.Field(typeof(HeroSpawnManager),"heroesToSpawnAtStartDay");
 static readonly MethodInfo ClearEnd=AccessTools.Method(typeof(HeroSpawnManager),"ClearEndOfDayCoroutine"), Start=AccessTools.Method(typeof(HeroSpawnManager),"StartSpawningHeroes");
 public static bool TryAdd(HeroSpawnManager hg,int amount,int[] levels,out int ordinary){ordinary=0;
  if(hg==null||Waits==null||StartCount==null||ClearEnd==null||Start==null)return false;
  var existing=hg.heroSpawnAmounts;ordinary=hg.heroesToSpawn;var wait=Waits.GetValue(hg) as List<float>;int[] next;float[] nextWait;
  try{next=Q18Rules.Merge(existing,ordinary,amount,levels);nextWait=Q18Rules.Waits(wait,ordinary,ordinary+amount);}catch(ArgumentException e){Plugin.Log.LogWarning("RIP corneta recusada: "+e.Message);return false;}
  if(hg.heroSpawnCoroutine==null&&ordinary!=0)return false;
  // Unity main thread, native coroutine is not interrupted. Use native UI events, not text overlays.
  var old=(int[])existing.Clone();var prevStart=(int)StartCount.GetValue(hg);
  Array.Copy(next,existing,next.Length);wait.Clear();wait.AddRange(nextWait);hg.heroesToSpawn=ordinary+amount;StartCount.SetValue(hg,Math.Max(ordinary,prevStart)+amount);
  if(hg.heroSpawnCoroutine==null){ClearEnd.Invoke(hg,null);Start.Invoke(hg,null);}
  try{hg.OnCountChanged?.Invoke(old);hg.OnRecalculate?.Invoke();}catch(Exception ex){Plugin.Log.LogWarning("RIP atualização HUD: "+ex.Message);}
  return true;
 }
 // Only Unity destroyed/null entries and repeated references are removed. Inactive or dead heroes
 // may be legitimate respawn targets, so never derive membership from health or activeSelf.
 public static int Registered(Game game){if(game==null||game.heroes==null)return 0;return Q18Rules.CleanRegistry(game.heroes,h=>h==null);}
 public static int CountRegular(List<MonsterScriptableObject> all){return Q18Rules.CountRegular(all,m=>m!=null&&Q18Rules.CustomId(m.id)&&Modelos.Moldes.ContainsKey(m.id));}
 internal static IEnumerable<CodeInstruction> ReplaceCap(IEnumerable<CodeInstruction> instructions,int expected){var c=instructions.ToList();var field=AccessTools.Field(typeof(PlayerMonsters),"all");var count=AccessTools.PropertyGetter(typeof(List<MonsterScriptableObject>),"Count");var replacement=AccessTools.Method(typeof(Q18Native),nameof(CountRegular));var matches=new List<int>();for(int j=1;j<c.Count;j++){if(c[j-1].LoadsField(field)&&c[j].Calls(count))matches.Add(j);}if(matches.Count!=expected){Plugin.Log.LogError("RIP Q18 cap: assinatura incompatível; original preservado");return c;}foreach(int j in matches){c[j].opcode=OpCodes.Call;c[j].operand=replacement;}return c;}
}
[HarmonyPatch(typeof(HeroSpawnManager),"CalculateHeroSpawnAmounts")]static class P_Q18CornetaRecalc{static bool Prefix(HeroSpawnManager __instance){return Modos.Ativo==null||Modos.I==null||!Modos.I.OwnsQueue(__instance);}}
[HarmonyPatch(typeof(MonsterPanel),"RefreshMonsterLimitText")]static class P_Q18CapHud{static IEnumerable<CodeInstruction> Transpiler(IEnumerable<CodeInstruction> c){return Q18Native.ReplaceCap(c,2);}}
[HarmonyPatch(typeof(SummonPanel),"OnSummon")]static class P_Q18CapSummon{static IEnumerable<CodeInstruction> Transpiler(IEnumerable<CodeInstruction> c){return Q18Native.ReplaceCap(c,1);}}
[HarmonyPatch(typeof(SummonPanelJuice),"OnSummon")]static class P_Q18CapJuice{static IEnumerable<CodeInstruction> Transpiler(IEnumerable<CodeInstruction> c){return Q18Native.ReplaceCap(c,1);}}
[HarmonyPatch(typeof(PostSummonPanel),"SummonAgain")]static class P_Q18CapAgain{static IEnumerable<CodeInstruction> Transpiler(IEnumerable<CodeInstruction> c){return Q18Native.ReplaceCap(c,1);}}
}
