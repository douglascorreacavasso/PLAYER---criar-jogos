// Gerado pelo RIP (core/mod-unity-salas.js). Não edite à mão: edite mod.json e gere de novo pelo RIP.
using System; using System.Collections; using System.Collections.Generic; using System.IO; using System.Linq;
using HarmonyLib; using UnityEngine; using Newtonsoft.Json.Linq; using System.Reflection; using System.Reflection.Emit;

namespace RipMod {
using GridObjects = Pooling.GridObjects;
public static class ExploreGuardIL {
 // One query; positive branch consumes the original nullable. Null takes the native failure continuation.
 public static List<CodeInstruction> Inserir(IEnumerable<CodeInstruction> input, ILGenerator gen, MethodInfo busca, FieldInfo outer, MethodInfo falha, FieldInfo room, FieldInfo actor, MethodInfo log, out bool aplicado) {
  var c=input.ToList();aplicado=false;
  if(busca==null||outer==null||falha==null||room==null||actor==null||log==null)return c; if(falha.IsStatic||falha.ReturnType!=typeof(void)||falha.DeclaringType!=outer.FieldType||!falha.GetParameters().Select(p=>p.ParameterType).SequenceEqual(new[]{typeof(bool)})||actor.DeclaringType!=outer.FieldType||room.FieldType!=busca.DeclaringType)return c;
  var n=busca.ReturnType;if(!n.IsGenericType||n.GetGenericTypeDefinition()!=typeof(Nullable<>))return c;
  var value=n.GetProperty("Value").GetGetMethod();var has=n.GetProperty("HasValue").GetGetMethod();
  var indices=Enumerable.Range(0,Math.Max(0,c.Count-3)).Where(i=>c[i].opcode==OpCodes.Callvirt&&Equals(c[i].operand,busca)&&c[i+1].opcode==OpCodes.Stloc_1&&(c[i+2].opcode==OpCodes.Ldloca_S||c[i+2].opcode==OpCodes.Ldloca)&&c[i+3].opcode==OpCodes.Call&&Equals(c[i+3].operand,value)).ToList();
  if(indices.Count!=1)return c;int k=indices[0]+2;var original=c[k];
  int slot=original.operand is LocalBuilder lb?lb.LocalIndex:original.operand is byte bt?bt:original.operand is int it?it:original.operand is sbyte sb?sb:-1;
  var labels=(System.Collections.IList)typeof(CodeInstruction).GetField("labels").GetValue(original);if(slot!=1||labels.Count!=0||original.blocks.Count!=0)return c;
  var ok=gen.DefineLabel();labels.Add(ok);
  c.InsertRange(k,new[]{new CodeInstruction(original.opcode,original.operand),new CodeInstruction(OpCodes.Call,has),new CodeInstruction(OpCodes.Brtrue,ok),
   new CodeInstruction(OpCodes.Ldarg_0),new CodeInstruction(OpCodes.Ldfld,room),new CodeInstruction(OpCodes.Ldarg_0),new CodeInstruction(OpCodes.Ldfld,outer),new CodeInstruction(OpCodes.Ldfld,actor),new CodeInstruction(OpCodes.Call,log),
   new CodeInstruction(OpCodes.Ldarg_0),new CodeInstruction(OpCodes.Ldfld,outer),new CodeInstruction(OpCodes.Ldc_I4_0),new CodeInstruction(OpCodes.Call,falha),new CodeInstruction(OpCodes.Ret)});
  aplicado=true;return c;
 }
}
[HarmonyPatch] static class P_ExploreNulo {
 public static bool Pronto;
 static Type Inner=>typeof(Entity).GetNestedType("<>c__DisplayClass34_1",BindingFlags.NonPublic);
 static Type Outer=>typeof(Entity).GetNestedType("<>c__DisplayClass34_0",BindingFlags.NonPublic);
 static MethodBase TargetMethod(){return Inner==null?null:AccessTools.Method(Inner,"<Explore>b__2");}
 static bool Prepare(){bool ok=typeof(Entity).Module.ModuleVersionId==new Guid("610d4e90-28c7-41f7-ba30-8860f8239d00")&&TargetMethod()!=null&&Outer!=null&&AccessTools.Field(Inner,"CS$<>8__locals1")!=null&&AccessTools.Field(Inner,"room")!=null&&AccessTools.Field(Outer,"<>4__this")!=null&&AccessTools.Method(Outer,"<Explore>b__3",new[]{typeof(bool)})!=null; if(!ok)Debug.LogWarning("RIP Explore guard não aplicado: versão incompatível");return ok;}
 static IEnumerable<CodeInstruction> Transpiler(IEnumerable<CodeInstruction> code,ILGenerator gen){
  var c=ExploreGuardIL.Inserir(code,gen,AccessTools.Method(typeof(Room),"GetRandomPositionInRoom"),AccessTools.Field(Inner,"CS$<>8__locals1"),AccessTools.Method(Outer,"<Explore>b__3",new[]{typeof(bool)}),AccessTools.Field(Inner,"room"),AccessTools.Field(Outer,"<>4__this"),AccessTools.Method(typeof(P_ExploreNulo),"Rastrear"),out bool ok);
  Pronto=ok;if(ok)Debug.Log("RIP Explore guard: padrão nativo validado, desvio de waypoint vazio");else Debug.LogError("RIP Explore guard: padrão IL incompatível; regra nativa preservada");return c;
 }
 static void Rastrear(Room r,Entity e){
  if(!Arena.Ativa)return;
  try{var rs=r!=null?Traverse.Create(r).Field("roomReachablePositions").GetValue<HashSet<Vector3>>():null;var herois=Game.Instance!=null?Game.Instance.heroes.Where(h=>h!=null).ToList():new List<Hero>();
   Debug.Log("RIP-QA Explore replanejou waypoint vazio: ator="+(e!=null?e.GetInstanceID():0)+" sala="+(r!=null?r.GetInstanceID():0)+" posições="+(rs!=null?rs.Count:-1)+" heróis ativos="+herois.Count+" IDs="+string.Join(",",herois.Select(h=>h.GetInstanceID().ToString()).ToArray()));
  }catch(Exception ex){Debug.LogWarning("RIP-QA telemetria Explore indisponível: "+ex.GetType().Name);}
 }
}
public class PortaSala { public int Lado, Cel; public float Centro; public bool Propria; public string Peca=""; }
public class SalaDados {
 public int Id; public string Nome, Modelo, Folha; public Vector2 Tam; public float Altura, AlturaPorta; public bool Corredor, Teleporte, Encaixe, Fixas, Vela, Janela, Descanso, Composto; public float Cura=2f, Comida=5f; public JObject J;
 public List<PortaSala> Portas=new List<PortaSala>(); public int W, D; public float K, Muro; float[] xa, xb, za, zb;
 public int IdPorta { get { return Id*10+1; } } public int IdDescanso { get { return Id*10+2; } }
 static float[] F(JToken t){ return t==null?new float[0]:t.Select(x=>(float)x).ToArray(); }
 public static SalaDados Ler(JObject j){
  var a=(JObject)j["anatomia"]; var t=F(a["tam"]); var s=new SalaDados{J=a,Id=(int)j["id"],Nome=(string)j["nome"],Modelo=(string)a["modelo"],Folha=(string)a["folha"]??"",Tam=new Vector2(t[0],t[1]),Altura=(float)a["altura"],AlturaPorta=(float)a["alturaPorta"],Composto=(bool?)j["composto"]??false,Corredor=(bool)a["corredor"],Teleporte=(bool)a["teleporte"],Encaixe=(bool?)j["encaixe"]??false,Fixas=(bool?)j["portasFixas"]??false,Vela=(bool?)j["vela"]??false,Janela=(bool?)j["janela"]??false,Descanso=(bool?)j["descanso"]??false,Cura=(float?)j["cura"]??2f,Comida=(float?)j["comida"]??5f};
  foreach(var p in a["portas"]) s.Portas.Add(new PortaSala{Lado=(int)p["lado"],Centro=(float)p["centro"],Propria=(bool)p["propria"],Peca=(string)p["peca"]??""}); return s;
 }
 /* a escala sai da porta: porta do cenário = porta normal do jogo. Depois a sala é arredondada para quadrados inteiros,
    e cada porta do cenário é levada para o centro do quadrado mais perto. */
 public void Medir(float alturaJogo,float muro){
  K=alturaJogo/Mathf.Max(1e-4f,AlturaPorta); Muro=muro; W=Mathf.Max(3,Mathf.RoundToInt(Tam.x*K+0.1f)); D=Mathf.Max(3,Mathf.RoundToInt(Tam.y*K+0.1f)); if(Id==910105||Id==910106){W=Mathf.Max(W,7);D=Mathf.Max(D,5);} Eixo(new[]{0,2},Tam.x,W,out xa,out xb); Eixo(new[]{1,3},Tam.y,D,out za,out zb);
 }
 void Eixo(int[] lados,float L,int N,out float[] a,out float[] b){
  float s=N/L; var c=Portas.Where(p=>lados.Contains(p.Lado)).Select(p=>p.Centro).OrderBy(x=>x).ToList(); var g=new List<float>(); foreach(var x in c) if(g.Count==0||(x-g[g.Count-1])*s>0.9f) g.Add(x);
  var alvo=g.Select(x=>Mathf.Clamp(Mathf.FloorToInt(x*s),0,N-1)).ToList(); for(int i=1;i<alvo.Count;i++) if(alvo[i]<alvo[i-1]+2) alvo[i]=alvo[i-1]+2;
  if(alvo.Count>0&&alvo[alvo.Count-1]>N-1){ alvo[alvo.Count-1]=N-1; for(int i=alvo.Count-2;i>=0;i--) if(alvo[i]>alvo[i+1]-2) alvo[i]=alvo[i+1]-2; }
  foreach(var p in Portas) if(lados.Contains(p.Lado)){ int k=0; for(int i=1;i<g.Count;i++) if(Mathf.Abs(g[i]-p.Centro)<Mathf.Abs(g[k]-p.Centro)) k=i; p.Cel=Mathf.Clamp(alvo[k],0,N-1)+1; }
  var A=new List<float>{0f}; var B=new List<float>{0.05f}; for(int i=0;i<g.Count;i++) if(alvo[i]>=0&&g[i]>L*0.02f&&g[i]<L*0.98f){ A.Add(g[i]); B.Add(alvo[i]+0.5f); } A.Add(L); B.Add(N-0.05f); a=A.ToArray(); b=B.ToArray();
 }
 static float Mapa(float x,float[] a,float[] b){ int i=0; while(i<a.Length-2&&x>a[i+1]) i++; return b[i]+(x-a[i])*(b[i+1]-b[i])/Mathf.Max(1e-5f,a[i+1]-a[i]); }
 public float X(float x){ return 1f+Mapa(x,xa,xb); } public float Z(float z){ return 1f+Mapa(z,za,zb); } /* até a porta, a medida é a da porta; o que passa dela é encolhido para caber debaixo do topo do muro do jogo */
 public float Y(float y){ float d=AlturaPorta*1.02f, lim=Mathf.Max(d*K,Muro-0.06f); return (y<=d||Muro<=0||Altura*K<=lim?y*K:d*K+(y-d)*(lim-d*K)/Mathf.Max(1e-4f,Altura-d))+0.02f; }
 public Vector3 P(JToken t){ var f=F(t); return new Vector3(X(f[0]),Y(f[1]),Z(f[2])); }
 public Vector2Int Tamanho { get { return new Vector2Int(W+2,D+2); } }
 public Vector2Int CelLocal(PortaSala p){ return p.Lado==0?new Vector2Int(p.Cel,0):p.Lado==1?new Vector2Int(0,p.Cel):p.Lado==2?new Vector2Int(p.Cel,D+1):new Vector2Int(W+1,p.Cel); }
 public static int AnguloFora(int lado){ return lado==0?180:lado==1?270:lado==2?0:90; }
}

public static class Salas {
 public static readonly Dictionary<int,SalaDados> PorId=new Dictionary<int,SalaDados>(); public static readonly Dictionary<int,string> Ocultos=new Dictionary<int,string>(); static bool lido; public static Door Normal; public static Bounds FolhaNormal;
 public static void LerConfig(){ if(lido) return; lido=true; var f=Path.Combine(Plugin.Pasta,"rip-salas.json"); if(!File.Exists(f)) return; foreach(var j in JArray.Parse(File.ReadAllText(f))){ var s=SalaDados.Ler((JObject)j); PorId[s.Id]=s; if(s.Id==910005||s.Id==910006){var copy=(JObject)j.DeepClone();copy["id"]=s.Id+100;copy["nome"]=s.Composto?"Cozinha/Café retangular interno":"Cozinha/Café retangular";var larger=SalaDados.Ler(copy);PorId[larger.Id]=larger;} } Q44Modules.Load(); }
 public static int Ang(Quaternion q){ return ((Mathf.RoundToInt(q.eulerAngles.y/90f)*90)%360+360)%360; }
 public static Vector2Int Gira(Vector2Int v,int ang){ var r=Preview.Rotation.RotateVector(new Vector2(v.x,v.y),ang); return new Vector2Int(Mathf.RoundToInt(r.x),Mathf.RoundToInt(r.y)); }
 /* a porta normal do jogo: a mais simples, de um quadrado, liberada e barata (nunca a de chefe) */
 public static Door PortaNormal(){
  if(Normal!=null) return Normal;
  var l=GridObjects.all.OfType<Door>().Where(d=>d!=null&&d.GetType()==typeof(Door)&&!Itens.PorId.ContainsKey(d.info.id)&&!Ocultos.ContainsKey(d.info.id)&&d.hinges!=null&&d.hinges.Count>0).OrderBy(d=>d.size.x*d.size.y).ThenBy(d=>d.info.unlocked?0:1).ThenBy(d=>d.info.price).ThenBy(d=>d.info.id).ToList();
  foreach(var d in l) Plugin.Log.LogInfo("RIP: porta candidata "+d.name+" id "+d.info.id+" tamanho "+d.size+" preço "+d.info.price+" liberada "+d.info.unlocked+" folha "+Folha(d).size);
  Normal=l.FirstOrDefault(); if(Normal!=null) FolhaNormal=Folha(Normal); return Normal;
 }
 public static Bounds Folha(Door d){ bool tem=false; var b=new Bounds(Vector3.zero,Vector3.zero); foreach(var h in d.hinges){ if(h==null||h.modelToMove==null) continue; var x=RModelo.Caixa(h.modelToMove.gameObject,d.transform,false); if(x.size.sqrMagnitude<1e-6f) continue; if(!tem){ b=x; tem=true; } else b.Encapsulate(x); } return b; }
 static float muro=-1; /* altura do muro da masmorra, medida na peça do próprio jogo */
 public static float AlturaMuro(){ if(muro>=0) return muro; muro=0; try{ var w=GridObjects.all.OfType<Room>().Where(r=>r!=null&&r.wallPrefab!=null&&!Itens.PorId.ContainsKey(r.info.id)).OrderBy(r=>r.info.price).Select(r=>r.wallPrefab).First(); muro=RModelo.Caixa(w,w.transform,false).max.y; if(muro<0.2f){ var x=w.GetComponent<Wall>(); muro=x.normalWallMesh.bounds.max.y; } }catch(Exception e){ Plugin.Log.LogWarning("RIP: não medi o muro: "+e.Message); } Plugin.Log.LogInfo("RIP: muro do jogo tem "+muro.ToString("0.00")+" de altura"); return muro; }
 /* por que não cabe aqui: o jogo só diz "posição inválida" */
 static string ultimaDica="", chaveDica=""; static float dicaAte=0;
 public static string DicaEncaixe(GridObject g,Vector2Int centro,Quaternion rot){ SalaDados s; if(!PorId.TryGetValue(g.info.id,out s)) return ""; int ang=Ang(rot); var k=g.info.id+":"+centro.x+":"+centro.y+":"+ang; if(k==chaveDica&&Time.unscaledTime<dicaAte)return ultimaDica; chaveDica=k;dicaAte=Time.unscaledTime+0.4f;ultimaDica=" Nenhuma parede compatível encontrada perto. Expanda a masmorra com sala/corredor nativo ligado e depois encaixe o Café ou o composto interior."; for(int r=0;r<=5;r++) for(int x=-r;x<=r;x++) for(int y=-r;y<=r;y++){if(Math.Max(Math.Abs(x),Math.Abs(y))!=r)continue; foreach(int a in new[]{ang,(ang+90)%360,(ang+180)%360,(ang+270)%360}){var pos=centro+new Vector2Int(x,y); if(CabeSala(s,pos,a,false)){ ultimaDica=" Tente célula "+pos+" com rotação "+a+"° (R)."; return ultimaDica; } }}return ultimaDica; }
 public static string Motivo(PreviewObject o){
  var g=o.objectPrefab; if(g==null||g.info==null||!(Itens.PorId.ContainsKey(g.info.id)||Ocultos.ContainsKey(g.info.id))) return null; var oc=Preview.Position.GetOccupiedCells(o.position,g.size,o.rotation);
  if(oc.Item1.Any(c=>!Chao.IsInGrid(c)||Chao.GetCellFromGridPosition(c)==null)) return "Fora do terreno da masmorra";
  if(g is Room){ var sr=g.GetComponent<SalaRip>(); if(sr!=null&&sr.D!=null&&!g.isBuilt&&!Q37Placement.Check(sr.D,o.position,Ang(o.rotation),out var doorReason))return doorReason; int comum=0; foreach(var c in oc.Item1){ bool borda=c.x==oc.Item2.x||c.x==oc.Item3.x||c.y==oc.Item2.y||c.y==oc.Item3.y; int n=Chao.GetCellFromGridPosition(c).GetRoomsCellIsIn().Count; if(!borda&&n>0) return "Está por cima de outra sala. Este cômodo usa parede compartilhada."+DicaEncaixe(g,o.position,o.rotation); if(borda&&Preview.Room.IsPartOfAnotherRoomPerimeter(Chao,c)) comum++; }
   if(comum<3) return "Encoste este cômodo na parede de uma sala."+DicaEncaixe(g,o.position,o.rotation); return "Vire a porta para a parede da sala: aperte R"; }
  if(g is Door) return "Esta porta vai numa parede reta que ainda não tem porta";
  if(oc.Item1.Any(c=>!Preview.Room.IsInsideRoom(Chao,c))) return "Este item vai dentro de uma sala, sem encostar na parede"; return null;
 }
 public static Renderer Tinta(GameObject go){ return go.GetComponentsInChildren<MeshRenderer>(true).FirstOrDefault(r=>r.sharedMaterial!=null&&r.sharedMaterial.HasProperty("_BaseMap")&&!RModelo.Pular(r))??go.GetComponentsInChildren<MeshRenderer>(true).FirstOrDefault(r=>r.sharedMaterial!=null&&!RModelo.Pular(r)); }

