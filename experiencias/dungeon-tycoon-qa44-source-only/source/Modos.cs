// Gerado pelo RIP (core/mod-unity-modos.js). Não edite à mão: edite mod.json e gere de novo pelo RIP.
using System; using System.Collections; using System.Collections.Generic; using System.IO; using System.Linq;
using HarmonyLib; using UnityEngine; using UnityEngine.UI; using Newtonsoft.Json.Linq;

namespace RipMod {
public class ModoDados { public string Id, Nome, Icone; public int Herois, PorVez; public int[] Opcoes=new int[0]; public int[] Niveis; public float Estoque, Nascimento, Forca, Velocidade, Armadilha; }
public class Modos : MonoBehaviour {
 public static Modos I; public static readonly List<ModoDados> Lista=new List<ModoDados>(); public static ModoDados Ativo; public int Faltam, Pedidos; public static int CopiasNascidas;
 readonly Dictionary<Component,int> estoque=new Dictionary<Component,int>(); readonly Dictionary<Trap,int> armadilhas=new Dictionary<Trap,int>(); readonly Dictionary<Component,float> outros=new Dictionary<Component,float>(); readonly Dictionary<Spawner,float> tempos=new Dictionary<Spawner,float>(); readonly HashSet<Enemy> fortes=new HashSet<Enemy>(); readonly List<GameObject> copias=new List<GameObject>();
 Canvas tela; readonly Dictionary<string,Button> botoes=new Dictionary<string,Button>(); Text placar; readonly Dictionary<string,List<Button>> escolhas=new Dictionary<string,List<Button>>(); float prox; Game partida;
 public static void Ligar(){ var f=Path.Combine(Plugin.Pasta,"rip-modos.json"); if(!File.Exists(f)) return; foreach(var m in JArray.Parse(File.ReadAllText(f))) Lista.Add(new ModoDados{Id=(string)m["id"],Nome=(string)m["nome"],Icone=(string)m["icone"],Herois=(m["opcoes"]!=null&&m["opcoes"].Any())?m["opcoes"].Max(x=>(int)x):(int?)m["herois"]??0,Opcoes=(m["opcoes"]??new JArray()).Select(x=>(int)x).OrderBy(x=>x).ToArray(),PorVez=(int?)m["porVez"]??1,Niveis=(m["niveis"]??new JArray(1)).Select(x=>(int)x).ToArray(),Estoque=(float?)m["estoque"]??1f,Nascimento=(float?)m["nascimento"]??1f,Forca=(float?)m["forca"]??1f,Velocidade=(float?)m["velocidade"]??1f,Armadilha=(float?)m["armadilha"]??1f}); if(Lista.Count==0) return; var g=new GameObject("RIP_Modos"); g.hideFlags=HideFlags.HideAndDontSave; DontDestroyOnLoad(g); I=g.AddComponent<Modos>(); }
 public List<Button> Escolhas(string id){ List<Button> l; return escolhas.TryGetValue(id,out l)?l:new List<Button>(); }
 public Button Botao(string id){ Button b; botoes.TryGetValue(id,out b); return b; }

