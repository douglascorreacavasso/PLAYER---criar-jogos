// Gerado pelo RIP (core/mod-unity-arena.js). Só entra em ação quando o RIP abre o jogo com -ripArena <pasta>.
using System; using System.Collections; using System.Collections.Generic; using System.IO; using System.Linq; using System.Reflection;
using BepInEx; using HarmonyLib; using UnityEngine; using Newtonsoft.Json.Linq;

namespace RipMod {
using GridObjects = Pooling.GridObjects;
/* Saves da cópia ficam na pasta da cópia: um save com itens do mod trava o jogo original (que não conhece os ids). */
public static class SavesIsolados {
 public static string Pasta;
 public static void Ligar(Harmony h){
  var t=AccessTools.TypeByName("LHSaveLoadManager"); var m=t!=null?AccessTools.PropertyGetter(t,"savesPath"):null; if(m==null) return;
  var raiz=Path.GetFullPath(Path.Combine(Application.dataPath,".."));
  if(Arena.Ativa) Pasta=Path.Combine(Arena.Pasta,"saves");
  else {
   Pasta=Path.Combine(raiz,"RIP_saves");
   if(!Directory.Exists(Pasta)){ Directory.CreateDirectory(Pasta); var o=Path.Combine(Application.persistentDataPath,"saves"); if(Directory.Exists(o)) foreach(var f in Directory.GetFiles(o)) File.Copy(f,Path.Combine(Pasta,Path.GetFileName(f)),false); }
  }
  Directory.CreateDirectory(Pasta);
  h.Patch(m,new HarmonyMethod(typeof(SavesIsolados),"Trocar"));
  Plugin.Log.LogInfo("RIP: saves da cópia em "+Pasta);
 }
 static bool Trocar(ref string __result){ __result=Pasta; return false; }
}

// Pure policy, also compiled by the standalone unit test.
public sealed class BarreiraArena {
 public string Causa {get;private set;}
 public bool Bloqueada {get{return Causa!=null;}}
 public void Bloquear(string causa){if(!Bloqueada)Causa=string.IsNullOrWhiteSpace(causa)?"contexto inseguro":causa;}
 public bool Quiescencia(int ativos,int callbacks,string fonte){if(ativos<0||callbacks<0){Bloquear(fonte+": estado desconhecido");return false;}if(ativos>0||callbacks>0)Bloquear(fonte+": "+ativos+" atores ativos; "+callbacks+" callbacks pendentes");return !Bloqueada;}
 public bool Tentar<T>(System.Func<T> criar,out T corpo){if(Bloqueada){corpo=default(T);return false;}corpo=criar();return true;}
}
public class Arena : MonoBehaviour {
 static string _p; static bool _l;
 public static string Pasta { get { if(!_l){ _l=true; var a=Environment.GetCommandLineArgs(); int i=Array.IndexOf(a,"-ripArena"); if(i>=0&&i+1<a.Length) _p=a[i+1]; } return _p; } }
 public static bool Ativa { get { return !string.IsNullOrEmpty(Pasta); } }
 public static bool SomenteComportamento { get { return Ativa&&Environment.GetCommandLineArgs().Contains("-ripComportamento"); } }
 public static bool SomenteConstrucao { get { return Ativa&&Environment.GetCommandLineArgs().Contains("-ripConstrucao"); } }
 readonly BarreiraArena barreira=new BarreiraArena(); readonly JArray bloqueadas=new JArray();
 readonly JArray provas=new JArray(), erros=new JArray(), fotos=new JArray(), notas=new JArray(); string etapa="início"; bool falhaFatal; float t0;
 readonly HashSet<string> vistos=new HashSet<string>(); Room sala; readonly Dictionary<int,GridObject> feitos=new Dictionary<int,GridObject>(); Dictionary<int,int> posses;

 public static void Ligar(){ Directory.CreateDirectory(Pasta); var g=new GameObject("RIP_Arena"); g.hideFlags=HideFlags.HideAndDontSave; DontDestroyOnLoad(g); g.AddComponent<Arena>(); }
 void Awake(){ t0=Time.realtimeSinceStartup; Application.runInBackground=true; Application.targetFrameRate=60; QualitySettings.vSyncCount=0; Application.logMessageReceived+=Ouvir; Gravar(false); }
 void Start(){ StartCoroutine(Tudo()); }
 void Ouvir(string msg,string pilha,LogType tipo){
  if(tipo!=LogType.Exception&&tipo!=LogType.Assert&&!(tipo==LogType.Error&&msg.Contains("RIP"))) return;
  var k=msg+"|"+(pilha??"").Split('\n')[0]; if(!vistos.Add(k)||erros.Count>60) return;
  erros.Add(new JObject{["etapa"]=etapa,["msg"]=msg,["pilha"]=(pilha??"").Trim(),["doMod"]=(pilha??"").Contains("RipMod")||msg.Contains("RIP")}); if(tipo==LogType.Exception&&(pilha??"").Contains("<Explore>b__2"))Bloquear("exceção nativa Explore: contexto assíncrono não íntegro"); Gravar(false);
 }
 /* provas que outros arquivos do mod acrescentam (cômodos, modos...) */
 public class Extra { public string Nome; public float Limite; public Func<Arena,IEnumerator> Corpo; }
 public static readonly List<Extra> Antes=new List<Extra>(), Final=new List<Extra>(); public int Extras; public void Feito(int id,GridObject g){ feitos[id]=g; } public GridObject NaSala(GridObject g){ return PorNaSala(g); }
 public bool Quiescencia(int ativos,int callbacks,string fonte){bool ok=barreira.Quiescencia(ativos,callbacks,fonte);if(!ok)Gravar(false);return ok;}
 public void Bloquear(string causa){barreira.Bloquear(causa);Gravar(false);}
 void Bloqueada(string nome){bloqueadas.Add(new JObject{["etapa"]=nome,["status"]="BLOQUEADO",["causa"]=barreira.Causa});Plugin.Log.LogWarning("ARENA BLOQUEADO "+nome+" — "+barreira.Causa);Gravar(false);}
 public void Prova(bool ok,string nome,string det){ provas.Add(new JObject{["etapa"]=etapa,["nome"]=nome,["ok"]=ok,["detalhe"]=det}); Plugin.Log.LogInfo("ARENA "+(ok?"OK ":"FALHOU ")+nome+" · "+det); Gravar(false); }
 public void Nota(string s){ notas.Add(s); Plugin.Log.LogInfo("ARENA nota · "+s); }
 void Gravar(bool fim){
  try{ var o=new JObject{["schema"]="rip-arena/1",["fim"]=fim,["etapa"]=etapa,["segundos"]=Time.realtimeSinceStartup-t0,["provas"]=provas,["erros"]=erros,["fotos"]=fotos,["notas"]=notas,["bloqueadas"]=bloqueadas,["causaBloqueio"]=barreira.Causa};
   var f=Path.Combine(Pasta,"arena-relatorio.json"); File.WriteAllText(f+".tmp",o.ToString()); if(File.Exists(f)) File.Delete(f); File.Move(f+".tmp",f); }catch{}
 }
 IEnumerator Etapa(string nome,Func<IEnumerator> criar,float limite){
  etapa=nome; IEnumerator corpo; if(!barreira.Tentar(criar,out corpo)){Bloqueada(nome);yield break;} Gravar(false); float ini=Time.realtimeSinceStartup;
  while(true){ if(barreira.Bloqueada)yield break; bool tem; try{ tem=corpo.MoveNext(); }catch(Exception e){ erros.Add(new JObject{["etapa"]=nome,["msg"]=e.GetType().Name+": "+e.Message,["pilha"]=e.StackTrace,["doMod"]=true}); Prova(false,nome,"quebrou: "+e.GetType().Name+": "+e.Message); Bloquear(nome+": exceção"); yield break; }
   if(!tem||barreira.Bloqueada) yield break;
   if(Time.realtimeSinceStartup-ini>limite){ Prova(false,nome,"passou de "+limite+" s sem terminar"); Bloquear(nome+": timeout"); yield break; }
   yield return corpo.Current; }
 }
 static bool EmJogo { get { return GameManager.state.ToString()=="IN_GAME"&&Game.Instance!=null&&Player.Instance!=null; } }
 public static object Pausa(float s){ return new WaitForSecondsRealtime(s); }