 public static void Aplicar(GameObject go,ItemNovo it){
  LerConfig(); SalaDados s; var room=go.GetComponent<Room>(); if(room==null||!PorId.TryGetValue(it.Id,out s)){ Plugin.Log.LogError("RIP: cômodo sem dados: "+it.Nome); return; }
  var porta=PortaNormal(); if(porta==null){ Plugin.Log.LogError("RIP: o jogo não tem porta normal"); return; }
  s.Medir(FolhaNormal.size.y,AlturaMuro()); room.size=s.Tamanho; room.placeable=true;
  var mdl=Q21Kitchen.Choose(s); if(mdl==null) return; var tinta=Tinta(porta.gameObject);
  var dec=new GameObject("RIP_Decor"); dec.layer=go.layer; dec.transform.SetParent(go.transform,false); var m=mdl.Montar(dec.transform,tinta!=null?tinta.sharedMaterial:null); var an=m.GetComponent<AnimadorRip>(); if(an!=null) UnityEngine.Object.DestroyImmediate(an);
  foreach(var mf in m.GetComponentsInChildren<MeshFilter>(true)){ var me=mf.sharedMesh; var v=me.vertices; for(int i=0;i<v.Length;i++) v[i]=new Vector3(s.X(v[i].x)-0.5f,s.Y(v[i].y),s.Z(v[i].z)-0.5f); me.vertices=v; me.RecalculateBounds(); var r=mf.GetComponent<MeshRenderer>(); if(r!=null){ if(r.sharedMaterial.HasProperty("_Cull")) r.sharedMaterial.SetFloat("_Cull",0f); if(s.Vela&&Brilha(r.sharedMaterial)) r.sharedMaterial.SetColor("_EmissionColor",new Color(1.5f,0.85f,0.34f)); } }
  /* folhas das portas que transportam: giram na dobradiça */
  if((bool?)s.J["qa17NativeWall"]==true){
   var wall=GridObjects.all.OfType<Room>().Where(x=>x!=null&&x.wallPrefab!=null&&!Itens.PorId.ContainsKey(x.info.id)).Select(x=>x.wallPrefab).FirstOrDefault();
   var wr=wall!=null?Tinta(wall):null;
   if(wr==null||wr.sharedMaterial==null){room.placeable=false;Plugin.Log.LogError("RIP QA17 Hospital: material nativo de parede nao localizado, construcao bloqueada");}
   else foreach(var renderer in m.GetComponentsInChildren<MeshRenderer>(true))if(renderer.transform.parent!=null&&renderer.transform.parent.name.Contains("DUNGEON_WALL_BIND_"))renderer.sharedMaterial=wr.sharedMaterial;
  }
  foreach(Transform t in m.transform){ if(!t.name.StartsWith("RIP_PORTA_")) continue; var ms=t.GetComponentsInChildren<MeshFilter>(true); if(ms.Length==0) continue; var b=ms[0].sharedMesh.bounds; foreach(var x in ms) b.Encapsulate(x.sharedMesh.bounds); var piv=b.size.x>b.size.z?new Vector3(b.min.x,0,b.center.z):new Vector3(b.center.x,0,b.min.z); foreach(var x in ms){ var v=x.sharedMesh.vertices; for(int i=0;i<v.Length;i++) v[i]-=piv; x.sharedMesh.vertices=v; x.sharedMesh.RecalculateBounds(); } t.localPosition=piv; }
  var c=go.AddComponent<SalaRip>(); c.id=s.Id; c.decor=dec.transform;
  if(s.Fixas) CriarPorta(s,porta); if(s.Descanso) CriarDescanso(s);
  Plugin.Log.LogInfo("RIP: "+s.Nome+" virou cômodo de "+s.Tamanho+" (porta do cenário "+s.AlturaPorta.ToString("0.00")+" = porta do jogo "+FolhaNormal.size.y.ToString("0.00")+", escala "+s.K.ToString("0.000")+", "+s.Portas.Count+" portas)");
 }
 public static bool Brilha(Material m){ return m!=null&&m.HasProperty("_EmissionColor")&&m.IsKeywordEnabled("_EMISSION")&&m.GetColor("_EmissionColor").maxColorComponent>0.5f; }
 static GameObject Clonar(GridObject b,int id,string nome){ var go=UnityEngine.Object.Instantiate(b.gameObject,Itens.Guarda); go.name="RIP_"+id; var g=go.GetComponent<GridObject>(); g.info.id=id; g.info.price=0; g.info.unlocked=true; g.placeable=false; Ocultos[id]=nome; return go; }
 public static void CriarPorta(SalaDados s,Door b){
  var go=Clonar(b,s.IdPorta,"Porta de "+s.Nome); var d=go.GetComponent<Door>(); d.placeable=true;
  if(s.Folha.Length>0&&d.hinges.Count==1){ var mdl=RModelo.Ler(s.Folha); if(mdl!=null){ var alvo=d.hinges[0].modelToMove; var f=Folha(d); var t=Tinta(go); foreach(var r in alvo.GetComponentsInChildren<Renderer>(true)) if(!RModelo.Pular(r)) r.enabled=false;
   var m=mdl.Montar(go.transform,t!=null?t.sharedMaterial:null); var an=m.GetComponent<AnimadorRip>(); if(an!=null) UnityEngine.Object.DestroyImmediate(an); bool dX=f.size.x>=f.size.z; m.transform.localRotation=Quaternion.Euler(0,dX?0:90,0); m.transform.localScale=new Vector3(dX?f.size.x:f.size.z,f.size.y,f.size.y); m.transform.localPosition=new Vector3(f.center.x,f.min.y,f.center.z); foreach(var r in m.GetComponentsInChildren<MeshRenderer>(true)) if(r.sharedMaterial.HasProperty("_Cull")) r.sharedMaterial.SetFloat("_Cull",0f); m.transform.SetParent(alvo,true); } }
  Itens.Publicar(d,s.IdPorta);
 }
 static void CriarDescanso(SalaDados s){
  var b=GridObjects.all.Where(g=>g!=null&&g.placementType==GridObject.PlacementType.InRoom&&g.GetComponent<Campfire>()!=null&&!Ocultos.ContainsKey(g.info.id)&&!Itens.PorId.ContainsKey(g.info.id)).OrderBy(g=>g.info.unlocked?0:1).ThenBy(g=>g.info.price).FirstOrDefault(); if(b==null){ Plugin.Log.LogError("RIP: o jogo não tem acampamento para servir de base"); return; }
  var go=Clonar(b,s.IdDescanso,"Descanso: "+s.Nome); var g0=go.GetComponent<GridObject>(); g0.size=Vector2Int.one; g0.info.luminosity=s.W+s.D+6; var c=go.GetComponent<Campfire>(); var o=b.GetComponent<Campfire>();
  foreach(var r in go.GetComponentsInChildren<Renderer>(true)) if(r.GetComponentInParent<SittingSpot>(true)==null) r.enabled=false; foreach(var x in go.GetComponentsInChildren<Collider>(true)) UnityEngine.Object.DestroyImmediate(x); var alvoInteracao=go.AddComponent<BoxCollider>(); alvoInteracao.isTrigger=true; alvoInteracao.center=new Vector3(0,0.5f,0); alvoInteracao.size=new Vector3(0.4f,1f,0.4f); foreach(var x in go.GetComponentsInChildren<Light>(true)) x.enabled=false; foreach(var x in go.GetComponentsInChildren<ParticleSystem>(true)) if(x.gameObject!=go) x.gameObject.SetActive(false);
  var est=Traverse.Create(c).Field("_dailyStock"); int e0=est.GetValue<int>(); est.SetValue(Mathf.RoundToInt(Mathf.Max(1,e0)*s.Comida)); c.energyPerInterval=Mathf.RoundToInt(o.energyPerInterval*s.Cura); c.healPerInterval=Mathf.Max(1,Mathf.RoundToInt(o.healPerInterval*s.Cura));
  var spots=go.GetComponentsInChildren<SittingSpot>(true).ToList(); int n=s.J["assentos"].Count(); if(n>0&&spots.Count>0){ while(spots.Count<n) spots.Add(UnityEngine.Object.Instantiate(spots[0].gameObject,spots[0].transform.parent).GetComponent<SittingSpot>()); while(spots.Count>n){ UnityEngine.Object.DestroyImmediate(spots[spots.Count-1].gameObject); spots.RemoveAt(spots.Count-1); } }
  c.sittingSpots.Clear(); var dr=go.AddComponent<DescansoRip>(); dr.sala=s.Id; Itens.Publicar(g0,s.IdDescanso);
  Plugin.Log.LogInfo("RIP: descanso de "+s.Nome+": "+spots.Count+" lugares, comida "+e0+" → "+est.GetValue<int>()+", energia "+o.energyPerInterval+" → "+c.energyPerInterval+", cura "+o.healPerInterval+" → "+c.healPerInterval);
 }
 public static bool Pronto { get { return GameManager.state.ToString()=="IN_GAME"&&Game.Instance!=null&&Dungeon.Instance!=null&&(!Game.loadedGame||Modelos.SaveCarregado); } }
 public static FloorGrid Chao { get { return Dungeon.Instance.objects.grid as FloorGrid; } }
 /* a parede inteira de um dos lados de outra sala tem de receber a porta: a célula da porta fica na parede, não no canto */
 public static bool PortaEncaixa(SalaDados s,Vector2Int p,int ang){
  foreach(var d in s.Portas){ if(!d.Propria&&s.Portas.Any(x=>x.Propria)) continue; var c=p+Gira(s.CelLocal(d),ang); var cel=Chao.GetCellFromGridPosition(c); if(cel==null) continue; var w=cel.cellObject as Wall; if(w==null||w.HasDoor()) continue;
   var fora=c+Gira(Vector2Int.up,(SalaDados.AnguloFora(d.Lado)+ang)%360); if(cel.GetRoomsCellIsIn().Any(r=>r.cells.Count>0&&fora.x>r.startPosition.x&&fora.x<r.endPosition.x&&fora.y>r.startPosition.y&&fora.y<r.endPosition.y)) return true; }
  return false;
 }
 public static bool SemContato(SalaDados s,Vector2Int p,int ang){ var o=Preview.Position.GetOccupiedCells(p,s.Tamanho,Quaternion.Euler(0,ang,0)); return o.Item1.All(c=>Chao.IsInGrid(c)&&Chao.GetCellFromGridPosition(c)!=null&&Chao.GetCellFromGridPosition(c).GetRoomsCellIsIn().Count==0&&Chao.GetCellFromGridPosition(c).cellObject==null); }
 public static bool CabeSala(SalaDados s,Vector2Int p,int ang,bool solta){
  var oc=Preview.Position.GetOccupiedCells(p,s.Tamanho,Quaternion.Euler(0,ang,0)); int comum=0; foreach(var c in oc.Item1){ if(!Chao.IsInGrid(c)) return false; var cel=Chao.GetCellFromGridPosition(c); if(cel==null) return false; bool borda=c.x==oc.Item2.x||c.x==oc.Item3.x||c.y==oc.Item2.y||c.y==oc.Item3.y; var rs=cel.GetRoomsCellIsIn(); if(!borda&&rs.Count>0) return false; if(borda&&rs.Count>0){ if(!rs.Any(r=>c.x==r.startPosition.x||c.x==r.endPosition.x||c.y==r.startPosition.y||c.y==r.endPosition.y)) return false; comum++; } }
  bool geometry=(comum>=3&&(solta||PortaEncaixa(s,p,ang)))||(solta&&SemContato(s,p,ang)); return geometry&&Q37Placement.Check(s,p,ang,out _);
 }
 public static bool Fixa(GridObject g){ return g!=null&&g.info!=null&&Ocultos.ContainsKey(g.info.id)&&g is Door; }
 public static void Aviso(string t){ try{ FloatingTextGenerator.Instance.CreateUIFloatingText(t,Input.mousePosition+Vector3.up*85f,FloatingText.Type.NEGATIVE); }catch{} }
}

/* vive em cada cômodo construído (e na prévia dele) */
public class SalaRip : MonoBehaviour {
 public int id; public Transform decor; Room room; float prox; bool montada; Vector2Int ultP=new Vector2Int(-999,0); int ultA=-1; readonly List<Transform> pontos=new List<Transform>(); float portasAte; readonly HashSet<PortaSala> portasProntas=new HashSet<PortaSala>(); readonly Dictionary<PortaSala,Door> portasEmCriacao=new Dictionary<PortaSala,Door>(); public void ArmarPortasNova(){portasAte=Time.unscaledTime+3f;}
 class Visita { public float entrou, quando=-99, visto; public int vezes; } readonly Dictionary<Hero,Visita> visitas=new Dictionary<Hero,Visita>(); public int Transportes; float proxPortal;
 public SalaDados D { get { SalaDados d; Salas.PorId.TryGetValue(id,out d); return d; } }
 public int Ang { get { return Salas.Ang(Sala.GetRotation()); } } public Room Sala { get { if(room==null) room=GetComponent<Room>(); return room; } }
 public Vector2Int Base { get { if(Sala.isBuilt) return Sala.buildPosition; var p=GetComponentInParent<PreviewObject>(); return p!=null?p.position:Vector2Int.zero; } }
 public Vector3 Mundo(Vector3 l){ var o=Salas.Chao.GetGridMetrics().worldPosGridBottomLeft; var b=Base; return o+new Vector3(b.x+0.5f,0,b.y+0.5f)+Quaternion.Euler(0,Ang,0)*new Vector3(l.x-0.5f,l.y,l.z-0.5f); }
 public Vector2Int Cel(PortaSala p){ return Base+Salas.Gira(D.CelLocal(p),Ang); }
 public Wall Parede(PortaSala p){ var c=Salas.Chao.GetCellFromGridPosition(Cel(p)); return c!=null?c.cellObject as Wall:null; }
 public Quaternion Fora(PortaSala p){ return Quaternion.Euler(0,(SalaDados.AnguloFora(p.Lado)+Ang)%360,0); }
 public Vector3 Dentro(PortaSala p,float passo=1f){ var c=D.CelLocal(p); return Mundo(new Vector3(c.x+0.5f,0.05f,c.y+0.5f))-Fora(p)*Vector3.forward*passo; }
 void Posicionar(){ if(decor==null||Salas.Chao==null) return; decor.SetPositionAndRotation(Mundo(new Vector3(0.5f,0,0.5f)),Quaternion.Euler(0,Ang,0)); bool baixa=D.Corredor&&Dungeon.Instance.rooms.lowerWalls; decor.localScale=new Vector3(1,baixa?0.3f:1f,1); }
 void LateUpdate(){ if(D==null||Dungeon.Instance==null) return; Seguro.Rodar("posição do cômodo",Posicionar); }
 public void Ja(){ prox=0; }
 void Update(){
  if(D==null||!Sala.isBuilt||Sala.cells.Count==0) return; if(D.Teleporte&&Time.time>=proxPortal){ proxPortal=Time.time+0.25f; Seguro.Rodar("portas que transportam",Portais); }
  if(Time.unscaledTime<prox||!Salas.Pronto) return; prox=Time.unscaledTime+0.5f; Seguro.Rodar("cômodo",Revisar);
 }
 public void Revisar(){
  if(!montada){ montada=true; Montar(); }
  // QA33: creation expires at 3 s; already returned live native helpers may still be confirmed.
  if(D.Fixas&&!D.Composto){
   bool windowOpen=portasAte>Time.unscaledTime;
   foreach(var p in D.Portas){
    Door pending;bool tracked=portasEmCriacao.TryGetValue(p,out pending);bool livePending=tracked&&pending!=null;
    if(!windowOpen&&tracked&&!livePending){portasEmCriacao.Remove(p);continue;}
    if(Q33DoorWindow.ShouldInspect(windowOpen,livePending))RevisarPortaFixa(p,windowOpen);
   }
  }
  if(D.Fixas&&D.Composto&&portasAte>Time.unscaledTime) foreach(var p in D.Portas){if(portasProntas.Contains(p))continue;var w=Parede(p);if(w==null||w.IsCorner())continue;if(w.HasDoor()){portasProntas.Add(p);continue;}var c=Cel(p);int a=Salas.Ang(Fora(p));if(!Preview.Position.IsValidDoorPosition(Salas.Chao,c,1,a))continue;portasProntas.Add(p);var criado=Erguer(D.IdPorta,c,Fora(p)) as Door;if(criado!=null)Q26DoorOwnership.RecordCreated(this,p,criado);}
  if(D.Descanso){ var g=Sala.allObjects.FirstOrDefault(o=>o!=null&&o.info.id==D.IdDescanso); if(g==null&&GridObjects.byID.ContainsKey(D.IdDescanso)){ var c=Livre(); if(c.HasValue) g=Erguer(D.IdDescanso,c.Value,Quaternion.Euler(0,Ang,0)); } if(g!=null&&(ultP!=Base||ultA!=Ang||g.GetComponent<DescansoRip>().dono!=this)){ ultP=Base; ultA=Ang; g.GetComponent<DescansoRip>().Arrumar(this); } }
  if(D.Teleporte) foreach(var p in D.Portas){ var f=Folha(p); if(f!=null){ var w=Parede(p); bool real=w!=null&&w.HasDoor(); if(f.gameObject.activeSelf==real) f.gameObject.SetActive(!real); } }
 }
 // QA32: external fixed doors only; confirm exact live attachment before marking ready.
 // Retain native-returned reference while it is alive; never build a duplicate during attachment.
 void RevisarPortaFixa(PortaSala p,bool allowCreate){
  if(portasProntas.Contains(p))return;
  var w=Parede(p);if(w==null||w.IsCorner())return;
  var c=Cel(p);var attached=w.myDoor;Door pending;
  portasEmCriacao.TryGetValue(p,out pending);
  bool wallHas=w.HasDoor(),liveAttached=attached!=null,livePending=pending!=null;
  bool exactAttached=liveAttached&&attached.isBuilt&&attached.buildPosition==c;
  bool matches=livePending&&pending.info!=null&&pending.info.id==D.IdPorta;
  bool otherLiveHelper=false;
  if(!wallHas&&!liveAttached&&!livePending)
   otherLiveHelper=Dungeon.Instance.objects.all.OfType<Door>().Any(x=>x!=null&&x.info!=null&&x.info.id==D.IdPorta&&x.buildPosition==c);
  var action=Q32DoorSeedDecision.Decide(true,wallHas,liveAttached,exactAttached,livePending,livePending&&liveAttached&&attached==pending,matches,otherLiveHelper);
  if(action==Q32DoorSeedAction.Wait)return;
  if(action==Q32DoorSeedAction.AcceptExisting||action==Q32DoorSeedAction.AcceptCreated){
   if(action==Q32DoorSeedAction.AcceptCreated&&!Q26DoorOwnership.RecordCreated(this,p,pending))return;
   portasProntas.Add(p);portasEmCriacao.Remove(p);return;
  }
  if(!Q33DoorWindow.MayCreate(allowCreate,portasAte>Time.unscaledTime)||!Preview.Position.IsValidDoorPosition(Salas.Chao,c,1,Salas.Ang(Fora(p))))return;
  var criado=Erguer(D.IdPorta,c,Fora(p)) as Door;
  if(criado==null)return;
  portasEmCriacao[p]=criado;
  RevisarPortaFixa(p,false); // one verification, no second build in the same call
 }
 GridObject Erguer(int gid,Vector2Int c,Quaternion q){ GridObject m; if(!GridObjects.byID.TryGetValue(gid,out m)) return null; var g=Salas.Chao.BuildObject(m,c,q,false); if(g!=null&&!Dungeon.Instance.objects.all.Contains(g)) Dungeon.Instance.objects.AddObject(g,true); return g; }
 Vector2Int? Livre(){ var p0=D.Portas.FirstOrDefault(p=>p.Propria)??D.Portas.FirstOrDefault(); var de=p0!=null?(Vector2)D.CelLocal(p0):new Vector2(1,1); var l=new List<Vector2Int>(); for(int x=1;x<=D.W;x++) for(int y=1;y<=D.D;y++) l.Add(new Vector2Int(x,y)); foreach(var c in l.OrderBy(c=>((Vector2)c-de).sqrMagnitude)){ var g=Base+Salas.Gira(c,Ang); var cel=Salas.Chao.GetCellFromGridPosition(g); if(cel!=null&&cel.cellObject==null) return g; } return null; }
 static int camada=-1;
 public static int Camada(){ if(camada>=0) return camada; int mask=AstarPath.active.data.gridGraph.collision.mask.value; var w=UnityEngine.Object.FindObjectOfType<Wall>(); int c=w!=null?w.gameObject.layer:0; if((mask&(1<<c))==0){ c=0; for(int i=0;i<32;i++) if((mask&(1<<i))!=0){ c=i; break; } } camada=c; return c; }
 void Montar(){
  var L=new List<Vector3>(); if(D.Vela) foreach(var x in D.J["luzes"]) L.Add(D.P(x)); if(D.Vela&&L.Count==0) foreach(var q in new[]{0.25f,0.75f}) L.Add(new Vector3(1.2f,2f,1+D.D*q));
  if(L.Count>0){ L=L.OrderBy(v=>v.x+v.z*1.01f).ToList(); int n=Mathf.Min(4,L.Count); for(int i=0;i<n;i++){ var parte=L.Skip(i*L.Count/n).Take(Mathf.Max(1,(i+1)*L.Count/n-i*L.Count/n)).ToList(); var c=new Vector3(parte.Average(v=>v.x),parte.Average(v=>v.y),parte.Average(v=>v.z)); c+=(new Vector3(1+D.W/2f,c.y,1+D.D/2f)-c).normalized*0.35f; var go=new GameObject("RIP_LuzVela"); go.transform.SetParent(decor,false); go.transform.localPosition=c-new Vector3(0.5f,0,0.5f); var luz=go.AddComponent<Light>(); luz.type=LightType.Point; luz.color=new Color(1f,0.66f,0.3f); luz.range=Mathf.Max(D.W,D.D)*1.1f; luz.intensity=1.5f; luz.shadows=LightShadows.None; go.AddComponent<Chama>().luz=luz; } }
  if(D.Janela) foreach(var j in D.J["janelas"].Take(3)){ var go=new GameObject("RIP_LuzJanela"); go.transform.SetParent(decor,false); int e=(int)j["eixo"], s=(int)j["sentido"]; go.transform.localPosition=D.P(j["pos"])-new Vector3(0.5f,0,0.5f); go.transform.localRotation=Quaternion.LookRotation(new Vector3(e==0?s:0,-0.55f,e==2?s:0)); var luz=go.AddComponent<Light>(); luz.type=LightType.Spot; luz.spotAngle=95; luz.color=new Color(1f,0.95f,0.82f); luz.range=Mathf.Max(D.W,D.D)*2f; luz.intensity=4f; luz.shadows=LightShadows.None; }
  int cam=Camada(); bool tem=false; foreach(var b in D.J["bloqueios"]){ var f=b.Select(x=>(float)x).ToArray(); float x0=D.X(f[0]*D.Tam.x), x1=D.X((f[0]+f[2])*D.Tam.x), z0=D.Z(f[1]*D.Tam.y), z1=D.Z((f[1]+f[3])*D.Tam.y); var go=new GameObject("RIP_Movel"); go.layer=cam; go.transform.SetParent(decor,false); go.transform.localPosition=new Vector3((x0+x1)/2f-0.5f,0.6f,(z0+z1)/2f-0.5f); go.AddComponent<BoxCollider>().size=new Vector3(x1-x0,1.2f,z1-z0); tem=true; }
  if((bool?)D.J["qa17SolidMesh"]==true){
   var verts=new List<Vector3>();var inds=new List<int>();var inv=decor.worldToLocalMatrix;
   foreach(var mf in decor.GetComponentsInChildren<MeshFilter>(true)){
    if(mf.sharedMesh==null)continue;
    var mesh=mf.sharedMesh;var map=inv*mf.transform.localToWorldMatrix;var local=mesh.vertices.Select(v=>map.MultiplyPoint3x4(v)).ToArray();var tris=mesh.triangles;
    for(int n=0;n+2<tris.Length;n+=3){var a=local[tris[n]];var b=local[tris[n+1]];var c=local[tris[n+2]];
     float lo=Mathf.Min(a.y,b.y,c.y),hi=Mathf.Max(a.y,b.y,c.y);
     if(hi<.12f||lo>1.9f||Vector3.Cross(b-a,c-a).sqrMagnitude<1e-10f)continue;
     int k=verts.Count;verts.Add(a);verts.Add(b);verts.Add(c);inds.Add(k);inds.Add(k+1);inds.Add(k+2);
    }
   }
   if(inds.Count>0){var go=new GameObject("RIP_QA17_solid_mesh");go.layer=cam;go.transform.SetParent(decor,false);var mesh=new Mesh();mesh.name="RIP_QA17_solid_mesh";mesh.indexFormat=UnityEngine.Rendering.IndexFormat.UInt32;mesh.SetVertices(verts);mesh.SetTriangles(inds,0);mesh.RecalculateBounds();go.AddComponent<MeshCollider>().sharedMesh=mesh;tem=true;Plugin.Log.LogInfo("RIP QA17 "+D.Nome+" colisao geometrica: "+inds.Count/3+" triangulos; navegacao ainda precisa prova");}
  }
  Posicionar(); if(tem){ Physics.SyncTransforms(); try{ AiSystem.Instance.RecalculatePathfinding(); }catch{} }
 }
 /* ---------- portas que transportam para outra porta do mesmo corredor ---------- */
 public Transform Folha(PortaSala p){ if(p.Peca.Length==0||decor==null) return null; foreach(var t in decor.GetComponentsInChildren<Transform>(true)) if(t.name=="RIP_"+p.Peca) return t; return null; }
 public List<PortaSala> Livres(){ return D.Portas.Where(p=>{ var w=Parede(p); return w==null||!w.HasDoor(); }).ToList(); }
 void Portais(){
  if(Game.Instance==null||Game.Instance.gameMode==Game.GameMode.BUILD) return; var livres=Livres(); if(livres.Count<2) return;
  foreach(var h in Sala.heroesInside.ToList()){ if(h==null||!h.isAlive||h.sitting||h.isBeingCarried) continue; Visita v; if(!visitas.TryGetValue(h,out v)||Time.time-v.visto>8f){ v=new Visita{entrou=Time.time}; visitas[h]=v; } v.visto=Time.time; if(v.vezes>=3||Time.time-v.entrou<0.8f||Time.time-v.quando<5f) continue;
   var perto=livres.OrderBy(p=>Plano(h.transform.position,Dentro(p,0.6f))).First(); if(Plano(h.transform.position,Dentro(perto,0.6f))>1.7f) continue; Transportar(h,perto,livres.Where(p=>p!=perto).ElementAt(UnityEngine.Random.Range(0,livres.Count-1))); v.vezes++; v.quando=Time.time; }
  foreach(var k in visitas.Keys.Where(k=>k==null).ToList()) visitas.Remove(k);
 }
 static float Plano(Vector3 a,Vector3 b){ a.y=b.y=0; return Vector3.Distance(a,b); }
 public void Transportar(Hero h,PortaSala de,PortaSala para){ var d=Dentro(para); d.y=h.transform.position.y; h.transform.position=d; h.transform.rotation=Fora(para)*Quaternion.Euler(0,180,0); try{ h.pathfindingAgent.Teleport(d,true); }catch{} Transportes++; StartCoroutine(Abrir(Folha(de))); StartCoroutine(Abrir(Folha(para))); }
 IEnumerator Abrir(Transform f){ if(f==null) yield break; float t=0; while(t<1.2f&&f!=null){ t+=Time.deltaTime; f.localRotation=Quaternion.Euler(0,Mathf.Sin(Mathf.Clamp01(t/1.2f)*Mathf.PI)*80f,0); yield return null; } if(f!=null) f.localRotation=Quaternion.identity; }
}

/* lugares para sentar: aproveita o acampamento do jogo (comida, energia, animação) nas cadeiras do cenário */
public class DescansoRip : MonoBehaviour {
 public int sala; [NonSerialized] public SalaRip dono; Campfire c; float prox; public float Curado; readonly Dictionary<Entity,Vector3> alturas=new Dictionary<Entity,Vector3>(); readonly List<float> assento=new List<float>(); readonly List<Vector3> locais=new List<Vector3>();
 public Campfire Fogo { get { if(c==null) c=GetComponent<Campfire>(); return c; } }
 public void Arrumar(SalaRip s){ dono=s; assento.Clear(); locais.Clear(); int i=0; var usadas=new HashSet<Pathfinding.GraphNode>(); var porta=s.D.Portas.FirstOrDefault(x=>x.Propria)??s.D.Portas.First(); var origem=AstarPath.active.GetNearest(s.Dentro(porta),Pathfinding.NNConstraint.Walkable).node; foreach(var a in s.D.J["assentos"]){ if(i>=Fogo.sittingSpots.Count) break; var sp=Fogo.sittingSpots[i++]; var l=s.D.P(a["pos"]); var o=a["olha"].Select(x=>(float)x).ToArray(); var rot=Quaternion.Euler(0,s.Ang,0)*Quaternion.LookRotation(new Vector3(o[0],0,o[1])); var seat=s.Mundo(new Vector3(l.x,0.03f,l.z)); locais.Add(seat); Vector3 alvo=seat; Pathfinding.GraphNode melhor=null; float dist=99; foreach(float r in new[]{0.45f,0.8f,1.2f,1.6f}) foreach(int ang in new[]{0,45,-45,90,-90,135,-135,180}){ var cand=seat+Quaternion.Euler(0,ang,0)*rot*Vector3.forward*r; var nn=AstarPath.active.GetNearest(cand,Pathfinding.NNConstraint.Walkable).node; if(nn==null||!nn.Walkable||usadas.Contains(nn)||origem==null||!Pathfinding.PathUtilities.IsPathPossible(origem,nn)) continue; var pos=(Vector3)nn.position; var dm=Vector3.Distance(pos,seat); if(dm<0.2f||dm>1.7f||dm>=dist) continue; melhor=nn;dist=dm;alvo=pos;alvo.y=seat.y; } if(melhor!=null){ usadas.Add(melhor); Debug.Log("RIP-QA cadeira "+i+" posição "+seat+" aproximação "+alvo+" distância "+dist+" área "+melhor.Area); } else Plugin.Log.LogWarning("RIP: sem aproximação caminhável para assento "+i+" de "+s.D.Nome); sp.transform.SetPositionAndRotation(alvo,rot); assento.Add((float)a["topo"]*s.D.K); } }
 bool Sentado(SittingSpot s){ try{ return s.occupant!=null&&s.occupant.anim.GetBool("camping"); }catch{ return false; } }
 void LateUpdate(){
  if(dono==null||Fogo==null) return; Q21Table.TryTeam(Fogo,dono.Sala); if(Fogo.usedStock>0) Fogo.usedStock=0; var agora=new HashSet<Entity>();
  for(int i=0;i<Fogo.sittingSpots.Count&&i<assento.Count;i++){ var s=Fogo.sittingSpots[i]; if(!Sentado(s)) continue; var e=s.occupant; agora.Add(e); if(e.model==null) continue; if(!alturas.ContainsKey(e)) alturas[e]=e.model.localPosition; e.transform.rotation=s.transform.rotation; var delta=locais[i]-e.transform.position; delta.y=assento[i]*0.85f; e.model.localPosition=alturas[e]+e.transform.InverseTransformVector(delta); }
  foreach(var e in alturas.Keys.Where(k=>!agora.Contains(k)).ToList()){ if(e!=null&&e.model!=null){ e.model.localPosition=alturas[e]; } alturas.Remove(e); }
  if(Time.time<prox) return; prox=Time.time+Mathf.Max(0.2f,Fogo.healFrequencyInSeconds); foreach(var e in agora) if(e.health.value<e.health.maxValue){ float v=e.health.value; e.Heal(Fogo.healPerInterval); Curado+=e.health.value-v; }
 }
}

[HarmonyPatch(typeof(Campfire),"HasStock")] static class P_AlimentoIlimitado { static void Postfix(Campfire __instance, ref bool __result){ if(__instance.GetComponent<DescansoRip>()!=null||__instance.GetComponent<CompostoRip>()!=null) __result=true; } }
[HarmonyPatch(typeof(GridObject.Info),"get_name")] static class P_OcultoNome{ static void Postfix(GridObject.Info __instance,ref string __result){ string n; if(__instance!=null&&Salas.Ocultos.TryGetValue(__instance.id,out n)) __result=n; } }
[HarmonyPatch(typeof(GridObject.Info),"get_description")] static class P_OcultoDesc{ static void Postfix(GridObject.Info __instance,ref string __result){ if(__instance!=null&&Salas.PorId.Values.Any(s=>s.Fixas&&!s.Composto&&s.IdPorta==__instance.id)){__result="Porta auxiliar. Quando vinculada ao comodo exterior fixo, nao pode ser apagada isoladamente; portas movidas ou manuais seguem o jogo.";return;} if(__instance!=null&&Salas.Ocultos.ContainsKey(__instance.id)) __result="Já vem com o cômodo. Pode mover, girar e remover esta porta pelas ações nativas."; } }
[HarmonyPatch(typeof(Room),"Place")] static class P_SalaPosta{ static void Postfix(Room __instance){ var s=__instance.GetComponent<SalaRip>(); if(s!=null) s.Ja(); } }
[HarmonyPatch(typeof(PreviewObject),"CheckRoomValid")] static class P_SalaCabe{
 static void Postfix(PreviewObject __instance,ref bool __result){ var s=__instance.objectPrefab!=null?__instance.objectPrefab.GetComponent<SalaRip>():null; if(s==null||s.D==null) return; if(__result&&!__instance.objectPrefab.isBuilt&&!Q37Placement.Check(s.D,__instance.position,Salas.Ang(__instance.rotation),out var doorReason)){ __result=false; __instance.tooltipText="RIP|"+doorReason; return; } if(!s.D.Encaixe)return; bool ok=false; try{ ok=Salas.PortaEncaixa(s.D,__instance.position,Salas.Ang(__instance.rotation)); }catch{} if(!ok&&!Salas.SemContato(s.D,__instance.position,Salas.Ang(__instance.rotation))) __result=false; if(!__result){ var motivo=Salas.Motivo(__instance); if(!string.IsNullOrEmpty(motivo)) __instance.tooltipText="RIP|"+motivo; } } }
[HarmonyPatch(typeof(PreviewObject),"set_tooltipText")] static class P_SalaDica{ static void Prefix(PreviewObject __instance,ref string value){ if(__instance.isValid||string.IsNullOrEmpty(value)) return; string t=null; try{ t=Salas.Motivo(__instance); }catch{} if(t!=null) value="RIP|"+t; } }
[HarmonyPatch(typeof(Localization),"Text",new[]{typeof(string),typeof(string[])})] static class P_TextoRip{ static bool Prefix(string key,ref string __result){ if(key!=null&&key.StartsWith("RIP|")){ __result=key.Substring(4); return false; } return true; } }
/* porta que já vem no cômodo: pode receber outra porta do jogo por cima, mas não pode ser apagada nem levada embora */
// A helper door is a native movable/deletable Door. Seed once only after a new build,
// not on save load. Existing doors are never removed as a side effect of a new preview.
[HarmonyPatch(typeof(FloorGrid),"BuildObject")] static class P_Q18SeedPortas {
 static void Postfix(GridObject __result){if(__result==null||!Salas.Pronto)return;var sala=__result.GetComponent<SalaRip>();if(sala!=null)sala.ArmarPortasNova();var comp=__result.GetComponent<CompostoRip>();if(comp!=null)comp.ArmarPortaNova();}
}
[HarmonyPatch(typeof(Hero),"DestroyOnExitDungeon")] static class P_HeroSaidaQA { static void Prefix(Hero __instance){ if(SalasArena.HeroQA.Contains(__instance.GetInstanceID())) Debug.Log("RIP-QA herói saída "+__instance.GetInstanceID()+" pos="+__instance.transform.position+" reserva="+__instance.sitting); } }
[HarmonyPatch(typeof(Hero),"OnDestroy")] static class P_HeroMorteQA { static void Prefix(Hero __instance){ if(SalasArena.HeroQA.Contains(__instance.GetInstanceID())) Debug.Log("RIP-QA herói destruído "+__instance.GetInstanceID()+" pos="+__instance.transform.position+" vivo="+__instance.isAlive+" hp="+__instance.health.value); } }
// Composto interno: um Campfire nativo e a geometria do cenário, nunca Room dentro de Room.
public class CompostoRip : MonoBehaviour {
 public int id; public Transform decor; bool pronto; float portaAte; bool portaTentada; public void ArmarPortaNova(){portaAte=Time.unscaledTime+3f;} Campfire fogo; GridObject g; readonly List<Vector3> locais=new List<Vector3>(); readonly List<float> alturas=new List<float>(); readonly Dictionary<Entity,Vector3> modelos=new Dictionary<Entity,Vector3>(); public float Curado; public bool RotasProntas; float prox,arrumaDepois; Vector2Int ultima=new Vector2Int(-999,-999); int ultimoAng=-1;
 public SalaDados D { get { SalaDados d; Salas.PorId.TryGetValue(id,out d); return d; } }
 public GridObject G { get { if(g==null)g=GetComponent<GridObject>();return g;} }
 public Campfire F { get { if(fogo==null)fogo=GetComponent<Campfire>();return fogo; } }
 public Vector2Int Base { get { if(G.isBuilt)return G.buildPosition; var p=GetComponentInParent<PreviewObject>();return p!=null?p.position:Vector2Int.zero;} }
 public int Ang { get { var p=GetComponentInParent<PreviewObject>();return !G.isBuilt&&p!=null?Salas.Ang(p.rotation):Salas.Ang(G.GetPosAndRot().Item2); } }
 public static Vector2Int PortaLocal(SalaDados d,PortaSala p){ return d.CelLocal(p)+Salas.Gira(Vector2Int.up,SalaDados.AnguloFora(p.Lado)); }
 public static Vector2Int PortaCel(SalaDados d,PortaSala p,Vector2Int pos,int ang){return pos+Salas.Gira(PortaLocal(d,p),ang);}
 public static Vector3 MundoCel(Vector2Int p){return Salas.Chao.GetGridMetrics().worldPosGridBottomLeft+new Vector3(p.x+0.5f,0.05f,p.y+0.5f);}
 public Vector3 AberturaLocal(){ var p=D.Portas.First(x=>x.Propria); return p.Lado==0?new Vector3(D.X(p.Centro),0,D.Z(0)):p.Lado==1?new Vector3(D.X(0),0,D.Z(p.Centro)):p.Lado==2?new Vector3(D.X(p.Centro),0,D.Z(D.Tam.y)):new Vector3(D.X(D.Tam.x),0,D.Z(p.Centro)); }
 public Vector3 DeltaEncosto(){var p=D.Portas.First(x=>x.Propria); var c=PortaLocal(D,p); var t=new Vector3(c.x+.5f,0,c.y+.5f);return t-AberturaLocal();}
 public Vector3 Mundo(Vector3 l){return MundoCel(Base)+Quaternion.Euler(0,Ang,0)*(new Vector3(l.x-0.5f,l.y-0.05f,l.z-0.5f)+DeltaEncosto());}
 public static bool Valida(SalaDados d,Vector2Int p,int ang,out string motivo){
  motivo=""; if(d==null||Salas.Chao==null){motivo="Sem terreno";return false;}
  var oc=Preview.Position.GetOccupiedCells(p,d.Tamanho,Quaternion.Euler(0,ang,0)).Item1; Room r=null;
  foreach(var c in oc){if(!Salas.Chao.IsInGrid(c)){motivo="Fora do terreno";return false;}var cell=Salas.Chao.GetCellFromGridPosition(c);
   if(cell==null||cell.cellObject!=null||!Preview.Room.IsInsideRoom(Salas.Chao,c)){motivo="Piso ocupado ou fora da sala existente";return false;}
   var rs=cell.GetRoomsCellIsIn(); if(r==null) r=rs.FirstOrDefault();if(r==null||!rs.Contains(r)){motivo="O composto precisa de um único piso compatível";return false;}}
  foreach(var porta in d.Portas.Where(x=>x.Propria)){var cel=PortaCel(d,porta,p,ang); if(!Salas.Chao.IsInGrid(cel))continue;
   var cell=Salas.Chao.GetCellFromGridPosition(cel);var w=cell!=null?cell.cellObject as Wall:null;
   if(w==null||w.IsCorner()||!cell.GetRoomsCellIsIn().Contains(r)||cell.GetRoomsCellIsIn().Count<2)continue;
   if(!w.HasDoor()&&!Preview.Position.IsValidDoorPosition(Salas.Chao,cel,1,(SalaDados.AnguloFora(porta.Lado)+ang)%360))continue;
   var dentro=cel-Salas.Gira(Vector2Int.up,(SalaDados.AnguloFora(porta.Lado)+ang)%360);
   try {var a=AstarPath.active.GetNearest(MundoCel(dentro),Pathfinding.NNConstraint.Walkable).node;var b=AstarPath.active.GetNearest(r.centerPosition,Pathfinding.NNConstraint.Walkable).node;
    if(a==null||b==null||!a.Walkable||!b.Walkable||Vector3.Distance((Vector3)a.position,MundoCel(dentro))>1f||!Pathfinding.PathUtilities.IsPathPossible(a,b)){motivo="Sem acesso caminhável entre a sala e a porta";continue;}}
   catch{motivo="O grafo de navegação ainda não está disponível";continue;}
   return true;
  }
  if(motivo.Length==0)motivo="A porta do composto precisa encostar numa parede real, não no canto, entre salas que permitem passagem. Gire com R.";
  return false;
 }
 public static void Aplicar(GameObject go,ItemNovo it){
  Salas.LerConfig(); SalaDados d; if(!Salas.PorId.TryGetValue(it.Id,out d)||!d.Composto)throw new InvalidOperationException("Ficha de composto ausente");
  var c=go.GetComponent<Campfire>(); var g=go.GetComponent<GridObject>(); if(c==null||g==null||g is Room)throw new InvalidOperationException("Composto deve ser Campfire nativo, não Room");
  var porta=Salas.PortaNormal();if(porta==null)throw new InvalidOperationException("Sem porta normal");
  d.Medir(Salas.FolhaNormal.size.y,Salas.AlturaMuro()); g.size=d.Tamanho;g.placeable=true; if(d.Vela||d.Janela)g.info.luminosity=d.W+d.D+6;
  var tinta=Salas.Tinta(go); var mat=tinta!=null?tinta.sharedMaterial:null;
  foreach(var r in go.GetComponentsInChildren<Renderer>(true))if(r.GetComponentInParent<SittingSpot>(true)==null)r.enabled=false;
  foreach(var x in go.GetComponentsInChildren<Collider>(true))UnityEngine.Object.DestroyImmediate(x);
  var alvo=go.AddComponent<BoxCollider>();alvo.isTrigger=true;alvo.size=new Vector3(.5f,1f,.5f);alvo.center=Vector3.up*.5f;
  foreach(var l in go.GetComponentsInChildren<Light>(true))l.enabled=false;
  foreach(var x in go.GetComponentsInChildren<ParticleSystem>(true))if(x.gameObject!=go)x.gameObject.SetActive(false);
  var spots=go.GetComponentsInChildren<SittingSpot>(true).ToList();int n=d.J["assentos"].Count();if(n>0&&spots.Count==0)throw new InvalidOperationException("Campfire nativo sem assentos");
  while(spots.Count<n)spots.Add(UnityEngine.Object.Instantiate(spots[0].gameObject,spots[0].transform.parent).GetComponent<SittingSpot>());
  while(spots.Count>n){UnityEngine.Object.DestroyImmediate(spots[spots.Count-1].gameObject);spots.RemoveAt(spots.Count-1);}
  c.sittingSpots.Clear(); c.energyPerInterval=Mathf.RoundToInt(c.energyPerInterval*d.Cura);c.healPerInterval=Mathf.Max(1,Mathf.RoundToInt(c.healPerInterval*d.Cura));
  var dec=new GameObject("RIP_InteriorDecor");dec.layer=go.layer;dec.transform.SetParent(go.transform,false);var mdl=Q21Kitchen.Choose(d);if(mdl==null)throw new InvalidOperationException("Modelo do composto ausente");var m=mdl.Montar(dec.transform,mat);var an=m.GetComponent<AnimadorRip>();if(an!=null)UnityEngine.Object.DestroyImmediate(an);
  foreach(var mf in m.GetComponentsInChildren<MeshFilter>(true)){var me=mf.sharedMesh;var v=me.vertices;for(int i=0;i<v.Length;i++)v[i]=new Vector3(d.X(v[i].x)-.5f,d.Y(v[i].y),d.Z(v[i].z)-.5f);me.vertices=v;me.RecalculateBounds();var rr=mf.GetComponent<MeshRenderer>();if(rr!=null&&rr.sharedMaterial.HasProperty("_Cull"))rr.sharedMaterial.SetFloat("_Cull",0f);}
  var rip=go.AddComponent<CompostoRip>();rip.id=d.Id;rip.decor=dec.transform;Salas.CriarPorta(d,porta);
 }
 void LateUpdate(){if(D==null||Dungeon.Instance==null||decor==null||Salas.Chao==null)return;Seguro.Rodar("posição do composto",()=>{decor.SetPositionAndRotation(Mundo(new Vector3(.5f,0,.5f)),Quaternion.Euler(0,Ang,0));});}
 void Update(){if(D==null||!G.isBuilt||G.containingRoom==null||!Salas.Pronto)return; Seguro.Rodar("composto",Revisar);}
 public Wall Parede(){var p=D.Portas.First(x=>x.Propria);var cel=Salas.Chao.GetCellFromGridPosition(PortaCel(D,p,Base,Ang));return cel!=null?cel.cellObject as Wall:null;}
 public void Revisar(){
  if(!pronto){pronto=true;Montar();arrumaDepois=Time.unscaledTime+.8f;}
  if(Time.unscaledTime>=arrumaDepois&&(ultima!=Base||ultimoAng!=Ang||locais.Count!=F.sittingSpots.Count||!RotasProntas)){ultima=Base;ultimoAng=Ang;Arrumar();arrumaDepois=Time.unscaledTime+.5f;}
  var p=D.Portas.FirstOrDefault(x=>x.Propria);if(p!=null&&!portaTentada&&portaAte>Time.unscaledTime){var cell=PortaCel(D,p,Base,Ang);var w=Parede();int a=(SalaDados.AnguloFora(p.Lado)+Ang)%360;if(w!=null&&w.HasDoor())portaTentada=true;if(w!=null&&!w.HasDoor()&&!w.IsCorner()&&Preview.Position.IsValidDoorPosition(Salas.Chao,cell,1,a)&&GridObjects.byID.ContainsKey(D.IdPorta)){portaTentada=true;var door=Salas.Chao.BuildObject(GridObjects.byID[D.IdPorta],cell,Quaternion.Euler(0,a,0),false);if(door!=null&&!Dungeon.Instance.objects.all.Contains(door))Dungeon.Instance.objects.AddObject(door,true);}}
  Q21Table.TryTeam(F,G); F.usedStock=0;
  if(Time.time>=prox){prox=Time.time+Mathf.Max(.2f,F.healFrequencyInSeconds);foreach(var sp in F.sittingSpots){var e=sp.occupant;if(e!=null&&e.anim.GetBool("camping")&&e.health.value<e.health.maxValue){float v=e.health.value;e.Heal(F.healPerInterval);Curado+=e.health.value-v;}}}
  var ativos=new HashSet<Entity>();for(int i=0;i<F.sittingSpots.Count&&i<locais.Count;i++){var sp=F.sittingSpots[i];var e=sp.occupant;if(e==null||!e.anim.GetBool("camping")||e.model==null)continue;ativos.Add(e);if(!modelos.ContainsKey(e))modelos[e]=e.model.localPosition;e.transform.rotation=sp.transform.rotation;var delta=locais[i]-e.transform.position;delta.y=alturas[i]*.85f;e.model.localPosition=modelos[e]+e.transform.InverseTransformVector(delta);}
  foreach(var e in modelos.Keys.Where(x=>!ativos.Contains(x)).ToList()){if(e!=null&&e.model!=null)e.model.localPosition=modelos[e];modelos.Remove(e);}
 }
 void Montar(){decor.SetPositionAndRotation(Mundo(new Vector3(.5f,0,.5f)),Quaternion.Euler(0,Ang,0));int cam=SalaRip.Camada();foreach(var b in D.J["bloqueios"]){var f=b.Select(x=>(float)x).ToArray();float x0=D.X(f[0]*D.Tam.x),x1=D.X((f[0]+f[2])*D.Tam.x),z0=D.Z(f[1]*D.Tam.y),z1=D.Z((f[1]+f[3])*D.Tam.y);var go=new GameObject("RIP_Movel");go.layer=cam;go.transform.SetParent(decor,false);go.transform.localPosition=new Vector3((x0+x1)/2f-.5f,.6f,(z0+z1)/2f-.5f);go.AddComponent<BoxCollider>().size=new Vector3(x1-x0,1.2f,z1-z0);}
  if(D.Vela)foreach(var v in D.J["luzes"].Take(4)){var go=new GameObject("RIP_LuzVela");go.transform.SetParent(decor,false);go.transform.localPosition=D.P(v)-new Vector3(.5f,0,.5f);var luz=go.AddComponent<Light>();luz.type=LightType.Point;luz.color=new Color(1f,.66f,.3f);luz.range=Mathf.Max(D.W,D.D)*1.1f;luz.intensity=1.5f;}
  if(D.Janela)foreach(var v in D.J["janelas"].Take(3)){var go=new GameObject("RIP_LuzJanela");go.transform.SetParent(decor,false);go.transform.localPosition=D.P(v["pos"])-new Vector3(.5f,0,.5f);var luz=go.AddComponent<Light>();luz.type=LightType.Point;luz.color=new Color(1f,.95f,.82f);luz.range=Mathf.Max(D.W,D.D)*1.1f;luz.intensity=2f;}
  Physics.SyncTransforms();try{AiSystem.Instance.RecalculatePathfinding();}catch{}
 }
 void Arrumar(){RotasProntas=false;locais.Clear();alturas.Clear();int i=0;var usados=new HashSet<Pathfinding.GraphNode>();var porta=D.Portas.First(x=>x.Propria);var ent=PortaCel(D,porta,Base,Ang)-Salas.Gira(Vector2Int.up,(SalaDados.AnguloFora(porta.Lado)+Ang)%360);var origem=AstarPath.active.GetNearest(MundoCel(ent),Pathfinding.NNConstraint.Walkable).node;
  foreach(var a in D.J["assentos"]){if(i>=F.sittingSpots.Count)break;var sp=F.sittingSpots[i++];var l=D.P(a["pos"]);var o=a["olha"].Select(x=>(float)x).ToArray();var rot=Quaternion.Euler(0,Ang,0)*Quaternion.LookRotation(new Vector3(o[0],0,o[1]));var seat=Mundo(new Vector3(l.x,.03f,l.z));locais.Add(seat);alturas.Add((float)a["topo"]*D.K);Vector3 alvo=seat;Pathfinding.GraphNode melhor=null;float dist=99;foreach(float r in new[]{.45f,.8f,1.2f,1.6f})foreach(int a0 in new[]{0,45,-45,90,-90,135,-135,180}){var n=AstarPath.active.GetNearest(seat+Quaternion.Euler(0,a0,0)*rot*Vector3.forward*r,Pathfinding.NNConstraint.Walkable).node;if(n==null||!n.Walkable||usados.Contains(n)||origem==null||!Pathfinding.PathUtilities.IsPathPossible(origem,n))continue;var pos=(Vector3)n.position;var dd=Vector3.Distance(pos,seat);if(dd<.2f||dd>1.7f||dd>=dist)continue;melhor=n;dist=dd;alvo=pos;alvo.y=seat.y;}
   if(melhor!=null)usados.Add(melhor);sp.transform.SetPositionAndRotation(alvo,rot);}
  RotasProntas=locais.Count>0&&locais.Count==F.sittingSpots.Count&&usados.Count==locais.Count;
 }
 public void RemoverPorta(){if(!G.isBuilt||D==null)return;var w=Parede();if(w!=null&&w.HasDoor()&&w.myDoor.info.id==D.IdPorta)w.myDoor.Delete();}
}
[HarmonyPatch(typeof(PreviewObject),"CheckPositionValid")] static class P_CompostoCabe {
 static void Postfix(PreviewObject __instance,Grid grid,List<Vector2Int> occupiedCells,ref string tooltip,ref bool __result){if(!__result||__instance.objectPrefab==null)return;var c=__instance.objectPrefab.GetComponent<CompostoRip>();if(c==null)return;string motivo;if(!CompostoRip.Valida(c.D,__instance.position,Salas.Ang(__instance.rotation),out motivo)){__result=false;tooltip="RIP|"+motivo;}}
}
[HarmonyPatch(typeof(Campfire),"get_IsAvailable")] static class P_CompDisponivel { static void Postfix(Campfire __instance,ref bool __result){var c=__instance.GetComponent<CompostoRip>();if(c!=null&&!c.RotasProntas)__result=false;} }
// Helper doors are independent native objects; deleting a compound does not delete user doors.
public static class CompostoArena {
 static readonly List<int> feitos=new List<int>();
 public static void Ligar(){Arena.Antes.Add(new Arena.Extra{Nome="compostos internos",Limite=200,Corpo=Provar});if(!Arena.SomenteConstrucao&&!Arena.SomenteComportamento)Arena.Antes.Add(new Arena.Extra{Nome="referência original",Limite=45,Corpo=ReferenciaOriginal});Arena.Final.Add(new Arena.Extra{Nome="compostos depois de carregar",Limite=30,Corpo=Voltou});}
 static bool GeometriaSala(GridObject model,Vector2Int p,int a){var ch=Salas.Chao;var o=Preview.Position.GetOccupiedCells(p,model.size,Quaternion.Euler(0,a,0));int comum=0;foreach(var c in o.Item1){if(!ch.IsInGrid(c))return false;var cel=ch.GetCellFromGridPosition(c);if(cel==null)return false;bool borda=c.x==o.Item2.x||c.x==o.Item3.x||c.y==o.Item2.y||c.y==o.Item3.y;if(!borda&&cel.GetRoomsCellIsIn().Count>0)return false;if(borda&&cel.GetRoomsCellIsIn().Count>0){if(!Preview.Room.IsPartOfAnotherRoomPerimeter(ch,c))return false;comum++;}}return comum>=3;}
 static bool Previa(GridObject m,Vector2Int p,int ang,out string t){if(Environment.GetCommandLineArgs().Contains("-ripQA43Composite106"))return Q43Visual.NativeRay(m,p,ang,out t);var pv=Dungeon.Instance.objects.preview;pv.SetPreview(m,false);var o=pv.previewObject;o.position=p;o.rotation=Quaternion.Euler(0,ang,0);o.UpdatePosition(Salas.Chao);bool ok=o.isValid;t=o.tooltipText??"";pv.ClearPreview(false);return ok;}
 static GridObject Por(GridObject model,Vector2Int p,int a){var g=Salas.Chao.BuildObject(model,p,Quaternion.Euler(0,a,0),true);if(g!=null&&!Dungeon.Instance.objects.all.Contains(g))Dungeon.Instance.objects.AddObject(g,true);return g;}
 // Native foundation is expanded only from a valid existing wall. Never construct a detached Room.
 static Room Apoio(SalaDados d){var ch=Salas.Chao;var modelos=GridObjects.all.OfType<Room>().Where(r=>r!=null&&r.info!=null&&!Itens.PorId.ContainsKey(r.info.id)&&r.size.x>=d.W+4&&r.size.y>=d.D+4).OrderBy(r=>r.size.x*r.size.y).Take(4).ToList();foreach(var m in modelos)for(int a=0;a<360;a+=90)for(int x=0;x<ch.gridWidth;x++)for(int y=0;y<ch.gridHeight;y++){var p=new Vector2Int(x,y);if(!GeometriaSala(m,p,a))continue;string t;if(!Previa(m,p,a,out t))continue;return Por(m,p,a) as Room;}return null;}
 static bool Achar(SalaDados d,GridObject m,out Vector2Int pos,out int ang,out string ultima){var ch=Salas.Chao;ultima="nenhuma posição";for(int a=0;a<360;a+=90)for(int x=0;x<ch.gridWidth;x++)for(int y=0;y<ch.gridHeight;y++){var p=new Vector2Int(x,y);string t;if(!CompostoRip.Valida(d,p,a,out t)){ultima=t;continue;}if(Previa(m,p,a,out t)){pos=p;ang=a;ultima=t;return true;}ultima=t;}pos=Vector2Int.zero;ang=0;return false;}
 internal static IEnumerator Provar(Arena A){var ds=Salas.PorId.Values.Where(s=>s.Composto).ToList();if(Environment.GetCommandLineArgs().Contains("-ripQA43Composite106"))ds=ds.Where(s=>s.Id==910106).ToList();if(ds.Count==0)yield break;Game.Instance.gameMode=Game.GameMode.BUILD;yield return Arena.Pausa(.5f);
  foreach(var d in ds){GridObject m;if(!GridObjects.byID.TryGetValue(d.Id,out m)){A.Prova(false,"composto registrado: "+d.Nome,"sem prefab");continue;}
   A.Prova(m.GetComponent<Campfire>()!=null&&!(m is Room)&&m.placementType==GridObject.PlacementType.InRoom,"composto nativo: "+d.Nome,"Campfire/GridObject, não Room, "+m.size);
   string t;bool livre=Previa(m,new Vector2Int(2,2),0,out t);A.Prova(!livre,"composto recusa terreno sem acesso: "+d.Nome,t);
   Vector2Int p;int a;bool achou=Achar(d,m,out p,out a,out t);if(!achou){var apoio=Apoio(d);A.Prova(apoio!=null,"perímetro de acesso nativo: "+d.Nome,apoio!=null?"sala de apoio criada pela própria prévia nativa, "+apoio.size:"sem posição de expansão conectada");if(apoio!=null){try{AiSystem.Instance.RecalculatePathfinding();}catch{}yield return Arena.Pausa(1.2f);achou=Achar(d,m,out p,out a,out t);}}
   A.Prova(achou,"prévia interna compatível: "+d.Nome,achou?"prévia nativa verde em "+p+" rotação "+a:"sem terreno compatível: "+t);if(!achou)continue;
   var wcell=CompostoRip.PortaCel(d,d.Portas.First(x=>x.Propria),p,a);var w0=Salas.Chao.GetCellFromGridPosition(wcell).cellObject as Wall;int nRooms=Dungeon.Instance.objects.rooms.Count;var roomAntes=Salas.Chao.GetCellFromGridPosition(p).GetRoomsCellIsIn().FirstOrDefault();float luzAntes=roomAntes!=null?roomAntes.luminosity:0;var g=Por(m,p,a);yield return Arena.Pausa(1.5f);var c=g!=null?g.GetComponent<CompostoRip>():null;
   bool ok=c!=null&&g.isBuilt&&g.containingRoom!=null&&Dungeon.Instance.objects.rooms.Count==nRooms;A.Prova(ok,"composto construído sem sala aninhada: "+d.Nome,ok?"GridObject real, "+g.size+", dentro de sala já existente":"não colocou");if(!ok)continue;
   feitos.Add(d.Id);A.Feito(d.Id,g);var wall=c.Parede();A.Prova(w0!=null&&wall!=null&&wall.HasDoor(),"porta filha nativa: "+d.Nome,"parede em "+wcell+" agora tem porta real="+(wall!=null&&wall.HasDoor()));
   bool sobre=Previa(m,p,a,out t);A.Prova(!sobre,"composto recusa sobreposição: "+d.Nome,t);
   var colisores=c.decor.GetComponentsInChildren<BoxCollider>().Where(x=>x.name=="RIP_Movel").ToList();A.Prova(colisores.Count>0&&colisores.All(x=>!x.isTrigger&&x.enabled),"composto sólidos: "+d.Nome,colisores.Count+" colisores reais");
   A.Prova(c.F.sittingSpots.Count==d.J["assentos"].Count()&&c.F.sittingSpots.Count>0,"composto assentos nativos: "+d.Nome,c.F.sittingSpots.Count+" lugares");
   A.Prova(c.decor.GetComponentsInChildren<Light>().Length>0&&g.info.luminosity>0&&g.containingRoom.luminosity>luzAntes,"composto luzes: "+d.Nome,c.decor.GetComponentsInChildren<Light>().Length+" luzes; registro nativo "+g.info.luminosity+"; sala "+luzAntes.ToString("0.00")+" -> "+g.containingRoom.luminosity.ToString("0.00"));
   var abertura=c.Mundo(c.AberturaLocal());var nat=CompostoRip.MundoCel(wcell);abertura.y=nat.y;float desal=Vector3.Distance(abertura,nat);A.Prova(desal<.1f,"alinhamento abertura e porta: "+d.Nome,desal.ToString("0.000")+" células da abertura ao centro de parede; modelo rígido, sem escala adicional");
   foreach(var n0 in GridObjects.all.Where(z=>z!=null&&z.info!=null&&!Itens.PorId.ContainsKey(z.info.id)&&!Salas.Ocultos.ContainsKey(z.info.id)&&z.GetComponent<Campfire>()!=null)){var cf0=n0.GetComponent<Campfire>();Debug.Log("RIP-QA referência nativa "+n0.info.name+" ("+n0.name+") energia="+cf0.energyPerInterval+" cura="+cf0.healPerInterval+" comida="+cf0.dailyStock); }
   var dp=d.Portas.First(x=>x.Propria);var fora=Salas.Gira(Vector2Int.up,(SalaDados.AnguloFora(dp.Lado)+a)%360);var ladoFora=wcell+fora;var ladoDentro=wcell-fora;yield return Arena.Pausa(1.2f);var start=AstarPath.active.GetNearest(CompostoRip.MundoCel(ladoFora),Pathfinding.NNConstraint.Walkable).node;var end=AstarPath.active.GetNearest(CompostoRip.MundoCel(ladoDentro),Pathfinding.NNConstraint.Walkable).node;bool ligado=start!=null&&end!=null&&Pathfinding.PathUtilities.IsPathPossible(start,end);A.Prova(ligado&&c.RotasProntas,"acesso e rotas aos assentos: "+d.Nome,"grafo atravessa a parede="+ligado+", "+c.F.sittingSpots.Count+" aproximações prontas="+c.RotasProntas);
   yield return A.Foto("07-composto-"+d.Id,c.decor.gameObject,1.25f,true);
   if(Arena.SomenteConstrucao){A.Nota("composto: trajetória, assento e cura fora do escopo construção");}else if(ligado&&c.RotasProntas){ Game.Instance.gameMode=Game.GameMode.PLAY;Game.Instance.dateTimeManager.timeMode=DateTimeManager.TimeMode.Default;if(!Game.Instance.dateTimeManager.dayStarted)Game.Instance.dateTimeManager.StartNewDay();yield return Arena.Pausa(.5f);var outra=Salas.Chao.GetCellFromGridPosition(ladoFora).GetRoomsCellIsIn().FirstOrDefault(r=>r!=g.containingRoom);var hs=new List<Hero>();var inic=new Dictionary<Hero,Vector3>();var atravessaram=new HashSet<int>();var sentaram=new HashSet<int>();var moveram=new HashSet<int>();int max=0,amostras=0,colisao=0;float cura0=c.Curado;var fol=wall.myDoor.hinges.FirstOrDefault();Quaternion folha0=fol!=null&&fol.modelToMove!=null?fol.modelToMove.localRotation:Quaternion.identity;float aberturaMax=0;for(int i=0;i<c.F.sittingSpots.Count;i++){var h=Arena.Guerreiro();if(h==null)continue;hs.Add(h);SalasArena.HeroQA.Add(h.GetInstanceID());yield return null;var pos=CompostoRip.MundoCel(ladoFora)+new Vector3((i%2-.5f)*.15f,0,(i/2-.5f)*.15f);h.transform.position=pos;h.pathfindingAgent.Teleport(pos,true);if(outra!=null){h.currentlyInRoom=outra;if(!outra.heroesInside.Contains(h))outra.heroesInside.Add(h);}h.health.value=h.health.maxValue*.6f;h.Energy.value=(int)(h.Energy.maxValue*.5f);inic[h]=h.transform.position;h.Interact(c.F,null);yield return null;}float ate=Time.realtimeSinceStartup+25;while(Time.realtimeSinceStartup<ate){if(fol!=null&&fol.modelToMove!=null)aberturaMax=Mathf.Max(aberturaMax,Quaternion.Angle(folha0,fol.modelToMove.localRotation));foreach(var h in hs){if(h==null)continue;int hid=h.GetInstanceID();if(h.currentlyInRoom==g.containingRoom||PathfindingUtils.Instance.InSameRoom(h.transform.position,g.containingRoom.centerPosition))atravessaram.Add(hid);if(Vector3.Distance(h.transform.position,inic[h])>.25f){moveram.Add(hid);if(!h.anim.GetBool("camping")){amostras++;var x=h.transform.position;x.y=c.decor.position.y+.6f;if(colisores.Any(b=>{var v=b.transform.InverseTransformPoint(x);return Mathf.Abs(v.x)<b.size.x*.5f-.12f&&Mathf.Abs(v.z)<b.size.z*.5f-.12f;}))colisao++;}}}int n=c.F.sittingSpots.Count(sp=>{if(sp.occupant==null||!sp.occupant.anim.GetBool("camping"))return false;sentaram.Add(sp.occupant.GetInstanceID());return true;});max=Mathf.Max(max,n);if(max==c.F.sittingSpots.Count&&c.Curado>cura0)break;yield return Arena.Pausa(.1f);}A.Prova(atravessaram.Count==hs.Count&&hs.Count==4,"entrada pela porta composta: "+d.Nome,atravessaram.Count+"/"+hs.Count+" entraram; ângulo máximo da porta "+aberturaMax.ToString("0.0")+"°");A.Prova(amostras>0&&colisao==0&&moveram.Count>0,"trajetória composta sólida: "+d.Nome,colisao+" de "+amostras+" amostras; "+moveram.Count+" moveram");A.Prova(max==4&&sentaram.Count==4,"sentados composto: "+d.Nome,max+" simultâneos; "+sentaram.Count+" IDs realmente animados");A.Prova(c.Curado>cura0,"cura composto: "+d.Nome,(c.Curado-cura0).ToString("0.0")+" HP reais enquanto sentados");yield return A.Foto("07-composto-sentados-"+d.Id,c.decor.gameObject,1.25f);float liberaAte=Time.realtimeSinceStartup+25f;while(Game.Instance.heroes.Any(h=>h!=null)&&Time.realtimeSinceStartup<liberaAte)yield return Arena.Pausa(.2f);A.Prova(hs.All(h=>h==null),"ciclo nativo do composto antes de BUILD",hs.Count(h=>h==null)+"/"+hs.Count+" saíram naturalmente; sem apagar heróis");if(!A.Quiescencia(Game.Instance.heroes.Count(h=>h!=null),0,"Café composto após espera legítima"))yield break;yield return Arena.Pausa(.5f);Game.Instance.gameMode=Game.GameMode.BUILD; }else{A.Prova(false,"entrada pela porta composta: "+d.Nome,"sem rota validada");A.Prova(false,"sentados composto: "+d.Nome,"sem rota validada");A.Prova(false,"cura composto: "+d.Nome,"sem rota validada");}
  }
 }
 // Comparator uses an original positive nominal healing Campfire, never the mod. Health/energy measured during native animation.
 static IEnumerator ReferenciaOriginal(Arena A){
  var modelo=GridObjects.all.Where(g=>g!=null&&g.info!=null&&!Itens.PorId.ContainsKey(g.info.id)&&!Salas.Ocultos.ContainsKey(g.info.id)&&g.placementType==GridObject.PlacementType.InRoom&&g.GetComponent<Campfire>()!=null&&g.GetComponent<Campfire>().healPerInterval>0).OrderByDescending(g=>g.GetComponent<Campfire>().healPerInterval).FirstOrDefault();
  if(modelo==null){A.Prova(false,"referência original positiva","nenhum Campfire original com cura nominal positiva");yield break;}
  Game.Instance.gameMode=Game.GameMode.BUILD;yield return Arena.Pausa(.3f);var ch=Salas.Chao;GridObject g=null;foreach(var r in Dungeon.Instance.objects.rooms.ToList()){if(r==null)continue;foreach(var cell in r.cells){var pos=cell.GetPosition();string t;if(!Preview.Room.IsInsideRoom(ch,pos)||!Previa(modelo,pos,0,out t))continue;g=Por(modelo,pos,0);break;}if(g!=null)break;}
  if(g==null){A.Prova(false,"referência original positiva","sem piso legal para "+modelo.info.name);yield break;}
  var cf=g.GetComponent<Campfire>();yield return Arena.Pausa(.7f);Game.Instance.gameMode=Game.GameMode.PLAY;Game.Instance.dateTimeManager.timeMode=DateTimeManager.TimeMode.Default;if(!Game.Instance.dateTimeManager.dayStarted)Game.Instance.dateTimeManager.StartNewDay();yield return Arena.Pausa(.4f);
  var h=Arena.Guerreiro();if(h==null){A.Prova(false,"referência original positiva","sem herói");g.Delete();yield break;}yield return null;var pos0=g.containingRoom.centerPosition;h.transform.position=pos0;h.pathfindingAgent.Teleport(pos0,true);h.currentlyInRoom=g.containingRoom;if(!g.containingRoom.heroesInside.Contains(h))g.containingRoom.heroesInside.Add(h);h.health.value=h.health.maxValue*.6f;h.Energy.value=(int)(h.Energy.maxValue*.5f);bool fimInteracao=false;h.Interact(cf,ok=>fimInteracao=true);
  float ate=Time.realtimeSinceStartup+18;while(h!=null&&!h.anim.GetBool("camping")&&Time.realtimeSinceStartup<ate)yield return Arena.Pausa(.1f);
  if(h==null||!h.anim.GetBool("camping"))A.Prova(false,"referência original positiva",modelo.info.name+" sem animação sentada");
  else {float hp=h.health.value;int en=h.Energy.value;float t0=Time.time;float dur=2.5f+Mathf.Max(.2f,cf.healFrequencyInSeconds);while(h!=null&&h.anim.GetBool("camping")&&Time.time-t0<dur)yield return null;bool mediu=h!=null&&Time.time-t0>=dur&&h.Energy.value>en;A.Prova(mediu,"referência original positiva",modelo.info.name+"; intervalo "+cf.healFrequencyInSeconds.ToString("0.00")+"s, nominal HP "+cf.healPerInterval+" energia "+cf.energyPerInterval+"; observado HP "+(h!=null?h.health.value-hp:0).ToString("0.0")+" energia "+(h!=null?h.Energy.value-en:0)+"; não identificado como taverna pedida");}
  float fimAte=Time.realtimeSinceStartup+25f;while(h!=null&&Time.realtimeSinceStartup<fimAte)yield return Arena.Pausa(.2f);A.Nota("referência deixada no ciclo nativo; callback="+fimInteracao);A.Prova(h==null,"ciclo nativo referência antes de BUILD",h==null?"herói saiu naturalmente":"herói ainda ativo");if(!A.Quiescencia(h!=null?1:0,h!=null&&!fimInteracao?1:0,"referência original"))yield break;yield return Arena.Pausa(.5f);Game.Instance.gameMode=Game.GameMode.BUILD;yield return Arena.Pausa(.3f);
 }
 static IEnumerator Voltou(Arena A){yield return Arena.Pausa(1);foreach(var id in feitos){var l=Dungeon.Instance.objects.all.Where(g=>g!=null&&g.isBuilt&&g.info.id==id).ToList();bool ok=l.Count==1&&l[0].GetComponent<CompostoRip>()!=null&&l[0].GetComponent<CompostoRip>().Parede()!=null&&l[0].GetComponent<CompostoRip>().Parede().HasDoor();A.Prova(ok,"composto volta do save "+id,l.Count+" instâncias e porta="+ok);}}
}
/* ---------- provas da arena ---------- */
public static class SalasArena { public static readonly HashSet<int> HeroQA=new HashSet<int>();
 public static void Ligar(){ Arena.Antes.Add(new Arena.Extra{Nome="cômodos 3D",Limite=480,Corpo=Provar}); Arena.Final.Add(new Arena.Extra{Nome="cômodos depois de carregar",Limite=30,Corpo=Voltou}); CompostoArena.Ligar(); }
 static readonly List<int> feitas=new List<int>();
 static bool PreviaNativa(GridObject m,Vector2Int p,int a){var pv=Dungeon.Instance.objects.preview;try{pv.SetPreview(m,false);var o=pv.previewObject;o.position=p;o.rotation=Quaternion.Euler(0,a,0);o.UpdatePosition(Salas.Chao);return o.isValid;}finally{pv.ClearPreview(false);}}
 static Room Erguer(SalaDados s,int[] angs,out string onde){
  onde=""; var ch=Salas.Chao; GridObject m; if(!GridObjects.byID.TryGetValue(s.Id,out m)) return null;
  foreach(var solta in s.Encaixe?new[]{false}:new[]{false,true}) foreach(var a in angs) for(int x=0;x<ch.gridWidth;x++) for(int y=0;y<ch.gridHeight;y++){ var p=new Vector2Int(x,y); if(!Salas.CabeSala(s,p,a,solta)||!PreviaNativa(m,p,a)) continue; var r=ch.BuildObject(m,p,Quaternion.Euler(0,a,0),true) as Room; if(r==null) continue; if(!Dungeon.Instance.objects.all.Contains(r)) Dungeon.Instance.objects.AddObject(r,true); onde="em "+p+" girado "+a+"°"; return r; }
  return null;
 }
 /* o mesmo que a pessoa faz com o mouse: a prévia no lugar errado tem de dizer o motivo, e no lugar certo tem de ficar verde e alinhada */
 static IEnumerator Previa(Arena A,SalaDados s){
  var ch=Salas.Chao; var m=GridObjects.byID[s.Id]; Vector2Int? bom=null; int ang=0; foreach(var a in new[]{0,90,180,270}) for(int x=0;x<ch.gridWidth&&!bom.HasValue;x++) for(int y=0;y<ch.gridHeight&&!bom.HasValue;y++) if(Salas.CabeSala(s,new Vector2Int(x,y),a,!s.Encaixe)&&PreviaNativa(m,new Vector2Int(x,y),a)){ bom=new Vector2Int(x,y); ang=a; } if(!bom.HasValue) yield break;
  var pv=Dungeon.Instance.objects.preview; pv.SetPreview(m,false); var o=pv.previewObject; yield return null; var dentro=Dungeon.Instance.objects.rooms.First(r=>r!=null&&r.cells.Count>0); o.position=dentro.startPosition+Vector2Int.one; o.UpdatePosition(ch); bool mau=!o.isValid; string t=o.tooltipText??"";
  o.position=bom.Value; o.UpdatePosition(ch); o.rotation=Quaternion.Euler(0,ang,0); o.UpdatePosition(ch); yield return null; yield return null; var c=o.GetComponentInChildren<SalaRip>(true); float erro=99; if(c!=null&&c.decor!=null){ var b=new Bounds(); bool tem=false; foreach(var r in c.decor.GetComponentsInChildren<MeshRenderer>()){ if(!tem){ b=r.bounds; tem=true; } else b.Encapsulate(r.bounds); } var h=o.highlightPlane.position; erro=new Vector2(b.center.x-h.x,b.center.z-h.z).magnitude; }
  A.Prova(o.isValid&&erro<1.1f,"prévia: "+s.Nome,(o.isValid?"fica verde encostado na parede, do lado de fora":"não aceitou a posição: "+o.tooltipText)+", desenho a "+erro.ToString("0.0")+" quadrado do lugar"); A.Prova(mau&&t.StartsWith("RIP|"),"motivo quando não cabe: "+s.Nome,t.Replace("RIP|","")); Vector2Int? livre=null; for(int x=2;x<ch.gridWidth-s.W-3&&!livre.HasValue;x++) for(int y=2;y<ch.gridHeight-s.D-3&&!livre.HasValue;y++){ var pc=new Vector2Int(x,y); if(Salas.SemContato(s,pc,ang)) livre=pc; } if(livre.HasValue){ o.position=livre.Value; o.UpdatePosition(ch); yield return null; A.Prova(o.isValid,"prévia terreno livre: "+s.Nome,"posição "+livre.Value+" | "+(o.tooltipText??"")); } else A.Prova(false,"prévia terreno livre: "+s.Nome,"sem terreno livre suficiente na arena"); pv.ClearPreview(false); yield return null;
 }
 static bool NoMovel(SalaRip c,Vector3 p){ p.y=c.decor.position.y+0.6f; foreach(var b in c.decor.GetComponentsInChildren<BoxCollider>()) if(b.name=="RIP_Movel"){ var q=b.transform.InverseTransformPoint(p); var m=b.size/2f; if(Mathf.Abs(q.x)<m.x-0.12f&&Mathf.Abs(q.z)<m.z-0.12f) return true; } return false; }
 static IEnumerator Provar(Arena A){
  Game.Instance.gameMode=Game.GameMode.BUILD; yield return Arena.Pausa(0.4f);
  foreach(var s in Salas.PorId.Values.Where(x=>!x.Composto).OrderBy(x=>x.Encaixe?0:1)){
   yield return Previa(A,s); string onde; var r=Erguer(s,new[]{0,90,180,270},out onde); if(r==null){ A.Prova(false,"cômodo: "+s.Nome,"não coube no terreno ("+s.Tamanho+")"); continue; }
   yield return Arena.Pausa(1.2f); var c=r.GetComponent<SalaRip>(); A.Feito(s.Id,r); feitas.Add(s.Id); int portas=s.Portas.Count(p=>{ var w=c.Parede(p); return w!=null&&w.HasDoor(); });
   A.Prova(r.isBuilt&&c.decor!=null,"cômodo: "+s.Nome,"construído "+onde+", ocupa "+r.size+" com paredes do jogo em volta, "+r.info.price+" moedas"); A.Prova(Mathf.Abs(s.AlturaPorta*s.K-Salas.FolhaNormal.size.y)<0.02f,"medida da porta: "+s.Nome,"porta do cenário "+(s.AlturaPorta*s.K).ToString("0.00")+" = porta normal do jogo "+Salas.FolhaNormal.size.y.ToString("0.00"));
   { float alto=c.decor.GetComponentsInChildren<MeshRenderer>().Max(x=>x.bounds.max.y)-c.decor.position.y; A.Prova(Salas.AlturaMuro()>0&&alto<=Salas.AlturaMuro()+0.03f,"não passa do muro: "+s.Nome,"cenário com "+alto.ToString("0.00")+" de altura, muro com "+Salas.AlturaMuro().ToString("0.00")); }
   if(s.Fixas){ var pf=s.Portas.Select(p=>c.Parede(p)).Where(w=>w!=null&&w.HasDoor()).Select(w=>w.myDoor).ToList(); var det=portas+" de "+s.Portas.Count+" portas já no lugar"; A.Prova(portas==s.Portas.Count,"portas prontas: "+s.Nome,det);
    if(pf.Count>0){ bool fora=pf.All(d=>Vector3.Dot(d.transform.forward,(d.transform.position-r.centerPosition).normalized)>-0.05f); A.Prova(fora,"portas para fora: "+s.Nome,fora?"todas viradas para fora":"alguma virada para dentro"); var ownedSlot=s.Portas.FirstOrDefault(q=>{var w=c.Parede(q);return w!=null&&w.HasDoor()&&w.myDoor!=null&&w.myDoor.buildPosition==c.Cel(q)&&Q26DoorOwnership.IsProtected(w.myDoor);}); A.Nota("QA35 broad owned slot: "+(ownedSlot!=null?s.Portas.IndexOf(ownedSlot).ToString():"none")); A.Prova(false,"porta não se apaga: "+s.Nome,"UNTESTABLE: dedicated fresh delete fixture required; broad reload not contaminated"); } }
   if(s.Encaixe){ var ps=s.Portas.First(p=>p.Propria); var viz=Salas.Chao.GetCellFromGridPosition(c.Cel(ps)).GetRoomsCellIsIn().Count; A.Prova(viz==2,"encaixe: "+s.Nome,"a porta abriu o buraco na parede entre "+viz+" salas"); }
   if(s.Teleporte&&!Arena.SomenteConstrucao){ var h=Arena.Guerreiro(); Game.Instance.gameMode=Game.GameMode.PLAY; yield return Arena.Pausa(0.3f); var de=c.Livres()[0]; h.transform.position=c.Dentro(de); try{ h.pathfindingAgent.Teleport(h.transform.position,true); }catch{} h.currentlyInRoom=r; if(!r.heroesInside.Contains(h)) r.heroesInside.Add(h); var p0=h.transform.position; float f=Time.realtimeSinceStartup+8f; while(c.Transportes==0&&Time.realtimeSinceStartup<f) yield return null; A.Prova(c.Transportes>0,"transporta: "+s.Nome,"o guerreiro saiu de uma porta e apareceu em outra a "+Vector3.Distance(p0,h.transform.position).ToString("0.0")+" quadrados"); yield return A.Foto("06-"+s.Id+"-transporte",r.gameObject,1.05f);
    float saiAte=Time.realtimeSinceStartup+25f;while(Game.Instance.heroes.Any(z=>z!=null)&&Time.realtimeSinceStartup<saiAte)yield return Arena.Pausa(.2f);int vivos=Game.Instance.heroes.Count(z=>z!=null);A.Prova(vivos==0,"ciclo nativo teleporte antes de BUILD",vivos+" atores ativos");if(!A.Quiescencia(vivos,0,"teleporte antes de BUILD"))yield break; Game.Instance.gameMode=Game.GameMode.BUILD; yield return Arena.Pausa(0.3f); int n0=c.Livres().Count; Door real=null; foreach(var p in c.Livres()){ var w=c.Parede(p); if(w==null||w.IsCorner()||!Preview.Position.IsValidDoorPosition(Salas.Chao,c.Cel(p),1,Mathf.RoundToInt(c.Fora(p).eulerAngles.y))) continue; real=Salas.Chao.BuildObject(Salas.PortaNormal(),c.Cel(p),c.Fora(p),false) as Door; Dungeon.Instance.objects.AddObject(real,true); break; } yield return Arena.Pausa(0.9f); A.Prova(real!=null&&c.Livres().Count==n0-1,"porta do jogo por cima: "+s.Nome,"com uma porta real, sobram "+c.Livres().Count+" de "+n0+" que transportam"); }
   if(s.Descanso){ var g=r.allObjects.FirstOrDefault(o=>o!=null&&o.info.id==s.IdDescanso); var cf=g!=null?g.GetComponent<Campfire>():null; A.Prova(cf!=null&&cf.sittingSpots.Count==s.J["assentos"].Count(),"lugares: "+s.Nome,cf!=null?cf.sittingSpots.Count+" lugares, comida para "+cf.dailyStock+" por dia, energia "+cf.energyPerInterval+" por vez":"o descanso não apareceu");
    if(cf!=null){ int velho=cf.usedStock; cf.usedStock=cf.dailyStock+1; A.Prova(cf.HasStock(),"comida ilimitada: "+s.Nome,"estoque continua disponível mesmo acima da capacidade nominal"); cf.usedStock=velho; } var bas=GridObjects.all.Where(o=>o!=null&&!Salas.Ocultos.ContainsKey(o.info.id)&&!Itens.PorId.ContainsKey(o.info.id)&&o.placementType==GridObject.PlacementType.InRoom&&o.GetComponent<Campfire>()!=null).OrderBy(o=>o.info.unlocked?0:1).ThenBy(o=>o.info.price).First().GetComponent<Campfire>(); if(cf!=null){ int b0=Traverse.Create(bas).Field("_dailyStock").GetValue<int>(), b1=Traverse.Create(cf).Field("_dailyStock").GetValue<int>(); A.Prova(b1==Mathf.RoundToInt(b0*s.Comida)&&cf.energyPerInterval==Mathf.RoundToInt(bas.energyPerInterval*s.Cura),"números: "+s.Nome,"comida "+b0+" → "+b1+", energia "+bas.energyPerInterval+" → "+cf.energyPerInterval+", cura "+bas.healPerInterval+" → "+cf.healPerInterval);
     if(!Arena.SomenteConstrucao){Game.Instance.gameMode=Game.GameMode.PLAY; Game.Instance.dateTimeManager.timeMode=DateTimeManager.TimeMode.Default; if(!Game.Instance.dateTimeManager.dayStarted) Game.Instance.dateTimeManager.StartNewDay(); yield return Arena.Pausa(0.4f); A.Prova(Game.Instance.dateTimeManager.dayStarted,"dia em jogo: "+s.Nome,"início pelo ciclo diário nativo, sem impedir saída voluntária"); var hs=new List<Hero>(); foreach(var sp in cf.sittingSpots.ToList()){ var h=Arena.Guerreiro(); hs.Add(h); if(h!=null) HeroQA.Add(h.GetInstanceID()); yield return null; var p=c.Dentro(s.Portas.First(q=>q.Propria),1f)+new Vector3(UnityEngine.Random.value-0.5f,0,UnityEngine.Random.value-0.5f)*0.3f; h.transform.position=p; try{ h.pathfindingAgent.Teleport(p,true); }catch{} h.currentlyInRoom=r; if(!r.heroesInside.Contains(h)) r.heroesInside.Add(h); h.health.value=h.health.maxValue*0.7f; try{ h.Energy.value=(int)(h.Energy.maxValue*0.5f); }catch{} yield return null; h.Interact(cf,ok=>Debug.Log("RIP-QA campfire callback "+h.GetInstanceID()+" ok="+ok+" pos="+h.transform.position+" destino="+h.pathfindingAgent.destination)); }
     float diaInicial=Game.Instance.dateTimeManager.dayProgress; float lim=Time.realtimeSinceStartup+25f; int sent=0,passou=0,vistos=0,maxSentados=0; var sentaram=new HashSet<int>(); var inicio=hs.Where(h=>h!=null).ToDictionary(h=>h,h=>h.transform.position); var andaram=new HashSet<Hero>(); while(Time.realtimeSinceStartup<lim){ foreach(var h in hs) if(h!=null&&!h.anim.GetBool("camping")){ if(inicio.ContainsKey(h)&&Vector3.Distance(inicio[h],h.transform.position)>0.25f){ andaram.Add(h); vistos++; if(NoMovel(c,h.transform.position)) passou++; } } sent=cf.sittingSpots.Count(x=>{ try{ if(x.occupant!=null&&x.occupant.anim.GetBool("camping")){sentaram.Add(x.occupant.GetInstanceID());return true;}return false; }catch{ return false; } }); maxSentados=Mathf.Max(maxSentados,sent); if(maxSentados==cf.sittingSpots.Count) break; yield return Arena.Pausa(0.1f); } yield return Arena.Pausa(2.5f); foreach(var h in hs) if(h!=null){ var sp=cf.sittingSpots.FirstOrDefault(x=>x.occupant==h); Debug.Log("RIP-QA fim herói "+h.GetInstanceID()+" pos="+h.transform.position+" destino="+h.pathfindingAgent.destination+" reserva="+h.sitting+" animação="+h.anim.GetBool("camping")+" cadeira="+(sp!=null?sp.transform.position.ToString():"nenhuma")+" distância="+(sp!=null?Vector3.Distance(sp.transform.position,h.transform.position).ToString():"n/a")); } var dr=g.GetComponent<DescansoRip>();
     A.Prova(passou==0&&vistos>0&&andaram.Count>0,"não atravessa mobília: "+s.Nome,passou+" de "+vistos+" medidas da caminhada caíram dentro de um móvel"); A.Prova(maxSentados==cf.sittingSpots.Count&&cf.sittingSpots.Count>0&&andaram.Count>0,"sentados: "+s.Nome,maxSentados+" simultâneos, "+sentaram.Count+" IDs observados em animação, dia "+diaInicial.ToString("0.000")+" até "+Game.Instance.dateTimeManager.dayProgress.ToString("0.000")+", ativo="+Game.Instance.dateTimeManager.dayStarted); A.Prova(dr.Curado>0,"cura: "+s.Nome,dr.Curado.ToString("0")+" pontos de vida recuperados enquanto sentados"); yield return A.Foto("06-"+s.Id+"-sentados",c.decor.gameObject,0.9f); float liberaAte=Time.realtimeSinceStartup+25f;while(Game.Instance.heroes.Any(h=>h!=null)&&Time.realtimeSinceStartup<liberaAte)yield return Arena.Pausa(.2f);A.Prova(hs.All(h=>h==null),"ciclo nativo do Café antes de BUILD",hs.Count(h=>h==null)+"/"+hs.Count+" saíram naturalmente; sem apagar heróis");if(!A.Quiescencia(Game.Instance.heroes.Count(h=>h!=null),0,"Café exterior após espera legítima"))yield break;yield return Arena.Pausa(.5f);Game.Instance.gameMode=Game.GameMode.BUILD; } } }
   if(s.Vela){ int n=c.decor.GetComponentsInChildren<Light>().Count(l=>l.name=="RIP_LuzVela"), j=c.decor.GetComponentsInChildren<Light>().Count(l=>l.name=="RIP_LuzJanela"); A.Prova(n>0&&(!s.Janela||j>0)&&r.luminosity>0.95f,"luz: "+s.Nome,n+" luzes de vela, "+j+" janela iluminando, claridade da sala "+(r.luminosity*100f).ToString("0")+"%"); }
   yield return A.Foto("06-"+s.Id,c.decor.gameObject,1.0f,true);
   if(s.Encaixe&&!Arena.SomenteConstrucao){ /* girar: apaga e refaz em outro lado */ int a0=c.Ang; r.Delete(); yield return Arena.Pausa(0.5f); string o2; var r2=Erguer(s,new[]{(a0+90)%360,(a0+180)%360,(a0+270)%360},out o2); yield return Arena.Pausa(1f); A.Feito(s.Id,r2); A.Prova(r2!=null&&Salas.Ang(r2.GetRotation())!=a0&&r2.GetComponent<SalaRip>().Parede(s.Portas.First(p=>p.Propria)).HasDoor(),"girar: "+s.Nome,r2!=null?"encaixou "+o2+" com a porta no lugar":"não achei outro lado livre"); }
  }
  /* emendar dois corredores */
  var cs=Salas.PorId.Values.Where(x=>x.Corredor&&x.Fixas).ToList(); if(cs.Count>=2){ bool ok=false; string t="nenhum par de corredores coube em linha"; foreach(var a in cs){ var ga=Dungeon.Instance.objects.rooms.FirstOrDefault(x=>x!=null&&x.info.id==a.Id); if(ga==null) continue; var ca=ga.GetComponent<SalaRip>(); foreach(var b in cs){ if(ok) break; for(int an=0;an<360&&!ok;an+=90) foreach(var pa in a.Portas) foreach(var pb in b.Portas){ if(ok||(SalaDados.AnguloFora(pa.Lado)+ca.Ang+180)%360!=(SalaDados.AnguloFora(pb.Lado)+an)%360) continue; var p=ca.Cel(pa)-Salas.Gira(b.CelLocal(pb),an); if(!Salas.CabeSala(b,p,an,true)||!PreviaNativa(GridObjects.byID[b.Id],p,an)) continue; var r=Salas.Chao.BuildObject(GridObjects.byID[b.Id],p,Quaternion.Euler(0,an,0),true) as Room; Dungeon.Instance.objects.AddObject(r,true); var w=ca.Parede(pa); ok=w!=null&&w.HasDoor()&&Salas.Chao.GetCellFromGridPosition(ca.Cel(pa)).GetRoomsCellIsIn().Count==2; t=a.Nome+" emendado em "+b.Nome+", com a porta dos dois no mesmo lugar"; A.Extras++; } } } yield return Arena.Pausa(1f); A.Prova(ok,"emendar corredores",t); }
 }
 public sealed class QA26Expected { public Guid Owner,Door; public int Id; public Vector2Int Cell; }
 static readonly List<QA26Expected> qa26Expected=new List<QA26Expected>();
 static void QA26Diagnostics(Arena A,int id,List<Room> rs,string prefix){
  var s=Salas.PorId[id]; int decor=rs.Count(r=>r.GetComponent<SalaRip>()?.decor!=null);
  int want=s.Fixas?rs.Count*s.Portas.Count:0;
  int actual=s.Fixas?rs.Sum(r=>{var c=r.GetComponent<SalaRip>();return c==null?0:s.Portas.Count(p=>{var w=c.Parede(p);return w!=null&&w.HasDoor();});}):0;
  int seats=s.Descanso?rs.Count(r=>r.allObjects.Count(o=>o!=null&&o.info.id==s.IdDescanso)==1):rs.Count;
  A.Prova(rs.Count>0,prefix+" sala "+id,rs.Count+" rooms");
  A.Prova(rs.Count>0&&decor==rs.Count,prefix+" decor "+id,decor+"/"+rs.Count);
  A.Prova(rs.Count>0&&actual==want,prefix+" portas "+id,actual+"/"+want);
  A.Prova(rs.Count>0&&seats==rs.Count,prefix+" descanso unico "+id,seats+"/"+rs.Count);
 }
 public static IEnumerator FocoQA26(Arena A){
  qa26Expected.Clear();
  if(!Arena.SomenteConstrucao||!string.Equals(Path.GetFullPath(SavesIsolados.Pasta),Path.GetFullPath(Path.Combine(Arena.Pasta,"saves")),StringComparison.OrdinalIgnoreCase)||!Q34ArenaScope.Fresh(SavesIsolados.Pasta)){A.Prova(false,"QA26 isolated empty arena","guard");yield break;}
  Game.Instance.gameMode=Game.GameMode.BUILD;yield return Arena.Pausa(.4f);
  foreach(int id in new[]{910005,910105}){
   if(!Salas.PorId.TryGetValue(id,out var s)){A.Prova(false,"QA26 config "+id,"missing");continue;}
   string where;var r=Erguer(s,new[]{0,90,180,270},out where);
   A.Prova(r!=null&&r.isBuilt,"QA26 native build "+id,r!=null?"built":"not built");if(r==null)continue;
   yield return Arena.Pausa(3.5f);var c=r.GetComponent<SalaRip>();QA26Diagnostics(A,id,new List<Room>{r},"QA26 before");
   var p=s.Portas.FirstOrDefault(q=>{var w=c.Parede(q);return w!=null&&w.HasDoor()&&Q26DoorOwnership.IsProtected(w.myDoor);});
   A.Prova(p!=null,"QA26 explicit owned door "+id,p!=null?"ledger+native GUID matched":"not proven");if(p==null)continue;
   var wall=c.Parede(p);var door=wall.myDoor;var e=new QA26Expected{Owner=r.guid,Door=door.guid,Id=id,Cell=c.Cel(p)};qa26Expected.Add(e);
   if(!Q35DoorProof.DeleteBefore(Environment.GetCommandLineArgs())){A.Nota("QA35 reload fixture: exact owned door recorded, no delete before save");continue;}
   var ac=UnityEngine.Object.FindFirstObjectByType<GridObjectActions>(FindObjectsInactive.Include);
   if(ac==null){A.Prova(false,"QA26 delete before save "+id,"UI absent");continue;}
   Traverse.Create(ac).Field("selectedGameObject").SetValue(door);ac.OnClickDelete();yield return Arena.Pausa(.3f);
   A.Prova(Q35DoorProof.ExactProtected(door!=null,c.Parede(p)!=null&&c.Parede(p).HasDoor()&&c.Parede(p).myDoor==door,door!=null&&door.guid==e.Door,door!=null&&door.buildPosition==e.Cell,door!=null&&Q26DoorOwnership.IsProtected(door)),"QA26 delete before save "+id,"exact live GUID/ref/wall");
   yield return A.Foto("qa26-before-"+id,c.decor.gameObject,1.1f,true);
  }
 }
 public static IEnumerator FocoQA26Reload(Arena A){
  if(qa26Expected.Count!=2){A.Prova(false,"QA26 two owned doors before reload",qa26Expected.Count.ToString());yield break;}
  if(!A.Quiescencia(Game.Instance.heroes.Count(h=>h!=null),0,"QA26 focus before save"))yield break;
  bool done=false;SaveLoadUtils.SaveGame("QA26 isolated door arena",false,()=>done=true);while(!done)yield return Arena.Pausa(.25f);yield return Arena.Pausa(1f);
  var saves=SaveLoadUtils.GetSavesOrderedByDate().ToList();if(saves.Count!=1||Directory.GetFiles(SavesIsolados.Pasta).Length!=1){A.Prova(false,"QA26 isolated one save","unexpected count");yield break;}
  A.Prova(true,"QA26 isolated one save","fresh arena only");GameManager.Instance.LoadSave(saves[0]);yield return Arena.Pausa(1f);
  while(!(GameManager.state.ToString()=="IN_GAME"&&Game.Instance!=null&&Modelos.SaveCarregado))yield return Arena.Pausa(.25f);yield return Arena.Pausa(5f);
  foreach(var e in qa26Expected){
   var rs=Dungeon.Instance.objects.rooms.Where(x=>x!=null&&x.info.id==e.Id).ToList();QA26Diagnostics(A,e.Id,rs,"QA26 after");
   var r=rs.SingleOrDefault(x=>x.guid==e.Owner);A.Prova(r!=null,"QA26 persisted room GUID "+e.Id,"native GUID match");if(r==null)continue;
   var c=r.GetComponent<SalaRip>();var p=c.D.Portas.FirstOrDefault(q=>c.Cel(q)==e.Cell);var wall=p!=null?c.Parede(p):null;var door=wall!=null&&wall.HasDoor()?wall.myDoor:null;
   bool exact=door!=null&&door.guid==e.Door&&door.MovedTimes==0&&Q26DoorOwnership.IsProtected(door);A.Prova(exact,"QA26 durable owner after load "+e.Id,"same GUID/cell/MovedTimes and ledger");if(!exact)continue;
   if(!Q35DoorProof.DeleteAfter(Environment.GetCommandLineArgs())){A.Nota("QA35 reload fixture: same GUID and exact ledger after load; no delete");continue;}
   var ac=UnityEngine.Object.FindFirstObjectByType<GridObjectActions>(FindObjectsInactive.Include);if(ac==null){A.Prova(false,"QA26 delete after load "+e.Id,"UI absent");continue;}
   Traverse.Create(ac).Field("selectedGameObject").SetValue(door);ac.OnClickDelete();yield return Arena.Pausa(.3f);
   A.Prova(door!=null&&wall.HasDoor()&&wall.myDoor==door&&door.guid==e.Door&&Q26DoorOwnership.IsProtected(door),"QA26 delete after load "+e.Id,"exact live GUID/ref/wall");
   yield return A.Foto("qa26-after-"+e.Id,c.decor.gameObject,1.1f,true);
  }
 }
 static IEnumerator Voltou(Arena A){ yield return Arena.Pausa(1.5f); foreach(var id in feitas){ var s=Salas.PorId[id]; var rs=Dungeon.Instance.objects.rooms.Where(x=>x!=null&&x.info.id==id).ToList(); bool ok=rs.Count>0&&rs.All(r=>{ var c=r.GetComponent<SalaRip>(); return c.decor!=null&&(!s.Fixas||s.Portas.All(p=>{ var w=c.Parede(p); return w!=null&&w.HasDoor(); }))&&(!s.Descanso||r.allObjects.Count(o=>o!=null&&o.info.id==s.IdDescanso)==1); }); A.Prova(ok,"voltou do save: "+s.Nome,rs.Count+" no lugar, com portas"+(s.Descanso?" e descanso, sem duplicar":"")); QA26Diagnostics(A,id,rs,"diagnostico reload"); } }
}
}


