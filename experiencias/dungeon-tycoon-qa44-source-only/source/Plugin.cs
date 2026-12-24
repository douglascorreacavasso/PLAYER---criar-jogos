// Gerado pelo RIP (core/mod-unity.js) em 2026-12-23 a partir do mapa de classes do jogo.
// Não edite à mão: edite mod.json e gere de novo pelo RIP. Pedido: Caveirona, Porta do Ás, monstros 3D, Café e corredores (RIP QA17 criaturas)
using System; using System.Collections.Generic; using System.IO; using System.Linq;
using BepInEx; using BepInEx.Logging; using HarmonyLib; using UnityEngine;

namespace RipMod {
using GridObjects = Pooling.GridObjects;
using Info = GridObject.Info;
[BepInPlugin("rip.mod.dungeon-tycoon-caveira-as", "Caveirona, Porta do Ás, monstros 3D, Café e corredores (RIP QA17 criaturas)", "1.6.0")]
public class Plugin : BaseUnityPlugin {
 /* muda junto com o pedido: a DLL nova obriga a arena a testar de novo */
 internal const string Pedido="qa17-20261222";
 internal static ManualLogSource Log; internal static string Pasta;
 void Awake(){ Log=Logger; Pasta=Path.GetDirectoryName(Info.Location); var h=new Harmony("rip.mod.dungeon-tycoon-caveira-as"); h.PatchAll(); Seguro.Rodar("saves isolados",()=>SavesIsolados.Ligar(h)); Seguro.Rodar("lista de monstros",()=>Modelos.LerConfig()); var vig=new GameObject("RIP_Vigia"); vig.hideFlags=HideFlags.HideAndDontSave; DontDestroyOnLoad(vig); vig.AddComponent<VigiaMonstros>(); vig.AddComponent<Q19Host>();vig.AddComponent<Q44Host>(); Seguro.Rodar("cômodos",()=>Salas.LerConfig()); Seguro.Rodar("modos",()=>Modos.Ligar()); if(Arena.Ativa){ SalasArena.Ligar(); ModosArena.Ligar(); Arena.Ligar(); } Log.LogInfo("RIP: mod carregado com "+Itens.Lista.Length+" itens novos e "+Modelos.Monstros.Count+" monstros novos"); }
}
/* RIP-ARENA-v1 · erro dentro do mod nunca pode interromper o jogo: registra e segue */
public static class Seguro { static readonly HashSet<string> ditos=new HashSet<string>(); public static void Rodar(string onde,Action f){ try{ f(); }catch(Exception e){ if(ditos.Add(onde+e.GetType().Name)) Debug.LogError("RIP: erro em "+onde+": "+e); } } }
public class ItemNovo { public int Id, Preco; public string Nome, Descricao, Icone, Mundo, MundoAberta, Visual, Categoria, BaseTipo, BaseCampo, BaseValor, Comportamento, Tag; public string[] Excluir; public float TempoLimite, Recarga, MultDano; public string Modelo=""; public bool SemParedes, BaseMaior, Oculto; public float GiroY, Fator=1f; public int Largura, Fundo; }

public static class Itens {
 public static readonly ItemNovo[] Lista = new ItemNovo[]{
   new ItemNovo{Id=910001,Nome="Caveirona",Descricao="Crânio gigante de olhos flamejantes. Abre a boca e encara quem chega; quem demora a passar leva a mordida. Criada pelo RIP.",Preco=2,Icone="caveirona.png",Mundo="caveira_fechada.png",Visual="caveira-boca",Modelo="",Oculto=false,SemParedes=false,BaseMaior=false,GiroY=0f,Categoria="Trap",BaseTipo="Trap",BaseCampo="trapType",BaseValor="Spike",Excluir=new string[]{},MundoAberta="caveira_aberta.png",Comportamento="morder-se-demorar",TempoLimite=2.5f,Recarga=3f,MultDano=3f,Tag="Hero"},
   new ItemNovo{Id=910002,Nome="Porta do Ás",Descricao="A porta normal do jogo com a carta do Ás cobrindo os dois lados. Decorativa e grátis.",Preco=0,Icone="as_porta.png",Mundo="as_porta.png",Visual="carta-porta",Modelo="",Oculto=false,SemParedes=false,BaseMaior=false,GiroY=0f,Categoria="Door",BaseTipo="Door",BaseCampo="",BaseValor="",Excluir=new string[]{"isEntranceDoor"},MundoAberta="",Comportamento=""},
   new ItemNovo{Id=910003,Nome="Café isométrico",Descricao="Cenário 3D completo de um café (paredes, balcão, mesas, prateleiras e luzes). Grátis. Trazido pelo RIP a partir do arquivo do Blender.",Preco=0,Icone="cafe.png",Mundo="cafe.png",Visual="modelo3d",Modelo="cafe",Oculto=true,SemParedes=false,BaseMaior=true,GiroY=0f,Largura=6,Fundo=6,Categoria="Decoration",BaseTipo="GridObject",BaseCampo="",BaseValor="",Excluir=new string[]{},MundoAberta="",Comportamento=""},
   new ItemNovo{Id=910004,Nome="Café isométrico (sem paredes)",Descricao="O mesmo café sem as duas paredes do fundo, para encostar nas paredes da sua masmorra e se conectar ao cenário. Grátis.",Preco=0,Icone="cafe_aberto.png",Mundo="cafe_aberto.png",Visual="modelo3d",Modelo="cafe_aberto",Oculto=true,SemParedes=false,BaseMaior=true,GiroY=0f,Largura=6,Fundo=6,Categoria="Decoration",BaseTipo="GridObject",BaseCampo="",BaseValor="",Excluir=new string[]{},MundoAberta="",Comportamento=""},
   new ItemNovo{Id=910005,Nome="Café isométrico",Descricao="Sala de descanso com 4 lugares. Recupera 2× mais que o acampamento e tem 5× mais comida. Encoste a porta numa parede: ela abre a passagem. Aperte R para girar.",Preco=0,Icone="cafe.png",Mundo="cafe.png",Visual="sala",Modelo="cafe",Oculto=false,SemParedes=false,BaseMaior=false,GiroY=0f,Categoria="Room",BaseTipo="Room",BaseCampo="",BaseValor="",Excluir=new string[]{},MundoAberta="",Comportamento=""},
   new ItemNovo{Id=910006,Nome="Cafe interno composto",Descricao="Composto interno: precisa de piso livre e parede verdadeira na entrada.",Preco=0,Icone="cafe.png",Mundo="cafe.png",Visual="composto",Modelo="cafe",Oculto=false,SemParedes=false,BaseMaior=false,GiroY=0f,Categoria="Decoration",BaseTipo="GridObject",BaseCampo="",BaseValor="",Excluir=new string[]{},MundoAberta="",Comportamento=""},
   new ItemNovo{Id=910105,Nome="Cozinha/Café retangular",Descricao="Novo salão retangular 9x7, 4 assentos, acesso nativo; não altera a sala antiga.",Preco=0,Icone="cafe.png",Mundo="cafe.png",Visual="sala",Modelo="cafe",Oculto=false,SemParedes=false,BaseMaior=false,GiroY=0f,Categoria="Room",BaseTipo="Room",BaseCampo="",BaseValor="",Excluir=new string[]{},MundoAberta="",Comportamento=""},
   new ItemNovo{Id=910106,Nome="Cozinha/Café retangular interno",Descricao="Composto retangular 9x7, 4 assentos, acesso nativo, variante nova sem migrar salas antigas.",Preco=0,Icone="cafe.png",Mundo="cafe.png",Visual="composto",Modelo="cafe",Oculto=false,SemParedes=false,BaseMaior=false,GiroY=0f,Categoria="Decoration",BaseTipo="GridObject",BaseCampo="",BaseValor="",Excluir=new string[]{},MundoAberta="",Comportamento=""},
   new ItemNovo{Id=910012,Nome="Corredor das Portas",Descricao="Corredor das Portas, para acoplar um no outro. 14 portas já no lugar: quem entra por uma sai por outra, menos onde você puser uma porta do jogo.",Preco=50,Icone="doors_corridor.png",Mundo="doors_corridor.png",Visual="sala",Modelo="doors_corridor",Oculto=false,SemParedes=false,BaseMaior=false,GiroY=0f,Categoria="Room",BaseTipo="Room",BaseCampo="",BaseValor="",Excluir=new string[]{},MundoAberta="",Comportamento=""},
   new ItemNovo{Id=910013,Nome="Corredor de Casa",Descricao="Corredor de Casa, para acoplar um no outro. 2 portas já no lugar, que você pode trocar mas não apagar.",Preco=50,Icone="house_corridor_interior.png",Mundo="house_corridor_interior.png",Visual="sala",Modelo="house_corridor_interior",Oculto=false,SemParedes=false,BaseMaior=false,GiroY=0f,Categoria="Room",BaseTipo="Room",BaseCampo="",BaseValor="",Excluir=new string[]{},MundoAberta="",Comportamento=""},
   new ItemNovo{Id=910007,Nome="Corredor da Nave",Descricao="Corredor da Nave, para acoplar um no outro. 2 portas já no lugar, que você pode trocar mas não apagar.",Preco=50,Icone="sci_fi_spaceship_corridor.png",Mundo="sci_fi_spaceship_corridor.png",Visual="sala",Modelo="sci_fi_spaceship_corridor",Oculto=false,SemParedes=false,BaseMaior=false,GiroY=0f,Categoria="Room",BaseTipo="Room",BaseCampo="",BaseValor="",Excluir=new string[]{},MundoAberta="",Comportamento=""},
   new ItemNovo{Id=910008,Nome="Corredor de Hotel",Descricao="Corredor de Hotel, para acoplar um no outro. 6 portas já no lugar, que você pode trocar mas não apagar. Modelo de Helyx Silveira, licença CC-BY-4.0.",Preco=50,Icone="corridor_hotel.png",Mundo="corridor_hotel.png",Visual="sala",Modelo="corridor_hotel",Oculto=false,SemParedes=false,BaseMaior=false,GiroY=0f,Categoria="Room",BaseTipo="Room",BaseCampo="",BaseValor="",Excluir=new string[]{},MundoAberta="",Comportamento=""},
   new ItemNovo{Id=910009,Nome="Corredor Futurista 2019",Descricao="Corredor Futurista 2019, para acoplar um no outro. 2 portas já no lugar, que você pode trocar mas não apagar.",Preco=50,Icone="sci_fi_corridor_revisited_2019.png",Mundo="sci_fi_corridor_revisited_2019.png",Visual="sala",Modelo="sci_fi_corridor_revisited_2019",Oculto=false,SemParedes=false,BaseMaior=false,GiroY=0f,Categoria="Room",BaseTipo="Room",BaseCampo="",BaseValor="",Excluir=new string[]{},MundoAberta="",Comportamento=""},
   new ItemNovo{Id=910010,Nome="Corredor Futurista",Descricao="Corredor Futurista, para acoplar um no outro. 2 portas já no lugar, que você pode trocar mas não apagar.",Preco=50,Icone="sci_fi_corridor.png",Mundo="sci_fi_corridor.png",Visual="sala",Modelo="sci_fi_corridor",Oculto=false,SemParedes=false,BaseMaior=false,GiroY=0f,Categoria="Room",BaseTipo="Room",BaseCampo="",BaseValor="",Excluir=new string[]{},MundoAberta="",Comportamento=""},
   new ItemNovo{Id=910014,Nome="Pizzaria FNAF",Descricao="Cenario QA17 com entrada medida, portas nativas, teto removido, construcao condicionada a terreno legal. Valor inicial ajustavel.",Preco=2,Icone="qa17-hall.png",Mundo="qa17-hall.png",Visual="sala",Modelo="qa17-hall",Oculto=false,SemParedes=false,BaseMaior=false,GiroY=0f,Categoria="Room",BaseTipo="Room",BaseCampo="",BaseValor="",Excluir=new string[]{},MundoAberta="",Comportamento=""},
   new ItemNovo{Id=910015,Nome="Corredor classico - nivel 1",Descricao="Cenario QA17 com entrada medida, portas nativas, teto removido, construcao condicionada a terreno legal. Valor inicial ajustavel. Nivel 1, desbloqueado desde o inicio.",Preco=50,Icone="qa17-classico.png",Mundo="qa17-classico.png",Visual="sala",Modelo="qa17-classico",Oculto=false,SemParedes=false,BaseMaior=false,GiroY=0f,Categoria="Room",BaseTipo="Room",BaseCampo="",BaseValor="",Excluir=new string[]{},MundoAberta="",Comportamento=""},
   new ItemNovo{Id=910016,Nome="Corredor tecnologico",Descricao="Cenario QA17 com entrada medida, portas nativas, teto removido, construcao condicionada a terreno legal. Valor inicial ajustavel.",Preco=2,Icone="qa17-tecnologico.png",Mundo="qa17-tecnologico.png",Visual="sala",Modelo="qa17-tecnologico",Oculto=false,SemParedes=false,BaseMaior=false,GiroY=0f,Categoria="Room",BaseTipo="Room",BaseCampo="",BaseValor="",Excluir=new string[]{},MundoAberta="",Comportamento=""},
   new ItemNovo{Id=910017,Nome="Hospital",Descricao="Cenario QA17 com entrada medida, portas nativas, teto removido, construcao condicionada a terreno legal. Valor inicial ajustavel.",Preco=50,Icone="qa17-hospital.png",Mundo="qa17-hospital.png",Visual="sala",Modelo="qa17-hospital",Oculto=false,SemParedes=false,BaseMaior=false,GiroY=0f,Categoria="Room",BaseTipo="Room",BaseCampo="",BaseValor="",Excluir=new string[]{},MundoAberta="",Comportamento=""},
   new ItemNovo{Id=910018,Nome="Tunel sci-fi",Descricao="Cenario QA17 com entrada medida, portas nativas, teto removido, construcao condicionada a terreno legal. Valor inicial ajustavel.",Preco=50,Icone="qa17-tunel.png",Mundo="qa17-tunel.png",Visual="sala",Modelo="qa17-tunel",Oculto=false,SemParedes=false,BaseMaior=false,GiroY=0f,Categoria="Room",BaseTipo="Room",BaseCampo="",BaseValor="",Excluir=new string[]{},MundoAberta="",Comportamento=""},
   new ItemNovo{Id=910019,Nome="Corredor sci-fi compacto",Descricao="Cenario QA17 com entrada medida, portas nativas, teto removido, construcao condicionada a terreno legal. Valor inicial ajustavel.",Preco=50,Icone="qa17-compacto.png",Mundo="qa17-compacto.png",Visual="sala",Modelo="qa17-compacto",Oculto=false,SemParedes=false,BaseMaior=false,GiroY=0f,Categoria="Room",BaseTipo="Room",BaseCampo="",BaseValor="",Excluir=new string[]{},MundoAberta="",Comportamento=""}
 }.Concat(Q44Modules.Items()).ToArray();
 /* item aposentado (Oculto): existe para o jogo salvo antigo abrir, mas saiu da loja */
 public static ItemNovo[] NaLoja { get { return Lista.Where(i=>!i.Oculto).Concat(PorId.TryGetValue(Q19Rules.Fonte,out var fonte)?new[]{fonte}:Array.Empty<ItemNovo>()).ToArray(); } }
 public static readonly Dictionary<int,ItemNovo> PorId = new Dictionary<int,ItemNovo>();
 public static readonly List<GridObject> Criados = new List<GridObject>();
 static GameObject guarda; public static Transform Guarda { get { return guarda.transform; } }
 /* objeto de apoio (porta que já vem no cômodo, descanso): o save encontra, mas não aparece na loja */
 public static void Publicar(GridObject g,int id){ if(GridObjects.byID.ContainsKey(id)){ Plugin.Log.LogError("RIP: conflito no ID "+id); return; } GridObjects.all.Add(g); if(GridObjects.baseContent!=null&&!GridObjects.baseContent.Contains(g)) GridObjects.baseContent.Add(g); if(GridObjects.availableContent!=null&&!GridObjects.availableContent.Contains(g)) GridObjects.availableContent.Add(g); GridObjects.byID.Add(id,g); }
 public static Texture2D Textura(string arq){
  var p=Path.Combine(Plugin.Pasta,arq);
  if(!File.Exists(p)){ Plugin.Log.LogWarning("RIP: imagem ausente "+p); return null; }
  var t=new Texture2D(2,2,TextureFormat.RGBA32,false); ImageConversion.LoadImage(t,File.ReadAllBytes(p));
  t.filterMode=FilterMode.Point; t.wrapMode=TextureWrapMode.Clamp; return t;
 }
 static GridObject Base(ItemNovo it){
  if(it.Visual=="carta-porta"&&it.BaseTipo=="Door"){ var pn=Salas.PortaNormal(); if(pn!=null) return pn; }
  GridObject maior=null; int maiorArea=-1; bool barato=it.Visual=="sala"||it.Visual=="composto"; int melhor=int.MaxValue;
  foreach(var g in GridObjects.all){
   if(g==null||g.info==null||PorId.ContainsKey(g.info.id)) continue;
   if(it.Visual=="composto"){ if(g.GetComponent<Campfire>()==null||g.placementType!=GridObject.PlacementType.InRoom||Salas.Ocultos.ContainsKey(g.info.id)||Itens.PorId.ContainsKey(g.info.id)) continue; }else if(g.GetType().Name!=it.BaseTipo) continue;
   if(it.Visual!="composto"&&g.info.category.ToString()!=it.Categoria) continue;
   var tr=Traverse.Create(g);
   if(it.BaseCampo.Length>0){ var v=tr.Field(it.BaseCampo).GetValue(); if(v==null||v.ToString()!=it.BaseValor) continue; }
   if(it.Excluir.Any(c=>tr.Field(c).GetValue() is bool b && b)) continue;
   if(barato){ int nota=(g.info.unlocked?0:1000000)+g.info.price; if(nota<melhor){ melhor=nota; maior=g; } continue; }
   if(it.BaseMaior){ var sz=tr.Field("size").GetValue<Vector2Int>(); int area=sz.x*sz.y; if(maior==null||area>maiorArea){ maior=g; maiorArea=area; } continue; }
   return g;
  }
  return maior;
 }
 public static void Registrar(){
  if(Criados.Count>0||GridObjects.all==null||GridObjects.all.Count==0) return;
  if(GridObjects.byID==null) return;
  var ids=new HashSet<int>();
  foreach(var item in Lista){
   if(!ids.Add(item.Id)||GridObjects.byID.ContainsKey(item.Id)||GridObjects.all.Any(existing=>existing!=null&&existing.info!=null&&existing.info.id==item.Id)){
    Plugin.Log.LogError("RIP: conflito no ID "+item.Id+". Nenhum item adicionado.");
    return;
   }
  }
  guarda=new GameObject("RIP_ItensNovos"); guarda.SetActive(false); UnityEngine.Object.DontDestroyOnLoad(guarda);
  foreach(var it in Lista) Seguro.Rodar("criar "+it.Nome,()=>Criar(it));
  if(Q19Catalog.Ready()&&!GridObjects.byID.ContainsKey(Q19Rules.Fonte)&&!GridObjects.all.Any(x=>x!=null&&x.info!=null&&x.info.id==Q19Rules.Fonte)){var extra=Q19Catalog.Machine();Seguro.Rodar("criar "+extra.Nome,()=>Criar(extra));}
 }
 static void Criar(ItemNovo it){
   var b=Base(it);
   if(b==null){ Plugin.Log.LogError("RIP: não achei objeto-base "+it.BaseTipo+" para "+it.Nome); return; }
   var go=UnityEngine.Object.Instantiate(b.gameObject,guarda.transform); go.name="RIP_"+it.Id;
   var g=go.GetComponent<GridObject>();
   if(g==null||g.info==null||object.ReferenceEquals(g.info,b.info)){
    UnityEngine.Object.Destroy(go);
    Plugin.Log.LogError("RIP: dados não isolados para "+it.Nome);
    return;
   }
   g.info.id=it.Id; g.info.price=it.Preco; g.info.unlocked=true; g.info.unlockedByDLC=null;
   var tx=it.Id==Q19Rules.Fonte?Q19Catalog.Icon(it.Id):Textura(it.Icone); if(tx!=null) g.info.icon=Sprite.Create(tx,new Rect(0,0,tx.width,tx.height),new Vector2(0.5f,0.5f),tx.width);
   /* cenário maior que o objeto-base: muda quantos quadrados ocupa e a colisão junto */
   if(it.Largura>0){ var ft=Traverse.Create(g).Field("size"); if(ft.FieldExists()){ var s0=ft.GetValue<Vector2Int>(); it.Fator=Mathf.Max(it.Largura,it.Fundo)/(float)Mathf.Max(1,Mathf.Max(s0.x,s0.y)); ft.SetValue(new Vector2Int(it.Largura,it.Fundo)); foreach(var bc in go.GetComponentsInChildren<BoxCollider>(true)){ bc.size=Vector3.Scale(bc.size,new Vector3(it.Fator,1f,it.Fator)); bc.center=Vector3.Scale(bc.center,new Vector3(it.Fator,1f,it.Fator)); } } }
   try{ Visuais.Aplicar(go,it); }catch(Exception e){ Plugin.Log.LogWarning("RIP: visual de "+it.Nome+" falhou: "+e.Message); }
   GridObjects.all.Add(g); if(GridObjects.baseContent!=null&&!GridObjects.baseContent.Contains(g)) GridObjects.baseContent.Add(g); if(GridObjects.availableContent!=null&&!GridObjects.availableContent.Contains(g)) GridObjects.availableContent.Add(g); GridObjects.byID.Add(it.Id,g); PorId.Add(it.Id,it); if(it.Oculto){ g.placeable=false; return; } Criados.Add(g);
   Plugin.Log.LogInfo("RIP: criado "+it.Nome+" (id "+it.Id+", preço "+it.Preco+") a partir de "+b.name);
 }
 public static void Liberar(PlayerResearch p){
  Registrar(); if(p==null||p.unlockedGridObjects==null) return;
  foreach(var g in Criados){ if(!p.unlockedGridObjects.Contains(g)) p.unlockedGridObjects.Add(g); if(p.unlockedGridObjectIDs!=null&&!p.unlockedGridObjectIDs.Contains(g.info.id)) p.unlockedGridObjectIDs.Add(g.info.id); }
 }
}

[HarmonyPatch(typeof(GridObjects),"Load")] static class P_Banco{ static void Postfix(){ Seguro.Rodar("registrar itens",()=>Itens.Registrar()); } }
[HarmonyPatch(typeof(Info),"get_name")] static class P_Nome{ static void Postfix(Info __instance, ref string __result){ ItemNovo it; if(__instance!=null&&Itens.PorId.TryGetValue(__instance.id,out it)) __result=it.Nome; } }
[HarmonyPatch(typeof(Info),"get_description")] static class P_Desc{ static void Postfix(Info __instance, ref string __result){ ItemNovo it; if(__instance!=null&&Itens.PorId.TryGetValue(__instance.id,out it)) __result=it.Descricao; } }
[HarmonyPatch(typeof(PlayerResearch),"CheckUnlockedGridObjects")] static class P_Libera0{ static void Postfix(PlayerResearch __instance){ Seguro.Rodar("liberar itens",()=>Itens.Liberar(__instance)); } }
[HarmonyPatch(typeof(PlayerResearch),"Load")] static class P_Libera1{ static void Postfix(PlayerResearch __instance){ Seguro.Rodar("liberar itens",()=>Itens.Liberar(__instance)); } }
[HarmonyPatch(typeof(PlayerResearch),"Init")] static class P_Libera2{ static void Postfix(PlayerResearch __instance){ Seguro.Rodar("liberar itens",()=>Itens.Liberar(__instance)); } }
/* itens com comportamento próprio: o disparo original (Trap.OnTriggerEnter) não roda para eles */
[HarmonyPatch(typeof(Trap),"OnTriggerEnter")] static class P_Disparo0{ static bool Prefix(Trap __instance){ ItemNovo it; return !(__instance!=null&&__instance.info!=null&&Itens.PorId.TryGetValue(__instance.info.id,out it)&&it.Comportamento.Length>0); } }
[HarmonyPatch(typeof(BuildMenu),"Start")] static class P_Menu{ static void Postfix(BuildMenu __instance){ Seguro.Rodar("menu de construir",()=>Por(__instance)); } static void Por(BuildMenu __instance){ Itens.Registrar(); var l=Traverse.Create(__instance).Field("allGridObjects").GetValue<List<GridObject>>(); if(l==null) return; bool mudou=false; foreach(var g in Itens.Criados) if(!l.Contains(g)){ l.Add(g); mudou=true; } if(mudou) Plugin.Log.LogInfo("RIP: itens novos no menu de construir"); } }

/* Visual no mundo: placa pixel art feita com o MATERIAL do próprio objeto (shader do jogo, sem tela rosa). */
public static class Visuais {
 public static void Aplicar(GameObject go, ItemNovo it){
  if(it.Visual=="nenhum") return;
  if(it.Visual=="modelo3d"){ Modelos.AplicarItem(go,it); return; }
  if(it.Visual=="sala"){ Salas.Aplicar(go,it); return; }
  if(it.Visual=="composto"){ CompostoRip.Aplicar(go,it); return; }
  var tx=Itens.Textura(it.Mundo); if(tx==null) return;
  var rend=go.GetComponentsInChildren<MeshRenderer>(true).FirstOrDefault(r=>r.sharedMaterial!=null);
  var b=Limites(go);
  var placa=Placa(go,rend,tx,"RIP_Placa");
  float lado=Mathf.Max(b.size.x,b.size.z,0.6f);
  if(it.Visual=="caveira-tochas"){
   placa.transform.localScale=Vector3.one*lado*1.6f;
   placa.transform.localPosition=new Vector3(b.center.x,b.max.y+lado*0.8f,b.center.z);
   placa.AddComponent<Olhar>();
   foreach(var lx in new[]{-0.55f,0.55f}){
    var l=new GameObject("RIP_Tocha"); l.transform.SetParent(placa.transform,false); l.transform.localPosition=new Vector3(lx,0.1f,-0.1f);
    var luz=l.AddComponent<Light>(); luz.type=LightType.Point; luz.color=new Color(1f,0.55f,0.15f); luz.range=lado*3f; luz.intensity=2.2f;
    l.AddComponent<Chama>().luz=luz;
   }
  } else if(it.Visual=="caveira-boca"){
   placa.transform.localScale=Vector3.one*lado*1.8f;
   placa.transform.localPosition=new Vector3(b.center.x,b.max.y+lado*0.9f,b.center.z);
   var olhar=placa.AddComponent<Olhar>();
   var luzes=new List<Light>();
   foreach(var lx in new[]{-0.2f,0.2f}){
    var l=new GameObject("RIP_OlhoEmChamas"); l.transform.SetParent(placa.transform,false); l.transform.localPosition=new Vector3(lx,0.1f,-0.15f);
    var luz=l.AddComponent<Light>(); luz.type=LightType.Point; luz.color=new Color(1f,0.42f,0.06f); luz.range=lado*2.5f; luz.intensity=2.5f;
    l.AddComponent<Chama>().luz=luz; luzes.Add(luz);
   }
   if(it.Comportamento=="morder-se-demorar"){
    var m=go.AddComponent<Mandibula>();
    m.tempoLimite=it.TempoLimite; m.recarga=it.Recarga; m.tagAlvo=it.Tag; m.alcance=Mathf.Max(b.size.x,b.size.z,0.8f)*0.5f+0.35f; m.placa=placa.transform; m.olhar=olhar; m.olhos=luzes.ToArray();
    m.mat=placa.GetComponent<MeshRenderer>().sharedMaterial; m.fechada=tx; m.aberta=Itens.Textura(it.MundoAberta);
    var basico=go.GetComponent<Trap>(); m.dano=(basico!=null?basico.damage:10)*it.MultDano;
   }
  } else if(it.Visual=="carta-porta"){
   var porta=go.GetComponent(it.BaseTipo); CartaCobre.Vestir(go,porta,rend,tx);
  }
 }
 public static GameObject Placa(GameObject pai, Renderer modelo, Texture2D tx, string nome){
  var q=GameObject.CreatePrimitive(PrimitiveType.Quad); q.name=nome; q.layer=pai.layer;
  var col=q.GetComponent<Collider>(); if(col!=null) UnityEngine.Object.DestroyImmediate(col);
  q.transform.SetParent(pai.transform,false);
  var r=q.GetComponent<MeshRenderer>();
  var mat=modelo!=null?new Material(modelo.sharedMaterial):r.sharedMaterial;
  if(mat.HasProperty("_BaseMap")) mat.SetTexture("_BaseMap",tx);
  if(mat.HasProperty("_MainTex")) mat.SetTexture("_MainTex",tx);
  if(mat.HasProperty("_BaseColor")) mat.SetColor("_BaseColor",Color.white);
  if(mat.HasProperty("_Color")) mat.SetColor("_Color",Color.white);
  if(mat.HasProperty("_EmissionColor")){ mat.EnableKeyword("_EMISSION"); mat.SetTexture("_EmissionMap",tx); mat.SetColor("_EmissionColor",new Color(0.35f,0.35f,0.35f)); }
  if(mat.HasProperty("_Cutoff")){ mat.SetFloat("_AlphaClip",1f); mat.SetFloat("_Cutoff",0.5f); mat.EnableKeyword("_ALPHATEST_ON"); }
  if(mat.HasProperty("_Cull")) mat.SetFloat("_Cull",0f); /* visível dos dois lados */
  r.sharedMaterial=mat; r.shadowCastingMode=UnityEngine.Rendering.ShadowCastingMode.Off;
  return q;
 }
 static Bounds Limites(GameObject go){
  var inv=go.transform.worldToLocalMatrix; bool tem=false; var bb=new Bounds(Vector3.zero,Vector3.one);
  foreach(var mf in go.GetComponentsInChildren<MeshFilter>(true)){
   if(mf.sharedMesh==null||mf.name.StartsWith("RIP_")) continue;
   var m=inv*mf.transform.localToWorldMatrix; var lb=mf.sharedMesh.bounds;
   foreach(var s in new[]{-1,1}) foreach(var t in new[]{-1,1}) foreach(var u in new[]{-1,1}){
    var p=m.MultiplyPoint3x4(lb.center+Vector3.Scale(lb.extents,new Vector3(s,t,u)));
    if(!tem){ bb=new Bounds(p,Vector3.zero); tem=true; } else bb.Encapsulate(p);
   }
  }
  return bb;
 }
}
public class Olhar : MonoBehaviour { void LateUpdate(){ var c=Camera.main; if(c!=null) transform.rotation=Quaternion.LookRotation(transform.position-c.transform.position); } }
/* Caveirona: abre a boca e encara quem chega; quem demora mais que tempoLimite leva a mordida (boca fecha + dano). */
public class Mandibula : MonoBehaviour {
 public float tempoLimite=2.5f, recarga=3f, dano=30f; public string tagAlvo="Hero";
 public Texture2D aberta, fechada; public Material mat; public Transform placa; public Olhar olhar; public Light[] olhos;
 /* RIP-PRESENCA-v1: quem está em cima é medido pela posição (4× por segundo), não pelos eventos de colisão:
    o guerreiro anda com o próprio navegador do jogo e entra/sai do gatilho a toda hora, o que zerava o relógio da mordida. */
 readonly Dictionary<Hero,float> dentro=new Dictionary<Hero,float>(), visto=new Dictionary<Hero,float>();
 public float alcance=0.85f; const float Tolerancia=0.6f;
 static Hero[] todos=new Hero[0]; static float lidoEm=-1f; float olharEm;
 static Hero[] Todos(){ if(Time.unscaledTime-lidoEm>0.2f||Time.unscaledTime<lidoEm){ lidoEm=Time.unscaledTime; todos=UnityEngine.Object.FindObjectsOfType<Hero>(); } return todos; }
 float pronto; bool aberto;
 bool Construida(){ var g=GetComponent<GridObject>(); if(g==null) return false; var v=Traverse.Create(g).Property("isBuilt").GetValue(); return v is bool b && b; }
 void Start(){ var r=placa!=null?placa.GetComponent<MeshRenderer>():null; if(r!=null) mat=r.material; /* material próprio desta cópia */ Trocar(fechada); aberto=false; }
 bool EmCima(Hero h){ if(h==null||!h.isAlive||!h.gameObject.activeInHierarchy) return false; var d=h.transform.position-transform.position; return Mathf.Abs(d.x)<=alcance&&Mathf.Abs(d.z)<=alcance&&Mathf.Abs(d.y)<=2f; }
 void Medir(){
  if(Time.unscaledTime<olharEm) return; olharEm=Time.unscaledTime+0.2f; if(!Construida()){ dentro.Clear(); visto.Clear(); return; }
  foreach(var h in Todos()) if(EmCima(h)){ visto[h]=Time.time; if(!dentro.ContainsKey(h)) dentro[h]=Time.time; }
  foreach(var k in dentro.Keys.Where(k=>k==null||!k.isAlive||!visto.ContainsKey(k)||Time.time-visto[k]>Tolerancia).ToList()){ dentro.Remove(k); visto.Remove(k); }
 }
 void Update(){
  Medir();
  if(dentro.Count==0){ if(aberto) Fechar(); if(olhar!=null&&!olhar.enabled) olhar.enabled=true; return; }
  var alvo=dentro.Keys.FirstOrDefault(k=>k!=null); if(alvo==null) return;
  if(placa!=null){ if(olhar!=null) olhar.enabled=false; var d=placa.position-alvo.transform.position; d.y=0; if(d.sqrMagnitude>0.001f) placa.rotation=Quaternion.Slerp(placa.rotation,Quaternion.LookRotation(d),Time.deltaTime*6f); }
  if(Time.time<pronto) return;
  var lentos=dentro.Where(kv=>kv.Key!=null&&Time.time-kv.Value>=tempoLimite).Select(kv=>kv.Key).ToList();
  if(lentos.Count==0){ Abrir(); return; }
  Fechar(); pronto=Time.time+recarga;
  foreach(var h in lentos){
   if(h.isAlive){ h.TakeDamage(dano,null,false); Plugin.Log.LogInfo("RIP: Caveirona mordeu "+h.name+" ("+dano+")"); }
   dentro[h]=Time.time+recarga;
  }
  StartCoroutine(Brilho()); StartCoroutine(Reabrir());
 }
 System.Collections.IEnumerator Brilho(){ var a=olhos.Select(l=>l!=null?l.range:0f).ToArray(); foreach(var l in olhos) if(l!=null) l.range*=1.8f; yield return new WaitForSeconds(0.5f); for(int i=0;i<olhos.Length;i++) if(olhos[i]!=null) olhos[i].range=a[i]; }
 System.Collections.IEnumerator Reabrir(){ yield return new WaitForSeconds(0.7f); if(dentro.Count>0) Abrir(); }
 void Abrir(){ if(aberto) return; aberto=true; Trocar(aberta); }
 void Fechar(){ aberto=false; Trocar(fechada); }
 void Trocar(Texture2D t){ if(mat==null||t==null) return; foreach(var p in new[]{"_BaseMap","_MainTex","_EmissionMap"}) if(mat.HasProperty(p)) mat.SetTexture(p,t); }
}
/* a carta veste a folha da porta normal do jogo: cobre os dois lados inteiros e abre junto com ela */
public class CartaCobre : MonoBehaviour {
 public Transform[] cartas; public Bounds folha; public bool larguraX=true;
 public static void Vestir(GameObject go,Component porta,Renderer tinta,Texture2D tx){
  var c=go.AddComponent<CartaCobre>(); var velha=go.transform.Find("RIP_Placa"); if(velha!=null) UnityEngine.Object.DestroyImmediate(velha.gameObject);
  var partes=new List<KeyValuePair<Transform,Bounds>>(); var hs=porta!=null?Traverse.Create(porta).Field("hinges").GetValue() as System.Collections.IEnumerable:null;
  if(hs!=null) foreach(var h in hs){ var t=Traverse.Create(h).Field("modelToMove").GetValue<Transform>(); if(t==null) continue; bool tem=false; var b=new Bounds(); var inv=go.transform.worldToLocalMatrix; foreach(var mf in t.GetComponentsInChildren<MeshFilter>(true)){ if(mf.sharedMesh==null||mf.GetComponent<MeshRenderer>()==null) continue; var m=inv*mf.transform.localToWorldMatrix; var lb=mf.sharedMesh.bounds; foreach(var x in new[]{-1,1}) foreach(var y in new[]{-1,1}) foreach(var z in new[]{-1,1}){ var p=m.MultiplyPoint3x4(lb.center+Vector3.Scale(lb.extents,new Vector3(x,y,z))); if(!tem){ b=new Bounds(p,Vector3.zero); tem=true; } else b.Encapsulate(p); } } if(tem) partes.Add(new KeyValuePair<Transform,Bounds>(t,b)); }
  if(partes.Count==0) return; var tudo=partes[0].Value; foreach(var p in partes) tudo.Encapsulate(p.Value); c.folha=tudo; c.larguraX=tudo.size.x>=tudo.size.z; var l=new List<Transform>(); float L0=c.larguraX?tudo.min.x:tudo.min.z, LT=c.larguraX?tudo.size.x:tudo.size.z;
  foreach(var p in partes) foreach(var lado in new[]{-1,1}){ var b=p.Value; var q=Visuais.Placa(go,tinta,tx,"RIP_Carta"); float larg=c.larguraX?b.size.x:b.size.z, prof=(c.larguraX?b.extents.z:b.extents.x)+0.015f; q.transform.localScale=new Vector3(larg,b.size.y,1); q.transform.localPosition=b.center+(c.larguraX?new Vector3(0,0,lado*prof):new Vector3(lado*prof,0,0)); q.transform.localRotation=Quaternion.LookRotation(c.larguraX?new Vector3(0,0,-lado):new Vector3(-lado,0,0));
   /* porta de duas folhas: cada uma leva a sua metade da carta */
   float u0=((c.larguraX?b.min.x:b.min.z)-L0)/LT,u1=((c.larguraX?b.max.x:b.max.z)-L0)/LT; bool vira=Vector3.Dot(q.transform.localRotation*Vector3.right,c.larguraX?Vector3.right:Vector3.forward)<0; if(vira){ float a=1-u1; u1=1-u0; u0=a; } var me=UnityEngine.Object.Instantiate(q.GetComponent<MeshFilter>().sharedMesh); var uv=me.uv; for(int i=0;i<uv.Length;i++) uv[i]=new Vector2(Mathf.Lerp(u0,u1,uv[i].x),uv[i].y); me.uv=uv; q.GetComponent<MeshFilter>().sharedMesh=me;
   q.transform.SetParent(p.Key,true); l.Add(q.transform); }
  c.cartas=l.ToArray();
 }
 /* quanto da folha está coberto por carta, de frente ou de trás (0 a 1) */
 public float Cobertura(bool frente){ float area=0; var inv=transform.worldToLocalMatrix; foreach(var q in cartas){ var c=inv.MultiplyPoint3x4(q.position); if(((larguraX?c.z-folha.center.z:c.x-folha.center.x)>0)!=frente) continue; var x=inv.MultiplyVector(q.TransformVector(Vector3.right)).magnitude; var y=inv.MultiplyVector(q.TransformVector(Vector3.up)).magnitude; area+=x*y; } return area/Mathf.Max(1e-4f,(larguraX?folha.size.x:folha.size.z)*folha.size.y); }
}
public class Chama : MonoBehaviour { public Light luz; float b0; void Start(){ b0=luz!=null?luz.intensity:1f; } void Update(){ if(luz!=null) luz.intensity=b0*(0.7f+0.3f*Mathf.PerlinNoise(Time.time*7f,transform.position.x*3f)); } }
}