 IEnumerator Tudo(){
  yield return Etapa("menu principal",()=>Menu(),90); if(falhaFatal||GameManager.state.ToString()!="MAIN_MENU"){ if(!provas.Any(p=>(string)p["nome"]=="menu principal"&&!(bool)p["ok"])) Prova(false,"menu principal","o jogo não chegou ao menu"); yield return Fim(); yield break; }
  if(Environment.GetCommandLineArgs().Contains("-ripQA42PhotoReload")){yield return Etapa("QA42 isolated synthetic reload visual only",()=>Q42VisualReload.Run(this),120);yield return Fim();yield break;}
  yield return Etapa("jogo novo",()=>Novo(),90); if(!EmJogo){ Prova(false,"jogo novo","a partida não começou"); yield return Fim(); yield break; }
  var args=Environment.GetCommandLineArgs();int xi=Array.IndexOf(args,"-ripSeed"),seed=0;if(xi>=0&&xi+1<args.Length&&int.TryParse(args[xi+1],out seed)){UnityEngine.Random.InitState(seed);Prova(true,"seed QA",seed.ToString());}
  Prova(P_ExploreNulo.Pronto,"guard Explore compatível","padrão IL validado="+P_ExploreNulo.Pronto);if(!P_ExploreNulo.Pronto)Bloquear("guard Explore incompatível; código nativo não alterado");
  if(Environment.GetCommandLineArgs().Contains("-ripQA31Hotel")||Environment.GetCommandLineArgs().Contains("-ripQA37Hotel")){yield return Etapa("QA31 historical hotel geometry diagnostic",()=>Q31Hotel.Run(this),100);yield return Fim();yield break;}
  if(Environment.GetCommandLineArgs().Contains("-ripQA30Hotel")){yield return Etapa("QA30 hotel native slot diagnostics",()=>Q30Hotel.Run(this),100);yield return Fim();yield break;}
  if(args.Contains("-ripQA44Hall")||args.Contains("-ripQA44Tech")||args.Contains("-ripQA44Modules")||args.Contains("-ripQA44Hall200")||args.Contains("-ripQA44HallConnector")||args.Contains("-ripQA44LastModule")||args.Contains("-ripQA44Modules200")){yield return Etapa("QA44 full and modular room fixtures",()=>Q44Rooms.Run(this),170);yield return Fim();yield break;}
  if(args.Contains("-ripQA44Regression")){yield return Etapa("QA44 prior room regression",()=>Q39Rooms.Run(this),180);yield return Fim();yield break;}
  if(args.Contains("-ripQA44Persist")){yield return Etapa("QA44 native save and reload",()=>Q44Persistence.Run(this),180);yield return Fim();yield break;}
  if(args.Contains("-ripQA44Test")){yield return Etapa("QA44 expansion/native research",()=>Q44NativeTest.Run(this),150);yield return Fim();yield break;}
  if(args.Contains("-ripQA44Probe")){yield return Etapa("QA44 native inspection",()=>Q44Probe.Run(this),100);yield return Fim();yield break;}
  if(args.Contains("-ripQA43Composite106")){yield return Etapa("QA43 single composite native ray",()=>Q43Visual.Run(this),175);yield return Fim();yield break;}
  if(args.Contains("-ripQA41Basic")){yield return Etapa("QA41 basic objects visual only",()=>QA41Basic(),120);yield return Fim();yield break;}
  if(args.Contains("-ripQA41RoomsA")||args.Contains("-ripQA41RoomsB")||args.Contains("-ripQA41Composites")){yield return Etapa("QA41 focused visual rooms",()=>Q41Visual.Run(this),190);yield return Fim();yield break;}
  if(args.Contains("-ripQA40Visual")){yield return Etapa("QA40 single offscreen visual proof",()=>Q40Visual.Run(this),100);yield return Fim();yield break;}
  if(args.Contains("-ripQA39DeleteAll")||args.Contains("-ripQA39CatalogClassic")){yield return Etapa("QA39 native isolated room fixtures",()=>Q39Rooms.Run(this),150);yield return Fim();yield break;}
  if(args.Contains("-ripQA38Preview")){yield return Etapa("QA38 seven historical rooms native ray",()=>Q38Preview.Run(this),130);yield return Fim();yield break;}
  if(Environment.GetCommandLineArgs().Contains("-ripQA29Preview")){yield return Etapa("QA29 authored highlight correction gate",()=>Q29Preview.Run(this),100);yield return Fim();yield break;}
  if(Environment.GetCommandLineArgs().Contains("-ripQA28Preview")){yield return Etapa("QA28 native cursor and highlight diagnostic",()=>Q28Preview.Run(this),100);yield return Fim();yield break;}
  if(Environment.GetCommandLineArgs().Contains("-ripQA27Preview")){yield return Etapa("QA27 native preview diagnostic",()=>Q27Preview.Run(this),100);yield return Fim();yield break;}
  if(args.Contains("-ripQA35DeleteOnly")){yield return Etapa("QA35 protected delete isolated",()=>SalasArena.FocoQA26(this),100);yield return Fim();yield break;}
  if(args.Contains("-ripQA35ReloadOnly")||args.Contains("-ripQA35DeleteAfterReload")){yield return Etapa("QA35 non-destructive native construction",()=>SalasArena.FocoQA26(this),100);yield return Etapa("QA35 isolated native reload",()=>SalasArena.FocoQA26Reload(this),120);yield return Fim();yield break;}
  if(args.Contains("-ripQA35OrdinaryDelete")){yield return Etapa("QA35 ordinary door delete isolated",()=>Q30Hotel.Run(this),100);yield return Fim();yield break;}
  if(Environment.GetCommandLineArgs().Contains("-ripQA26Door")){yield return Etapa("QA26 native fixed door creation",()=>SalasArena.FocoQA26(this),100);yield return Etapa("QA26 native save and reload",()=>SalasArena.FocoQA26Reload(this),120);yield return Fim();yield break;}
  yield return Etapa("catálogo e loja",()=>Loja(),40);
  yield return Etapa("monstros grátis",()=>Gratis(),20);
  yield return Etapa("construir itens",()=>Construir(),90);
  if(!SomenteConstrucao&&!SomenteComportamento) yield return Etapa("caveirona morde",()=>Morder(),40); else Nota("escopo independente: sem heróis/combate, nenhuma prova de mordida/assento/transporte/modo ativo atribuída");
  yield return Etapa("porta vestida",()=>Porta(),30);
  foreach(var x in Antes) yield return Etapa(x.Nome,()=>x.Corpo(this),x.Limite);
  if(SomenteConstrucao){var vivos=Game.Instance.heroes.Count(h=>h!=null);Prova(vivos==0,"escopo construcao sem herois",vivos+" atores ativos");Quiescencia(vivos,0,"escopo construção antes de save");var esperados=Itens.NaLoja.Select(i=>i.Id).ToArray();var reais=Dungeon.Instance.objects.all.Where(g=>g!=null&&g.isBuilt&&Itens.PorId.ContainsKey(g.info.id)).Select(g=>g.info.id).Distinct().ToArray();var faltam=esperados.Except(reais).ToArray();Prova(faltam.Length==0,"todos objetos visiveis construidos",(esperados.Length-faltam.Length)+" de "+esperados.Length+"; faltam IDs "+string.Join(",",faltam));} else if(!SomenteComportamento) yield return Etapa("monstros em combate",()=>Combate(),300);
  if(SomenteComportamento){Nota("Escopo comportamento: fixture inicial de quatro guerreiros; nenhuma limpeza forçada, combate e estresse ativo fora do escopo");Quiescencia(Game.Instance.heroes.Count(h=>h!=null),0,"antes de salvar no escopo comportamento");}
  yield return Etapa("painéis",()=>Paineis(),30);
  yield return Etapa("salvar e carregar",()=>Salvar(),150);
  foreach(var x in Final) yield return Etapa(x.Nome,()=>x.Corpo(this),x.Limite);
  yield return Fim();
 }
 IEnumerator Fim(){ etapa="fim"; Gravar(true); yield return Pausa(0.5f); Application.logMessageReceived-=Ouvir; Application.Quit(); yield return Pausa(3f); System.Diagnostics.Process.GetCurrentProcess().Kill(); }