 /* ---------- botão redondo ---------- */
 static Sprite Redondo(Texture2D ic){
  const int N=192; var t=new Texture2D(N,N,TextureFormat.RGBA32,false); var px=new Color[N*N]; float r=N/2f; int x0=ic!=null?ic.width:0,x1=0,y0=ic!=null?ic.height:0,y1=0; Color[] s=ic!=null?ic.GetPixels():null;
  if(ic!=null) for(int y=0;y<ic.height;y++) for(int x=0;x<ic.width;x++) if(s[y*ic.width+x].a>0.3f){ x0=Mathf.Min(x0,x); x1=Mathf.Max(x1,x); y0=Mathf.Min(y0,y); y1=Mathf.Max(y1,y); }
  float lado=Mathf.Max(1,Mathf.Max(x1-x0+1,y1-y0+1)), area=N*0.66f;
  for(int y=0;y<N;y++) for(int x=0;x<N;x++){ float d=Vector2.Distance(new Vector2(x+0.5f,y+0.5f),new Vector2(r,r)); float a=Mathf.Clamp01(r-1-d); var c=d>r-9?new Color(0.93f,0.74f,0.27f):d>r-14?new Color(0.24f,0.14f,0.09f):Color.Lerp(new Color(0.42f,0.17f,0.14f),new Color(0.23f,0.09f,0.1f),1-y/(float)N);
   if(s!=null){ int ix=Mathf.FloorToInt((x+0.5f-r)/area*lado+(x0+x1+1)/2f), iy=Mathf.FloorToInt((y+0.5f-r)/area*lado+(y0+y1+1)/2f); if(ix>=0&&iy>=0&&ix<ic.width&&iy<ic.height){ var q=s[iy*ic.width+ix]; if(q.a>0.02f&&d<r-14){ var qa=q.a; q.a=1; c=Color.Lerp(c,q,qa); } } }
   c.a=a; px[y*N+x]=c; }
  t.SetPixels(px); t.Apply(); t.filterMode=FilterMode.Bilinear; return Sprite.Create(t,new Rect(0,0,N,N),new Vector2(0.5f,0.5f),100f);
 }
 static Sprite HornPixelTile(){
  int n=QA22HornTile.TexturePixels; var t=new Texture2D(n,n,TextureFormat.RGBA32,false); t.LoadRawTextureData(QA22HornTile.Generate()); t.Apply(); t.filterMode=FilterMode.Point; t.wrapMode=TextureWrapMode.Clamp; return Sprite.Create(t,new Rect(0,0,n,n),new Vector2(0.5f,0.5f),100f);
 }
 static Font Fonte(){ foreach(var n in new[]{"LegacyRuntime.ttf","Arial.ttf"}){ try{ var f=Resources.GetBuiltinResource<Font>(n); if(f!=null) return f; }catch{} } return null; }
 void Desenhar(){
  var g=new GameObject("RIP_TelaModos",typeof(Canvas),typeof(CanvasScaler),typeof(GraphicRaycaster)); g.transform.SetParent(transform,false); tela=g.GetComponent<Canvas>(); tela.renderMode=RenderMode.ScreenSpaceOverlay; tela.sortingOrder=40; var cs=g.GetComponent<CanvasScaler>(); cs.uiScaleMode=CanvasScaler.ScaleMode.ScaleWithScreenSize; cs.referenceResolution=new Vector2(1920,1080); cs.matchWidthOrHeight=1; int i=0;
  foreach(var m in Lista){ var b=new GameObject("RIP_Botao_"+m.Id,typeof(Image),typeof(Button)); b.transform.SetParent(g.transform,false); var rt=b.GetComponent<RectTransform>(); rt.anchorMin=rt.anchorMax=rt.pivot=new Vector2(1,0.5f); rt.sizeDelta=new Vector2(56,56); rt.anchoredPosition=new Vector2(-18,60-70*i++); b.GetComponent<Image>().sprite=QA22HornTile.IsHorn(m.Id,m.Opcoes)?HornPixelTile():Redondo(Itens.Textura(m.Icone)); var bt=b.GetComponent<Button>(); bt.targetGraphic=b.GetComponent<Image>(); var md=m; botoes[m.Id]=bt; float yb=60-70*(i-1);
   if(m.Opcoes.Length<2){ bt.onClick.AddListener(()=>Seguro.Rodar("modo "+md.Nome,()=>Comecar(md,md.Herois))); continue; }
   /* mais de uma quantidade: o botão abre a escolha ao lado */
   var l=new List<Button>(); escolhas[m.Id]=l; for(int k=0;k<m.Opcoes.Length;k++){ int n=m.Opcoes[k]; var o=new GameObject("RIP_Escolha_"+n,typeof(Image),typeof(Button)); o.transform.SetParent(g.transform,false); var ro=o.GetComponent<RectTransform>(); ro.anchorMin=ro.anchorMax=ro.pivot=new Vector2(1,0.5f); ro.sizeDelta=new Vector2(136,36); ro.anchoredPosition=new Vector2(-84,yb+(m.Opcoes.Length-1)*20-40*k); o.GetComponent<Image>().color=new Color(0.23f,0.09f,0.1f,0.96f); var bo=o.AddComponent<UnityEngine.UI.Outline>(); bo.effectColor=new Color(0.93f,0.74f,0.27f); bo.effectDistance=new Vector2(2,-2);
    var tx=new GameObject("T",typeof(Text)); tx.transform.SetParent(o.transform,false); var tt=tx.GetComponent<Text>(); tt.font=Fonte(); tt.fontSize=18; tt.fontStyle=FontStyle.Bold; tt.alignment=TextAnchor.MiddleCenter; tt.color=new Color(1f,0.9f,0.6f); tt.text=n+" heróis"; tt.raycastTarget=false; var rx=tt.rectTransform; rx.anchorMin=Vector2.zero; rx.anchorMax=Vector2.one; rx.offsetMin=rx.offsetMax=Vector2.zero;
    var be=o.GetComponent<Button>(); be.onClick.AddListener(()=>{ foreach(var q in l) q.gameObject.SetActive(false); Seguro.Rodar("modo "+md.Nome,()=>Comecar(md,n)); }); l.Add(be); o.SetActive(false); }
   bt.onClick.AddListener(()=>{ if(Ativo!=null) return; bool ab=!l[0].gameObject.activeSelf; foreach(var q in l) q.gameObject.SetActive(ab); }); }
  var p=new GameObject("RIP_Placar",typeof(Text)); p.transform.SetParent(g.transform,false); placar=p.GetComponent<Text>(); placar.font=Fonte(); placar.fontSize=20; placar.fontStyle=FontStyle.Bold; placar.alignment=TextAnchor.MiddleRight; placar.color=new Color(1f,0.86f,0.45f); placar.raycastTarget=false; placar.horizontalOverflow=HorizontalWrapMode.Overflow; var pr=placar.rectTransform; pr.anchorMin=pr.anchorMax=pr.pivot=new Vector2(1,0.5f); pr.sizeDelta=new Vector2(330,40); pr.anchoredPosition=new Vector2(-84,60);
 }
 void Update(){
  bool jogo=GameManager.state.ToString()=="IN_GAME"&&Game.Instance!=null; if(jogo&&tela==null) Seguro.Rodar("botão do modo",Desenhar); if(tela!=null&&tela.gameObject.activeSelf!=jogo) tela.gameObject.SetActive(jogo);
  if(jogo&&Game.Instance.dateTimeManager.dayStarted&&Time.unscaledTime>=proxRegistro){proxRegistro=Time.unscaledTime+.5f;Q18Native.Registered(Game.Instance);}
  if(Ativo==null) return; if(!jogo||Game.Instance!=partida){ Largar(); return; }
  Seguro.Rodar("modo em curso",Seguir);
 }