 IEnumerator Menu(){
  while(GameManager.state.ToString()!="MAIN_MENU") yield return Pausa(0.25f);
  int n=Itens.Lista.Count(i=>GridObjects.byID!=null&&GridObjects.byID.ContainsKey(i.Id)&&GridObjects.availableContent!=null&&GridObjects.availableContent.Any(g=>g!=null&&g.info.id==i.Id));
  Prova(true,"menu principal","o jogo carregou inteiro e chegou ao menu");
  Prova(n==Itens.Lista.Length,"itens no catálogo",n+" de "+Itens.Lista.Length+" itens registrados depois da revalidação do jogo");
  int m=Modelos.Monstros.Count(x=>Pooling.Monsters.byID.ContainsKey(x.Id)&&Pooling.Monsters.availableContent.Any(y=>y!=null&&y.id==x.Id));
  Prova(m==Modelos.Monstros.Count,"monstros no catálogo",m+" de "+Modelos.Monstros.Count);
 }
 IEnumerator Novo(){
  var d=new Game.GameData(); d.scene=Pooling.Scenes.byId.Keys.OrderBy(k=>k).First(); d.tutorial=false;
  GameManager.Instance.LoadGame(d,"Arena do RIP");
  while(!EmJogo) yield return Pausa(0.25f);
  yield return Pausa(2.5f); Prova(true,"jogo novo","partida nova em jogo (cenário "+d.scene+")");
  sala=Dungeon.Instance.objects.rooms.FirstOrDefault(r=>r!=null); Nota("sala inicial: "+(sala!=null?sala.size.ToString():"nenhuma"));
  yield return Foto("01-jogo-novo",sala!=null?sala.gameObject:null,1.2f);
 }
 IEnumerator Loja(){
  Game.Instance.gameMode=Game.GameMode.BUILD; yield return Pausa(0.5f);
  var bm=Game.Instance.ui.buildMenu; bm.gameObject.SetActive(true); yield return null; yield return null;
  foreach(var it in Itens.NaLoja){
   GridObject g; if(!GridObjects.byID.TryGetValue(it.Id,out g)){ Prova(false,"loja: "+it.Nome,"não está no catálogo"); continue; }
   AccessTools.Method(typeof(BuildMenu),"SetCategory").Invoke(bm,new object[]{g.info.category}); yield return null;
   bool achou=false; string preco="";
   foreach(var b in (IEnumerable)Traverse.Create(bm).Field("buttons").GetValue()){ var bt=b as Component; if(bt==null) continue; var tr=Traverse.Create(b); var rg=tr.Field("relatedGridObject").GetValue<GridObject>(); if(rg==null||rg.info.id!=it.Id) continue; var tx=tr.Field("objectName").GetValue(); var nm=tx!=null?(string)Traverse.Create(tx).Property("text").GetValue():""; achou=nm==it.Nome&&g.info.icon!=null; preco=g.info.price+" moedas, nome \""+nm+"\""; }
   Prova(achou&&g.info.price==it.Preco,"loja: "+it.Nome,achou?preco:"o botão não apareceu na aba "+g.info.category);
  }
 }
 static Dictionary<int,int> Contar(){ return Player.Instance.monsters.all.Where(x=>x!=null).GroupBy(x=>x.id).ToDictionary(x=>x.Key,x=>x.Count()); }
 IEnumerator Gratis(){
  yield return Pausa(2.5f); posses=Contar();
  foreach(var m in Modelos.Monstros){ int q; posses.TryGetValue(m.Id,out q); var s=Player.Instance.monsters.all.FirstOrDefault(x=>x!=null&&x.id==m.Id); Prova(q==1&&s!=null&&s.moneyUpkeep==0&&s.soulUpkeep==0,"grátis: "+m.Nome,q+" na coleção desde o início, manutenção "+(s!=null?s.moneyUpkeep+" moedas / "+s.soulUpkeep+" almas":"?")); }
 }
 /* ---------- construção ---------- */
 static Grid Chao { get { return Dungeon.Instance.objects.grid; } }
 static List<Vector2Int> Ocupa(Vector2Int p,Vector2Int s,Quaternion q,bool inwall){ return Preview.Position.GetOccupiedCells(p,s,q,inwall).Item1; }
 bool Vaga(Room r,GridObject g,out Vector2Int onde,out Quaternion rot){
  var cel=new HashSet<Vector2Int>(r.cells.Select(c=>c.GetPosition()));
  var centro=new Vector2((float)cel.Average(c=>c.x),(float)cel.Average(c=>c.y));
  foreach(var p in cel.OrderBy(c=>((Vector2)c-centro).sqrMagnitude)) foreach(var ang in new[]{0f,90f}){ var q=Quaternion.Euler(0,ang,0); var oc=Ocupa(p,g.size,q,false); if(oc.Count==0) continue;
   if(oc.All(o=>cel.Contains(o)&&Chao.IsInGrid(o)&&Preview.Room.IsInsideRoom(Chao,o)&&Chao.GetCellFromGridPosition(o).cellObject==null)){ onde=p; rot=q; return true; } }
  onde=default(Vector2Int); rot=Quaternion.identity; return false;
 }
 GridObject Por(GridObject modelo,Vector2Int p,Quaternion q){ var g=Chao.BuildObject(modelo,p,q,true); if(g!=null&&!Dungeon.Instance.objects.all.Contains(g)) Dungeon.Instance.objects.AddObject(g,true); return g; }
 Room NovaSala(int lado){
  var ms=GridObjects.all.OfType<Room>().Where(r=>r.placeable||true).OrderBy(r=>Mathf.Abs(Mathf.Min(r.size.x,r.size.y)-lado)).ToList(); int W=Chao.gridWidth,H=Chao.gridHeight;
  foreach(var m in ms.Take(3)) for(int x=0;x<W;x++) for(int y=0;y<H;y++){ var p=new Vector2Int(x,y); List<Vector2Int> oc; try{ oc=Ocupa(p,m.size,Quaternion.identity,false); }catch{ continue; }
   if(oc.Count==0||!oc.All(o=>Chao.IsInGrid(o)&&Chao.GetCellFromGridPosition(o).GetRoomsCellIsIn().Count==0)) continue;
   var r=Por(m,p,Quaternion.identity) as Room; if(r!=null){ Nota("sala extra "+m.size+" em "+p); return r; } }
  return null;
 }
 GridObject PorNaSala(GridObject g){ Vector2Int p; Quaternion q; foreach(var r in Dungeon.Instance.objects.rooms.ToList()) if(r!=null&&Vaga(r,g,out p,out q)) return Por(g,p,q); var n=NovaSala(Mathf.Max(g.size.x,g.size.y)+4); if(n!=null&&Vaga(n,g,out p,out q)) return Por(g,p,q); return null; }
 GridObject PorPorta(GridObject g){
  foreach(var r in Dungeon.Instance.objects.rooms.ToList()) foreach(var c in r.cells) foreach(var ang in new[]{0,90,180,270}){ var p=c.GetPosition(); var q=Quaternion.Euler(0,ang,0); var oc=Ocupa(p,g.size,q,false); if(oc.Count==0||!oc.All(o=>Chao.IsInGrid(o))) continue;
   if(!oc.All(o=>{ var w=Chao.GetCellFromGridPosition(o).cellObject as Wall; return w!=null&&!w.HasDoor()&&!w.IsCorner(); })) continue;
   if(!Preview.Position.IsValidDoorPosition(Chao,p,g.size.x,ang)) continue;
   return Por(g,p,q); }
  return null;
 }
 IEnumerator QA41Basic(){
  if(!Q41Visual.Preflight(this))yield break;
  Game.Instance.gameMode=Game.GameMode.BUILD;yield return Pausa(.4f);
  foreach(int id in new[]{910001,910002,930101}){
   if(!GridObjects.byID.TryGetValue(id,out var m)){Prova(false,"QA41 item "+id,"UNTESTABLE model unavailable");continue;}
   GridObject g=null;
   if(m is Door)g=PorPorta(m);
   else foreach(var r in Dungeon.Instance.objects.rooms.ToList()){if(r!=null&&Vaga(r,m,out var pos,out var q)){g=Por(m,pos,q);break;}}
   yield return Pausa(.6f);
   if(g==null||!g.isBuilt){Prova(false,"QA41 item "+id,"UNTESTABLE no native legal fixture");continue;}
   Prova(true,"QA41 item "+id,"native built in isolated arena");
   feitos[id]=g;var it=Itens.NaLoja.FirstOrDefault(x=>x.Id==id);
   yield return Foto("02-"+id,g.gameObject,it!=null&&it.Visual=="modelo3d"?1.05f:2.2f,true);
   if(g is Door&&it!=null&&it.Visual=="carta-porta"){
    var c=g.GetComponent<CartaCobre>();Prova(c!=null&&c.Cobertura(true)>.97f&&c.Cobertura(false)>.97f,"QA41 dressed door coverage","native leaf covered on both sides");
    yield return Foto("03-porta-fechada",g.gameObject,1.3f,true);
   }
  }
  Prova(Q34ArenaScope.OnlyExpectedLedger(SavesIsolados.Pasta),"QA41 no save","candidate ledger only");
 }
 IEnumerator Construir(){
  foreach(var it in Itens.NaLoja){ if(it.Visual=="sala"||it.Visual=="composto") continue; /* têm etapa própria */
   GridObject m; if(!GridObjects.byID.TryGetValue(it.Id,out m)) continue; GridObject g=null; string err="";
   try{ g=m is Door?PorPorta(m):PorNaSala(m); }catch(Exception e){ err=e.GetType().Name+": "+e.Message; erros.Add(new JObject{["etapa"]=etapa,["msg"]=it.Nome+": "+err,["pilha"]=e.StackTrace,["doMod"]=true}); }
   yield return Pausa(0.6f);
   if(g==null){ Prova(false,"construir: "+it.Nome,err.Length>0?err:"não coube (tamanho "+m.size+")"); continue; }
   feitos[it.Id]=g; int vis=g.GetComponentsInChildren<MeshRenderer>().Count(r=>r.enabled&&r.name.StartsWith("RIP_"));
   Prova(g.isBuilt&&vis>0,"construir: "+it.Nome,"construído em "+g.buildPosition+", ocupa "+g.size+", "+vis+" peças visíveis");
   yield return Foto("02-"+it.Id,g.gameObject,it.Visual=="modelo3d"?1.05f:2.2f,true);
  }
 }
 /* a lista de guerreiros do jogo só enche quando o dia começa: na arena ela é preenchida antes */
 public static Hero Guerreiro(){ var hg=Traverse.Create(Game.Instance.heroGenerator); var pool=hg.Field("currentSpawnPool").GetValue<List<Hero>>(); if(pool==null){ pool=new List<Hero>(); hg.Field("currentSpawnPool").SetValue(pool); } if(pool.Count==0) foreach(var c in new[]{"warriorPrefab","rangerPrefab"}){ var x=hg.Field(c).GetValue<Hero>(); if(x!=null) pool.Add(x); } return Game.Instance.heroGenerator.SpawnHeroWithLevel(3); }
 IEnumerator Segurar(Entity e,Vector3 p,float s,Func<bool> pronto){ float f=Time.realtimeSinceStartup+s; while(Time.realtimeSinceStartup<f&&e!=null&&!pronto()){ e.transform.position=p; yield return null; } }
 IEnumerator Morder(){
  var it=Itens.NaLoja.FirstOrDefault(i=>i.Comportamento=="morder-se-demorar"); GridObject g; if(it==null) yield break; if(!feitos.TryGetValue(it.Id,out g)){ Prova(false,"mordida","a armadilha não foi construída"); yield break; }
  Game.Instance.gameMode=Game.GameMode.PLAY; Game.Instance.dateTimeManager.timeMode=DateTimeManager.TimeMode.Default; yield return Pausa(0.5f);
  var h=Guerreiro(); yield return Pausa(0.5f); float v0=h.health.value; h.health.maxValue=Mathf.Max(h.health.maxValue,500); h.health.value=h.health.maxValue; v0=h.health.value; float ini=Time.time;
  yield return Segurar(h,g.transform.position+Vector3.up*0.1f,1.2f,()=>false); float v1=h.health.value; yield return Foto("03-caveirona-boca",g.gameObject,1.6f);
  yield return Segurar(h,g.transform.position+Vector3.up*0.1f,8f,()=>h.health.value<v1-1f);
  Prova(h!=null&&h.health.value<v1-1f,"mordida","vida do guerreiro "+v0.ToString("0")+" → "+(h!=null?h.health.value.ToString("0"):"?")+" depois de "+(Time.time-ini).ToString("0.0")+" s em cima");
  if(h!=null) h.transform.position=sala!=null?sala.centerPosition:h.transform.position; yield return Pausa(0.3f);
 }
 /* a carta tem de cobrir a folha inteira nos dois lados e abrir junto com a porta normal do jogo */
 IEnumerator Porta(){
  var it=Itens.NaLoja.FirstOrDefault(i=>i.Visual=="carta-porta"); GridObject g; if(it==null) yield break; if(!feitos.TryGetValue(it.Id,out g)){ Prova(false,"porta vestida","a porta não foi construída"); yield break; }
  var d=g as Door; var normal=Salas.PortaNormal(); Prova(d!=null&&g.GetType()==typeof(Door)&&g.size==normal.size,"porta normal: "+it.Nome,"feita da porta normal do jogo ("+normal.name+", "+g.size+"), "+g.info.price+" moedas");
  var c=g.GetComponent<CartaCobre>(); float frente=c!=null?c.Cobertura(true):0, tras=c!=null?c.Cobertura(false):0; Prova(frente>0.97f&&tras>0.97f,"carta cobre: "+it.Nome,"frente "+(frente*100f).ToString("0")+"%, trás "+(tras*100f).ToString("0")+"% da folha");
  yield return Foto("03-porta-fechada",g.gameObject,1.3f,true); var carta=c!=null?c.cartas[0]:g.transform; var a=carta.rotation; var ab=Traverse.Create(g).Field("open"); float f=Time.realtimeSinceStartup+1.2f; while(Time.realtimeSinceStartup<f){ ab.SetValue(true); yield return null; } float gir=Quaternion.Angle(a,carta.rotation); yield return Foto("03-porta-aberta",g.gameObject,1.3f); ab.SetValue(false);
  Prova(gir>30f,"porta abre: "+it.Nome,"a carta acompanha a porta e gira "+gir.ToString("0")+"°");
 }
 /* encosta o gigante em cada parede da sala: o corpo tem de recuar, sem sair do outro lado */
 IEnumerator Paredes(MonstroNovo m,Enemy e){
  var ld=e.GetComponentInChildren<LongeDaParede>(); if(ld==null){ Prova(false,"não atravessa parede: "+m.Nome,"faltou o ajuste do corpo"); yield break; }
  var p0=e.transform.position; bool podia=true; try{ podia=e.pathfindingAgent.canMove; e.pathfindingAgent.canMove=false; }catch{} float pior=0, sem=0; int lados=0; var meio=p0+Vector3.up;
  foreach(var d in new[]{Vector3.forward,Vector3.back,Vector3.left,Vector3.right}){ RaycastHit h; if(!Physics.Raycast(meio,d,out h,40f,LayerMask.GetMask("Obstacle"),QueryTriggerInteraction.Collide)) continue; lados++;
   float f=Time.realtimeSinceStartup+0.7f; while(Time.realtimeSinceStartup<f){ e.transform.position=new Vector3(h.point.x,p0.y,h.point.z)-d*0.5f; e.transform.rotation=Quaternion.LookRotation(d); yield return null; }
   sem=Mathf.Max(sem,ld.Fora(e.transform.position,d,Vector3.zero)); pior=Mathf.Max(pior,ld.Fora(e.transform.position,d,ld.Soma)); }
  e.transform.position=p0; try{ e.pathfindingAgent.canMove=podia; }catch{} yield return Pausa(0.3f);
  Prova(lados>0&&pior<0.15f,"não atravessa parede: "+m.Nome,"encostado em "+lados+" paredes, o corpo passa "+pior.ToString("0.00")+" quadrado (sem o ajuste passaria "+sem.ToString("0.00")+")");
 }
 static int Tam(Spawner s){ return Convert.ToInt32(Traverse.Create(s).Field("spawnerSize").GetValue()); }
 IEnumerator Combate(){
  Game.Instance.dateTimeManager.timeMode=DateTimeManager.TimeMode.Default;
  foreach(var m in Modelos.Monstros){
   var dados=Player.Instance.monsters.all.FirstOrDefault(x=>x!=null&&x.id==m.Id); if(dados==null){ Prova(false,"combate: "+m.Nome,"o jogador não tem o monstro"); continue; }
   Game.Instance.gameMode=Game.GameMode.BUILD; yield return Pausa(0.3f);
   var tipo=GridObjects.all.OfType<Spawner>().FirstOrDefault(s=>s.GetType()==typeof(Spawner)&&Tam(s)==dados.size&&s.isBossSpawner==(dados.rarity==MonsterScriptableObject.Rarity.Boss))??GridObjects.all.OfType<Spawner>().FirstOrDefault(s=>Tam(s)==dados.size);
   if(tipo==null){ Prova(false,"combate: "+m.Nome,"não há gerador do tamanho "+dados.size); continue; }
   var sp=PorNaSala(tipo) as Spawner; yield return Pausa(0.4f); if(sp==null){ Prova(false,"combate: "+m.Nome,"o gerador "+tipo.name+" não coube"); continue; }
   LootContainer bx=null; var baus=new List<LootContainer>(); if(m.Divide>1){ var bau=GridObjects.all.OfType<LootContainer>().Where(x=>x!=null&&x.MaxGold>0).OrderByDescending(x=>x.MaxGold).ThenBy(x=>x.info.price).FirstOrDefault(); if(bau!=null){ int nBaus=m.Chefe?5:2; var rb=sp.containingRoom; for(int b=0;b<nBaus;b++){ Vector2Int pp; Quaternion rr; if(rb==null||!Vaga(rb,bau,out pp,out rr)) break; var novo=Por(bau,pp,rr) as LootContainer; if(novo==null) break; baus.Add(novo); } bx=baus.FirstOrDefault(); } } sp.AssignMonster(dados,false); Game.Instance.gameMode=Game.GameMode.PLAY; yield return Pausa(0.3f);
   var go=Traverse.Create(sp).Field("myMonster").GetValue<GameObject>(); if(go==null){ sp.Spawn(false); go=Traverse.Create(sp).Field("myMonster").GetValue<GameObject>(); }
   yield return Pausa(1f); var e=go!=null?go.GetComponent<Enemy>():null; if(e==null){ Prova(false,"nasce: "+m.Nome,"o gerador não soltou o monstro"); continue; }
   var corpo=e.model!=null?e.model:e.transform; var anr=corpo.GetComponentInChildren<AnimadorRip>(); if(anr!=null){ anr.enabled=false; anr.Repouso(); } var rip=RModelo.Caixa(corpo.gameObject,corpo,true); var orig=RModelo.Caixa(corpo.gameObject,corpo,false); if(anr!=null) anr.enabled=true; float altNormal; if(!Modelos.AlturaNormal.TryGetValue(e.GetInstanceID(),out altNormal)) altNormal=orig.size.y; float razao=rip.size.y/Mathf.Max(0.01f,altNormal);
   int pecas=go.GetComponentsInChildren<MeshRenderer>().Count(r=>r.enabled&&r.name.StartsWith("RIP_"));
   Prova(pecas>0,"nasce: "+m.Nome,"modelo 3D com "+pecas+" peças, altura "+razao.ToString("0.00")+"× a do monstro normal");
   if(m.Gigante){ { float esp=2f*m.Escala; Prova(razao>esp*0.9f&&razao<esp*1.1f,"tamanho "+esp.ToString("0.#")+"×: "+m.Nome,razao.ToString("0.00")+"× a altura do monstro normal"); } Prova(Mathf.Abs(e.health.maxValue-dados.defense*2f)<1f,"vida 2×: "+m.Nome,e.health.maxValue+" (normal "+dados.defense+")"); var dm=Traverse.Create(e).Property("Damage").GetValue(); Prova(Mathf.Abs(Convert.ToSingle(dm)-dados.attack)<1f,"ataque igual: "+m.Nome,dm+" (normal "+dados.attack+")"); }
   if(m.Vida>0) Prova(Mathf.Abs(e.health.maxValue-m.Vida)<2f,"vida pedida: "+m.Nome,e.health.maxValue+" (pedido "+m.Vida+")"); if(m.Ataque>0) Prova(Mathf.Abs(Convert.ToSingle(Traverse.Create(e).Property("Damage").GetValue())-m.Ataque)<1f,"ataque pedido: "+m.Nome,Traverse.Create(e).Property("Damage").GetValue()+" (pedido "+m.Ataque+")");
   if(m.Gigante) yield return Paredes(m,e);
   /* 3 guerreiros batem; o último dá o golpe final. Conta a XP que o jogo cria para cada um. */
   var hs=new List<Hero>(); for(int i=0;i<3;i++){ hs.Add(Guerreiro()); } yield return Pausa(0.4f);
   hs[0].transform.position=e.transform.position+new Vector3(1.3f,0,-0.6f); yield return null; yield return Foto("04-"+m.Modelo,go,1.8f,true);
   var antes=new HashSet<int>(UnityEngine.Object.FindObjectsOfType<XPDrop>().Select(x=>x.GetInstanceID())); int loot=e.loot.value; float vida=e.health.maxValue;
   e.TakeDamage(vida*0.2f,hs[0],false); e.TakeDamage(vida*0.2f,hs[1],false); e.TakeDamage(vida*2f,hs[2],false);
   var novos=UnityEngine.Object.FindObjectsOfType<XPDrop>().Where(x=>!antes.Contains(x.GetInstanceID())).ToList(); var por=hs.Select(h=>novos.Where(x=>Traverse.Create(x).Field("to").GetValue<Entity>()==h).Sum(x=>Traverse.Create(x).Field("xp").GetValue<float>())).ToArray();
   var txt=string.Join(" / ",por.Select(x=>x.ToString("0")).ToArray())+" XP para os 3 guerreiros (valor do monstro: "+loot+")";
   if(m.Gigante) Prova(por.All(x=>x>=loot-0.5f)&&loot>0,"XP bônus para todos: "+m.Nome,txt); else Prova(por.Any(x=>x>0)||loot==0,"derrota: "+m.Nome,txt);
   yield return Pausa(1.2f); Prova(e==null||!e.isAlive,"morre: "+m.Nome,"derrotado sem erro");
   if(m.Divide>1){
    string conta=""; bool certo=true; int lootA=loot,ouro0=baus.Sum(x=>x.CurrentGold); float altA=rip.size.y;
    for(int g=1;g<m.Divide;g++){ foreach(var obj in Modelos.Filhos) if(obj!=null){ var en=obj.GetComponent<Enemy>(); if(en!=null&&en.myMonsterData.id==m.Id) Debug.Log("RIP-QA filho presente "+en.GetInstanceID()+" ativo="+obj.activeInHierarchy+" vivo="+en.isAlive+" hp="+en.health.value+" pos="+en.transform.position); } var fs=UnityEngine.Object.FindObjectsOfType<DivisaoRip>().Where(d=>d.ger==g&&d.GetComponent<Enemy>().isAlive&&d.GetComponent<Enemy>().myMonsterData.id==m.Id).Select(d=>d.GetComponent<Enemy>()).ToList(); if(fs.Count==0){ certo=false; conta+=" geração "+(g+1)+": nenhum"; break; }
     var f0=fs[0]; var cp=f0.model!=null?f0.model:f0.transform; var an2=cp.GetComponentInChildren<AnimadorRip>(); if(an2!=null){ an2.enabled=false; an2.Repouso(); } float altF=RModelo.Caixa(cp.gameObject,cp,true).size.y; if(an2!=null) an2.enabled=true; conta+=(g>1?"; ":"")+fs.Count+" com "+(altF/altA*100f).ToString("0")+"% do tamanho e "+f0.loot.value+" de XP e ouro (antes "+lootA+")"; certo&=fs.Count==1<<g&&altF<altA*0.95f&&f0.loot.value>lootA&&sp.myMonster!=null; lootA=f0.loot.value; if(g==1) yield return Foto("04-"+m.Modelo+"-dividido",f0.gameObject,1.8f,true);
     if(bx!=null&&bx.containingRoom!=null) foreach(var f in fs) f.transform.position=bx.transform.position+bx.transform.forward*0.6f; foreach(var f in fs){ var fId=f.GetInstanceID(); var esperado=f.loot.value; var xpAntes=new HashSet<int>(UnityEngine.Object.FindObjectsOfType<XPDrop>().Select(x=>x.GetInstanceID())); f.TakeDamage(f.health.maxValue*0.05f,hs[0],false); f.TakeDamage(f.health.maxValue*3f,hs[0],false); int ouro; bool ouroOk=Modelos.OuroNativoQA.TryGetValue(fId,out ouro)&&ouro==esperado; float xpReal=UnityEngine.Object.FindObjectsOfType<XPDrop>().Where(x=>!xpAntes.Contains(x.GetInstanceID())).Sum(x=>Traverse.Create(x).Field("xp").GetValue<float>()); Prova(ouroOk&&xpReal>=esperado-0.5f,"recompensa nativa: "+m.Nome+" geração "+(g+1)+" filho "+fId,"ouro enviado "+ouro+"/"+esperado+"; XP criado "+xpReal.ToString("0.0")+" (mínimo "+esperado+")"); } yield return Pausa(1f); }
    int vivos=UnityEngine.Object.FindObjectsOfType<DivisaoRip>().Count(d=>d.GetComponent<Enemy>().isAlive&&d.GetComponent<Enemy>().myMonsterData.id==m.Id); Prova(certo&&vivos==0,"divide: "+m.Nome,"ao morrer vira "+conta+"; no fim sobraram "+vivos); if(baus.Count>0){ int capacidade=baus.Sum(x=>x.MaxGold),depositado=baus.Sum(x=>x.CurrentGold); Prova(depositado>ouro0,"ouro nos baús: "+m.Nome,baus.Count+" baús: "+ouro0+" → "+depositado+" moedas; capacidade nativa total "+capacidade+"; espaço antes dos filhos "+(capacidade-ouro0)); }else Prova(false,"ouro nos baús: "+m.Nome,"sem espaço nativo para baús de teste"); foreach(var b in baus) if(b!=null) try{ b.Delete(); }catch{} }
   foreach(var h in hs) if(h!=null){ Game.Instance.heroes.Remove(h); UnityEngine.Object.Destroy(h.gameObject); } try{ sp.Delete(); }catch{}
  }
  Game.Instance.gameMode=Game.GameMode.BUILD; yield return Pausa(0.5f);
 }
 IEnumerator Paineis(){
  var ui=Game.Instance.ui; 
  foreach(var par in new[]{ new KeyValuePair<string,Component>("bestiário",ui.bestiaryPanel), new KeyValuePair<string,Component>("monstros",ui.monstersPanel) }){
   int n0=erros.Count; par.Value.gameObject.SetActive(true); yield return Pausa(0.8f);
   if(par.Key=="bestiário"){ AccessTools.Method(typeof(BestiaryPanel),"LoadUIObjects").Invoke(par.Value,null); yield return Pausa(0.3f); }
   par.Value.gameObject.SetActive(false); yield return null; Prova(erros.Count==n0,"painel "+par.Key,erros.Count==n0?"abriu sem erro":"deu erro ao abrir");
  }
 }
 string[] IdentidadeItens(){ return Dungeon.Instance.objects.all.Where(g=>g!=null&&g.isBuilt&&Itens.PorId.ContainsKey(g.info.id)).Select(g=>g.info.id+":"+g.buildPosition.x+":"+g.buildPosition.y+":"+Salas.Ang(g is Room?((Room)g).GetRotation():g.transform.rotation)).OrderBy(x=>x,StringComparer.Ordinal).ToArray(); }
 IEnumerator Salvar(){
  var itensAntes=IdentidadeItens(); posses=Contar(); bool salvo=false; int arq0=Directory.GetFiles(SavesIsolados.Pasta).Length;
  SaveLoadUtils.SaveGame("Arena do RIP",false,()=>salvo=true); while(!salvo) yield return Pausa(0.25f); yield return Pausa(1f);
  Prova(Directory.GetFiles(SavesIsolados.Pasta).Length>arq0,"salvar","partida salva na pasta isolada da arena");
  var s=SaveLoadUtils.GetSavesOrderedByDate().FirstOrDefault(); if(s==null){ Prova(false,"carregar","o save não apareceu na lista"); yield break; }
  GameManager.Instance.LoadSave(s); yield return Pausa(1f);
  while(!(EmJogo&&Modelos.SaveCarregado)) yield return Pausa(0.25f); yield return Pausa(5f);
  var dep=Contar(); bool igual=Modelos.Monstros.All(m=>dep.ContainsKey(m.Id)&&dep[m.Id]==1);
  Prova(igual,"carregar: monstros",string.Join(", ",Modelos.Monstros.Select(m=>m.Nome+" ×"+(dep.ContainsKey(m.Id)?dep[m.Id]:0)).ToArray())+" (tem que ser ×1, sem duplicar)");
  var volta=IdentidadeItens(); var faltam=itensAntes.GroupBy(x=>x).SelectMany(g=>Enumerable.Repeat(g.Key,Math.Max(0,g.Count()-volta.Count(x=>x==g.Key)))); var extras=volta.GroupBy(x=>x).SelectMany(g=>Enumerable.Repeat(g.Key,Math.Max(0,g.Count()-itensAntes.Count(x=>x==g.Key)))); Prova(volta.SequenceEqual(itensAntes),"carregar: itens",volta.Length+" de "+itensAntes.Length+" | faltantes: "+string.Join(",",faltam.ToArray())+" | extras: "+string.Join(",",extras.ToArray()));
  int lib=Itens.Criados.Count(g=>Player.Instance.research.unlockedGridObjects.Contains(g)); Prova(lib==Itens.NaLoja.Length,"carregar: loja",lib+" de "+Itens.NaLoja.Length+" itens continuam liberados");
  var r=Dungeon.Instance.objects.rooms.FirstOrDefault(x=>x!=null); yield return Foto("05-depois-de-carregar",r!=null?r.gameObject:null,1.2f);
 }
 /* foto por câmera própria (o jogo está sem janela) */
 public IEnumerator Foto(string nome,GameObject alvo,float folga,bool provar=false){
  yield return null; try{ float v=Tirar(nome,alvo,folga,provar); if(provar) Prova(v>0.004f,"aparece na imagem: "+nome,(v*100f).ToString("0.0")+"% dos pixels da foto são do objeto novo"); }catch(Exception e){ Nota("foto "+nome+" falhou: "+e.Message); if(provar) Prova(false,"aparece na imagem: "+nome,"não consegui fotografar: "+e.Message); }
 }
 static Color32[] Clique(Camera cam,RenderTexture rt,Texture2D t){ cam.targetTexture=rt; cam.Render(); var ant=RenderTexture.active; RenderTexture.active=rt; t.ReadPixels(new Rect(0,0,rt.width,rt.height),0,0); t.Apply(); RenderTexture.active=ant; cam.targetTexture=null; return t.GetPixels32(); }
 float Tirar(string nome,GameObject alvo,float folga,bool provar){
  var b=new Bounds(alvo!=null?alvo.transform.position:Vector3.zero,Vector3.one); bool tem=false; var rip=new List<Renderer>();
  if(alvo!=null) foreach(var r in alvo.GetComponentsInChildren<MeshRenderer>()){ if(!r.enabled||RModelo.Pular(r)) continue; if(r.name.StartsWith("RIP_")) rip.Add(r); if(!tem){ b=r.bounds; tem=true; } else b.Encapsulate(r.bounds); }
  var go=new GameObject("RIP_CamFoto"); var cam=go.AddComponent<Camera>(); var mc=CameraController.Instance!=null?CameraController.Instance.Camera:Camera.main; Vector3 dir=new Vector3(-0.7f,0.85f,-0.9f).normalized;
  if(mc!=null){ cam.CopyFrom(mc); var f=mc.transform.forward; dir=(new Vector3(-f.x,0,-f.z).normalized+Vector3.up*(nome.StartsWith("06-")?1.9f:0.75f)).normalized; } /* mesmo lado de onde o jogador olha */
  cam.enabled=false; cam.orthographic=false; cam.fieldOfView=35f; float raio=Mathf.Clamp(b.extents.magnitude,0.6f,60f)*folga; float dist=raio/Mathf.Sin(35f*0.5f*Mathf.Deg2Rad);
  go.transform.position=b.center+dir*dist; go.transform.rotation=Quaternion.LookRotation(-dir); cam.nearClipPlane=0.05f; cam.farClipPlane=dist*6f+50f;
  if(alvo!=null) foreach(var o in alvo.GetComponentsInChildren<Olhar>()) o.transform.rotation=Quaternion.LookRotation(o.transform.position-go.transform.position);
  var rt=new RenderTexture(960,600,24); var t=new Texture2D(960,600,TextureFormat.RGB24,false); var a=Clique(cam,rt,t); File.WriteAllBytes(Path.Combine(Pasta,nome+".png"),ImageConversion.EncodeToPNG(t)); fotos.Add(nome+".png"); float frac=0;
  if(provar){ foreach(var r in rip) r.enabled=false; var c=Clique(cam,rt,t); foreach(var r in rip) r.enabled=true; int n=0; for(int i=0;i<a.Length;i++) if(Mathf.Abs(a[i].r-c[i].r)+Mathf.Abs(a[i].g-c[i].g)+Mathf.Abs(a[i].b-c[i].b)>40) n++; frac=n/(float)a.Length; }
  if(provar&&frac<=0.004f){ foreach(float ang in new float[]{0,90,180,270}){ var alt=(Quaternion.Euler(0,ang,0)*new Vector3(dir.x,Mathf.Max(1.4f,dir.y*2.5f),dir.z)).normalized; go.transform.position=b.center+alt*dist; go.transform.rotation=Quaternion.LookRotation(-alt); var aa=Clique(cam,rt,t); foreach(var r in rip) r.enabled=false; var cc=Clique(cam,rt,t); foreach(var r in rip) r.enabled=true; int count=0; for(int i=0;i<aa.Length;i++) if(Mathf.Abs(aa[i].r-cc[i].r)+Mathf.Abs(aa[i].g-cc[i].g)+Mathf.Abs(aa[i].b-cc[i].b)>40) count++; float alternativa=count/(float)aa.Length; if(alternativa>frac){ frac=alternativa; Clique(cam,rt,t); File.WriteAllBytes(Path.Combine(Pasta,nome+".png"),ImageConversion.EncodeToPNG(t)); } } }
  Destroy(t); rt.Release(); Destroy(rt); Destroy(go); return frac;
 }
}
/* sem janela não existe mouse: o zoom do jogo daria erro a cada quadro */
[HarmonyPatch(typeof(CameraController),"HandleZoom")] static class P_ArenaZoom{ static bool Prefix(){ return !Arena.Ativa; } }
/* sem janela o jogo se acha "sem foco" e pausa: na arena esse aviso é ignorado */
[HarmonyPatch(typeof(DateTimeManager),"ValidateFocus")] static class P_ArenaFoco{ static bool Prefix(){ return !Arena.Ativa; } }
}