 /* ---------- começar ---------- */
 public void Comecar(ModoDados m,int quantos){
  if(Ativo!=null||!Salas.Pronto) return; if(Tutorial.Active){ Salas.Aviso("Termine o tutorial primeiro"); return; }
  partida=Game.Instance; if(Game.Instance.gameMode==Game.GameMode.BUILD) Game.Instance.gameMode=Game.GameMode.PLAY; var hg=Game.Instance.heroGenerator; if(!Game.Instance.dateTimeManager.dayStarted) Game.Instance.dateTimeManager.StartNewDay();
  int ordinary;if(!Q18Native.TryAdd(hg,quantos,m.Niveis,out ordinary)){Salas.Aviso("Fila nativa indisponível; corneta não iniciada");return;}
  Ativo=m; Pedidos=quantos; Faltam=quantos; filaNormal=ordinary; diaFila=Game.Instance.dateTimeManager.daysElapsed; prox=0; CopiasNascidas=0; Aplicar(); Plugin.Log.LogInfo("RIP: modo "+m.Nome+" acrescentou "+quantos+" heróis à fila nativa");
 }
 int filaNormal,diaFila; float proxRegistro;
 public bool OwnsQueue(HeroSpawnManager hg){return Ativo!=null&&Game.Instance==partida&&partida!=null&&partida.heroGenerator==hg&&partida.dateTimeManager.dayStarted&&partida.dateTimeManager.daysElapsed==diaFila&&hg.heroesToSpawn>0;}
 void Seguir(){
  var hg=Game.Instance.heroGenerator;Faltam=Q18Rules.RemainingExtra(hg.heroesToSpawn,filaNormal);if(Time.unscaledTime>=prox){prox=Time.unscaledTime+1f; Aplicar();}
  int registrados=Q18Native.Registered(Game.Instance);if(placar!=null)placar.text=Ativo.Nome+": fila "+hg.heroesToSpawn+" / presentes "+registrados;
  if(hg.heroesToSpawn<=0&&registrados==0)Parar();
 }
 /* guarda por tipo: perguntar de novo a cada segundo enchia o registro do jogo e deixava tudo lento */
 static readonly Dictionary<Type,System.Reflection.FieldInfo> camposEstoque=new Dictionary<Type,System.Reflection.FieldInfo>();
 static System.Reflection.FieldInfo CampoEstoque(Type t){ System.Reflection.FieldInfo f; if(camposEstoque.TryGetValue(t,out f)) return f; for(var b=t;b!=null&&b!=typeof(MonoBehaviour);b=b.BaseType){ f=b.GetField("_dailyStock",System.Reflection.BindingFlags.Instance|System.Reflection.BindingFlags.NonPublic|System.Reflection.BindingFlags.Public|System.Reflection.BindingFlags.DeclaredOnly); if(f!=null) break; } if(f!=null&&f.FieldType!=typeof(int)) f=null; return camposEstoque[t]=f; }
 /* multidão: sem sombra individual e sem animar quem está fora da tela */
 static void Leve(Hero h){ foreach(var r in h.GetComponentsInChildren<Renderer>(true)) r.shadowCastingMode=UnityEngine.Rendering.ShadowCastingMode.Off; foreach(var a in h.GetComponentsInChildren<Animator>(true)) a.cullingMode=AnimatorCullingMode.CullCompletely; }
 void Aplicar(){
  var m=Ativo; if(m==null) return; Limpar();
  if(m.Estoque!=1f) foreach(var o in Dungeon.Instance.objects.all.ToList()){ if(o==null) continue; foreach(var c in o.GetComponentsInChildren<MonoBehaviour>(true)){ if(c==null||estoque.ContainsKey(c)) continue; var f=CampoEstoque(c.GetType()); if(f==null) continue; int v=(int)f.GetValue(c); if(v<=0) continue; estoque[c]=v; f.SetValue(c,Mathf.RoundToInt(v*m.Estoque)); } }
  foreach(var o in Dungeon.Instance.objects.all.ToList()){ if(o==null) continue;
   var t=o as Trap; if(t!=null&&m.Armadilha!=1f&&!armadilhas.ContainsKey(t)){ armadilhas[t]=t.damage; t.damage=Mathf.RoundToInt(t.damage*m.Armadilha); var dt=AccessTools.Field(t.GetType(),"damageEachIteration"); if(dt!=null){ outros[t]=Convert.ToSingle(dt.GetValue(t)); dt.SetValue(t,Convert.ChangeType(outros[t]*m.Armadilha,dt.FieldType)); } var mb=t.GetComponent("Mandibula"); if(mb!=null){ var fd=AccessTools.Field(mb.GetType(),"dano"); outros[mb]=(float)fd.GetValue(mb); fd.SetValue(mb,outros[mb]*m.Armadilha); } }
   var s=o as Spawner; if(s!=null&&m.Nascimento!=1f&&!tempos.ContainsKey(s)){ tempos[s]=s.timeToSpawn; s.timeToSpawn/=m.Nascimento; } }
  foreach(var e in UnityEngine.Object.FindObjectsOfType<Enemy>()) Fortalecer(e,true);
 }
 void Limpar(){ foreach(var k in estoque.Keys.Where(k=>k==null).ToList()) estoque.Remove(k); foreach(var k in armadilhas.Keys.Where(k=>k==null).ToList()) armadilhas.Remove(k); foreach(var k in tempos.Keys.Where(k=>k==null).ToList()) tempos.Remove(k); foreach(var k in outros.Keys.Where(k=>k==null).ToList()) outros.Remove(k); fortes.RemoveWhere(e=>e==null); copias.RemoveAll(c=>c==null); }
 static void Velocidade(Enemy e,float k){ e.baseSpeed*=k; AccessTools.Method(typeof(Entity),"UpdateSpeed").Invoke(e,null); }
 static void Vida(Enemy e,float k){ float r=e.health.value/Mathf.Max(1f,e.health.maxValue); e.health.maxValue*=k; e.health.value=e.health.maxValue*r; e.baseMaxHealth=Mathf.RoundToInt(e.health.maxValue); }
 /* força = vida e dano. A ficha do monstro é relida pelo jogo quando ele nasce: por isso a vida é refeita ali */
 public void Fortalecer(Enemy e,bool primeira){ if(Ativo==null||e==null||e.myMonsterData==null||!e.isAlive) return; bool nova=fortes.Add(e); if(nova){ e.damageMultiplier*=Ativo.Forca; try{ Velocidade(e,Ativo.Velocidade); }catch{} } if(nova||!primeira) Vida(e,Ativo.Forca); }
 public void Copiar(Spawner s){
  if(Ativo==null||Ativo.PorVez<2||s.myMonster==null||s.monster==null) return; copias.RemoveAll(c=>c==null); int perto=copias.Count(c=>{ var x=c.GetComponent<Enemy>(); return x!=null&&Traverse.Create(x).Field("mySpawner").GetValue<Spawner>()==s; }); if(perto>=6) return;
  for(int i=1;i<Ativo.PorVez;i++){ var go=UnityEngine.Object.Instantiate(s.monster.monsterPrefab.gameObject,s.transform.position+s.transform.right*0.7f*i,s.myMonster.transform.rotation); var e=go.GetComponent<Enemy>(); e.LoadSpawnerData(s); e.myMonsterData=s.monster; e.LoadMonsterData(); copias.Add(go); CopiasNascidas++; }
 }
 /* ---------- terminar: tudo volta ao que era ---------- */
 public void Parar(){
  if(Ativo==null) return; var m=Ativo; Limpar(); Ativo=null;
  foreach(var kv in estoque) CampoEstoque(kv.Key.GetType()).SetValue(kv.Key,kv.Value); foreach(var kv in armadilhas) kv.Key.damage=kv.Value; foreach(var kv in tempos) kv.Key.timeToSpawn=kv.Value;
  foreach(var kv in outros){ var f=AccessTools.Field(kv.Key.GetType(),kv.Key is Trap?"damageEachIteration":"dano"); f.SetValue(kv.Key,Convert.ChangeType(kv.Value,f.FieldType)); }
  foreach(var c in copias) if(c!=null){ fortes.Remove(c.GetComponent<Enemy>()); Destroy(c); } foreach(var e in fortes) if(e!=null&&e.isAlive){ e.damageMultiplier/=m.Forca; try{ Velocidade(e,1f/m.Velocidade); }catch{} Vida(e,1f/m.Forca); }
  Largar(); Plugin.Log.LogInfo("RIP: modo "+m.Nome+" acabou, tudo voltou ao normal");
 }
 void Largar(){ Ativo=null; Faltam=0; estoque.Clear(); armadilhas.Clear(); outros.Clear(); tempos.Clear(); fortes.Clear(); copias.Clear(); if(placar!=null) placar.text=""; }
}
[HarmonyPatch(typeof(Enemy),"LoadMonsterData")] static class P_ModoFicha{ [HarmonyPriority(Priority.Last)] static void Postfix(Enemy __instance){ if(Modos.Ativo!=null) Seguro.Rodar("monstro no modo",()=>Modos.I.Fortalecer(__instance,false)); } }
[HarmonyPatch(typeof(Spawner),"Spawn")] static class P_ModoNasce{ static void Postfix(Spawner __instance){ if(Modos.Ativo!=null) Seguro.Rodar("cópia do monstro",()=>Modos.I.Copiar(__instance)); } }
[HarmonyPatch(typeof(DateTimeManager),"EndDay")] static class P_ModoDia{ static void Postfix(){ if(Modos.Ativo!=null) Modos.I.Parar(); } }

/* ---------- provas da arena ---------- */
public static class ModosArena {
 public static void Ligar(){ if(Modos.Lista.Count>0) Arena.Antes.Add(new Arena.Extra{Nome="modos",Limite=240,Corpo=Provar}); }
 static int Est(Component c){ return Traverse.Create(c).Field("_dailyStock").GetValue<int>(); }
 static IEnumerator Provar(Arena A){
  foreach(var m in Modos.Lista){
   Game.Instance.gameMode=Game.GameMode.BUILD; yield return Arena.Pausa(0.5f); var b=Modos.I.Botao(m.Id); A.Prova(b!=null&&b.gameObject.activeInHierarchy&&b.interactable,"botão: "+m.Nome,"botão redondo na lateral direita desde o início"); if(b==null) continue;
   if(Arena.SomenteConstrucao||Arena.SomenteComportamento){b.onClick.Invoke();yield return null;var ec=Modos.I.Escolhas(m.Id);var no=ec.Select(z=>z.gameObject.activeInHierarchy?z.GetComponentInChildren<Text>().text:"escondido").ToArray();A.Prova(Modos.Ativo==null&&m.Opcoes.SequenceEqual(new[]{200,500})&&no.Length==2&&no.All(z=>z!="escondido"),"escolhas sem iniciar estresse",string.Join(" ou ",no));A.Nota("efeitos ativos não executados nesta prova de construção");continue;}
   GridObject ven=null; foreach(var mo in Pooling.GridObjects.all.Where(o=>o!=null&&o.placementType==GridObject.PlacementType.InRoom&&o.GetComponent<Vendor>()!=null).OrderBy(o=>o.size.x*o.size.y).Take(3)){ ven=A.NaSala(mo); if(ven!=null) break; } var arm=A.NaSala(Pooling.GridObjects.all.OfType<Trap>().First(t=>t.trapType==Trap.TrapType.Spike&&!Itens.PorId.ContainsKey(t.info.id))) as Trap;
   var tipo=Pooling.GridObjects.all.OfType<Spawner>().First(s=>s.GetType()==typeof(Spawner)&&!s.isBossSpawner); var sp=A.NaSala(tipo) as Spawner; var mon=Player.Instance.monsters.all.FirstOrDefault(x=>x!=null&&sp!=null&&x.size==Convert.ToInt32(Traverse.Create(sp).Field("spawnerSize").GetValue())&&x.rarity!=MonsterScriptableObject.Rarity.Boss); if(sp!=null&&mon!=null) sp.AssignMonster(mon,false); yield return Arena.Pausa(0.5f);
   var vc=ven!=null?ven.GetComponent<Vendor>():null; int e0=vc!=null?Est(vc):0, a0=arm!=null?arm.damage:0; float t0=sp!=null?sp.timeToSpawn:0; foreach(var h in Game.Instance.heroes.ToList()) if(h!=null) UnityEngine.Object.Destroy(h.gameObject); Game.Instance.heroes.Clear(); Game.Instance.gameMode=Game.GameMode.PLAY; Game.Instance.dateTimeManager.timeMode=DateTimeManager.TimeMode.Default; yield return Arena.Pausa(1.2f); var en=sp!=null&&sp.myMonster!=null?sp.myMonster.GetComponent<Enemy>():null; float v0=en!=null?en.health.maxValue:0,d0=en!=null?en.Damage:0,s0=en!=null?en.baseSpeed:0;
   float ini=Time.realtimeSinceStartup; b.onClick.Invoke(); var esc=Modos.I.Escolhas(m.Id); if(esc.Count>0){ yield return null; var no=esc.Select(x=>x.gameObject.activeInHierarchy?x.GetComponentInChildren<Text>().text:"escondido").ToArray(); A.Prova(Modos.Ativo==null&&no.All(x=>x!="escondido"),"escolha: "+m.Nome,"o botão abre "+string.Join(" ou ",no)); esc[0].onClick.Invoke(); yield return null; int p0=Modos.I.Pedidos; A.Prova(Modos.Ativo!=null&&p0==m.Opcoes[0],"opção menor: "+m.Nome,"pediu "+p0+" heróis"); Modos.I.Parar(); foreach(var h in Game.Instance.heroes.ToList()) if(h!=null) UnityEngine.Object.Destroy(h.gameObject); Game.Instance.heroes.Clear(); Game.Instance.gameMode=Game.GameMode.PLAY; yield return Arena.Pausa(1f); ini=Time.realtimeSinceStartup; esc[esc.Count-1].onClick.Invoke(); } while(Modos.Ativo!=null&&Modos.I.Faltam>0) yield return null; float levou=Time.realtimeSinceStartup-ini; var hs=Game.Instance.heroes.Where(h=>h!=null).ToList(); int soltos=Modos.I.Pedidos-Modos.I.Faltam; var classes=hs.GroupBy(h=>h.heroClass).Count(); var niv=hs.GroupBy(h=>h.heroLevel).OrderBy(g=>g.Key).Select(g=>"nível "+g.Key+": "+g.Count()).ToArray();
   A.Prova(soltos==m.Herois&&hs.Count>=m.Herois*0.9f&&niv.Length>=m.Niveis.Length,"heróis: "+m.Nome,soltos+" heróis em "+levou.ToString("0.0")+" s, "+classes+" classes ("+string.Join(", ",niv)+")"); yield return Arena.Pausa(1.5f);
   if(vc!=null) A.Prova(Est(vc)==Mathf.RoundToInt(e0*m.Estoque),"estoque: "+m.Nome,ven.info.name+": "+e0+" → "+Est(vc)); if(arm!=null) A.Prova(arm.damage==Mathf.RoundToInt(a0*m.Armadilha),"armadilha: "+m.Nome,"dano "+a0+" → "+arm.damage); if(sp!=null) A.Prova(Mathf.Abs(sp.timeToSpawn*m.Nascimento-t0)<0.01f,"nascimento: "+m.Nome,"de "+t0.ToString("0.0")+" s para "+sp.timeToSpawn.ToString("0.0")+" s");
   if(en!=null) A.Prova(Mathf.Abs(en.health.maxValue-v0*m.Forca)<1.5f&&Mathf.Abs(en.Damage-d0*m.Forca)<1f&&Mathf.Abs(en.baseSpeed-s0*m.Velocidade)<0.05f,"monstro forte: "+m.Nome,"vida "+v0+" → "+en.health.maxValue+", dano "+d0+" → "+en.Damage+", velocidade "+s0.ToString("0.0")+" → "+en.baseSpeed.ToString("0.0"));
   if(sp!=null){ int c0=Modos.CopiasNascidas; if(sp.myMonster!=null) UnityEngine.Object.Destroy(sp.myMonster); yield return null; sp.Spawn(true); yield return null; A.Prova(sp.myMonster!=null&&Modos.CopiasNascidas-c0==m.PorVez-1,"dois por vez: "+m.Nome,"nasceram "+(1+Modos.CopiasNascidas-c0)+" do mesmo monstro na mesma plataforma"); en=sp.myMonster!=null?sp.myMonster.GetComponent<Enemy>():null; yield return null; yield return null; if(en!=null) A.Prova(Mathf.Abs(en.health.maxValue-v0*m.Forca)<v0*0.6f+1.5f,"monstro novo também forte: "+m.Nome,"vida "+en.health.maxValue); }
   int fps0=Time.frameCount; float ff=Time.realtimeSinceStartup; yield return Arena.Pausa(3f); A.Nota("modo "+m.Nome+": "+((Time.frameCount-fps0)/(Time.realtimeSinceStartup-ff)).ToString("0")+" quadros por segundo com "+Game.Instance.heroes.Count+" heróis"); var r0=Dungeon.Instance.objects.rooms.FirstOrDefault(x=>x!=null); yield return A.Foto("07-"+m.Id,r0!=null?r0.gameObject:null,1.6f);
   /* todos vão embora: tem de voltar tudo */
   foreach(var h in Game.Instance.heroes.ToList()) if(h!=null){ Game.Instance.heroes.Remove(h); UnityEngine.Object.Destroy(h.gameObject); } float lim=Time.realtimeSinceStartup+8f; while(Modos.Ativo!=null&&Time.realtimeSinceStartup<lim) yield return null; yield return Arena.Pausa(0.5f);
   bool ok=Modos.Ativo==null&&(vc==null||Est(vc)==e0)&&(arm==null||arm.damage==a0)&&(sp==null||Mathf.Abs(sp.timeToSpawn-t0)<0.01f); A.Prova(ok,"volta ao normal: "+m.Nome,"sem heróis: estoque "+(vc!=null?Est(vc):0)+", dano da armadilha "+(arm!=null?arm.damage:0)+", nascimento "+(sp!=null?sp.timeToSpawn:0).ToString("0.0")+" s"); foreach(var o in new GridObject[]{ven,arm,sp}) if(o!=null) try{ o.Delete(); }catch{}
  }
  Game.Instance.gameMode=Game.GameMode.BUILD; yield return Arena.Pausa(0.5f);
 }
}
}

