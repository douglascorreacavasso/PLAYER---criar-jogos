// Gerado pelo RIP (core/mod-unity.js · modelos 3D). Não edite à mão: edite mod.json e gere de novo pelo RIP.
// Modelos 3D de verdade no jogo (formato rip-modelo/1, convertido pelo RIP a partir de .gltf/.glb/.blend),
// monstros grátis desde o início (gigantes: 2× tamanho, 2× vida, mesmo ataque, XP bônus para cada guerreiro que bateu)
// e cenários 3D como itens de construção.
using System; using System.Collections.Generic; using System.IO; using System.Linq; using System.Reflection;
using BepInEx; using HarmonyLib; using UnityEngine; using Newtonsoft.Json.Linq;

namespace RipMod {
using Monsters = Pooling.Monsters;
public class MonstroNovo { public int Id; public string Nome, Descricao, Modelo, Icone; public bool Gigante, Chefe; public float GiroY=180f, Escala=1f; public int Vida, Ataque, Divide; }
/* geração do monstro que se divide: 0 é o inteiro, cada morte solta dois menores */
public class DivisaoRip : MonoBehaviour { public int ger; public Spawner de; }

/* ---------- leitor do formato rip-modelo/1 ---------- */
public class RModelo {
 public string Nome; public JObject J; public Texture2D[] Tex; public float AlturaNatural;
 static readonly Dictionary<string,RModelo> cache=new Dictionary<string,RModelo>();
 public static string Pasta { get { return Path.Combine(Plugin.Pasta,"modelos"); } }
 public static RModelo Ler(string nome){
  RModelo m; if(cache.TryGetValue(nome,out m)) return m; if(Q19Catalog.IsName(nome)){m=Q19Catalog.Model(nome);if(m!=null)cache[nome]=m;return m;}
  var arq=Path.Combine(Pasta,nome+".rmodelo.json");
  if(!File.Exists(arq)){ Plugin.Log.LogError("RIP: modelo ausente "+arq); return null; }
  m=new RModelo{Nome=nome,J=JObject.Parse(File.ReadAllText(arq))};
  var mats=(JArray)m.J["mats"]; m.Tex=new Texture2D[mats.Count];
  for(int i=0;i<mats.Count;i++){ var t=(string)mats[i]["tex"]; if(string.IsNullOrEmpty(t)) continue; var f=Path.Combine(Pasta,t); if(!File.Exists(f)) continue;
   var tx=new Texture2D(2,2,TextureFormat.RGBA32,true); ImageConversion.LoadImage(tx,File.ReadAllBytes(f)); tx.wrapMode=TextureWrapMode.Repeat;
   tx.filterMode=(bool?)m.J["pixel"]??true?FilterMode.Point:FilterMode.Bilinear; m.Tex[i]=tx; }
  cache[nome]=m; return m;
 }
 static float[] F(JToken t){ return t==null?new float[0]:t.Select(x=>(float)x).ToArray(); }
 /* monta o modelo como filho de "pai", com materiais copiados de "modelo" (mesmo shader do jogo) */
 public GameObject Montar(Transform pai, Material modelo, Func<string,bool> pularMaterial=null){
  var raiz=new GameObject("RIP_Modelo_"+Nome); raiz.transform.SetParent(pai,false);
  var nos=(JArray)J["nos"]; var tr=new Transform[nos.Count];
  for(int i=0;i<nos.Count;i++){ var n=nos[i]; var go=new GameObject("RIP_"+(string)n["nome"]); tr[i]=go.transform; }
  for(int i=0;i<nos.Count;i++){ var n=nos[i]; int p=(int)n["pai"]; tr[i].SetParent(p>=0?tr[p]:raiz.transform,false);
   var t=F(n["t"]); var r=F(n["r"]); var s=F(n["s"]);
   tr[i].localPosition=new Vector3(t[0],t[1],t[2]); tr[i].localRotation=new Quaternion(r[0],r[1],r[2],r[3]); tr[i].localScale=new Vector3(s[0],s[1],s[2]); }
  var mats=(JArray)J["mats"]; var mu=new Material[mats.Count];
  for(int i=0;i<mats.Count;i++){
   var mj=mats[i]; var mat=modelo!=null?new Material(modelo):new Material(Shader.Find("Universal Render Pipeline/Lit")??Shader.Find("Standard"));
   var c=F(mj["cor"]); var cor=c.Length>=3?new Color(c[0],c[1],c[2],c.Length>3?c[3]:1):Color.white;
   foreach(var pn in new[]{"_BaseMap","_MainTex"}) if(mat.HasProperty(pn)) mat.SetTexture(pn,Tex[i]);
   foreach(var pn in new[]{"_BaseColor","_Color"}) if(mat.HasProperty(pn)) mat.SetColor(pn,cor);
   if(mj["corte"]!=null&&mj["corte"].Type!=JTokenType.Null&&mat.HasProperty("_Cutoff")){ mat.SetFloat("_AlphaClip",1f); mat.SetFloat("_Cutoff",(float)mj["corte"]); mat.EnableKeyword("_ALPHATEST_ON"); }
   if((bool?)mj["duplo"]==true&&mat.HasProperty("_Cull")) mat.SetFloat("_Cull",0f);
   var em=F(mj["emissao"]); if(em.Length==3&&em.Sum()>0.01f&&mat.HasProperty("_EmissionColor")){ mat.EnableKeyword("_EMISSION"); mat.SetColor("_EmissionColor",new Color(em[0],em[1],em[2])); if(Tex[i]!=null) mat.SetTexture("_EmissionMap",Tex[i]); }
   if(Q21Pixel.Enabled(Nome))Q21Pixel.Material(mat,cor,(string)mj["nome"]??"material"); mat.name="RIP_"+Nome+"_"+i; mu[i]=mat;
  }
  var malhas=(JArray)J["malhas"];
  for(int i=0;i<nos.Count;i++){ int mi=(int)nos[i]["malha"]; if(mi<0) continue; int k=0;
   foreach(var pr in (JArray)malhas[mi]){ int matIdx=(int)pr["mat"]; var mj=mats[Math.Min(matIdx,mats.Count-1)];
    if(pularMaterial!=null&&pularMaterial(((string)mj["nome"])??"")) continue;
    var v=F(pr["v"]); var nn=F(pr["n"]); var uv=F(pr["uv"]); var ix=pr["i"].Select(x=>(int)x).ToArray(); if(v.Length<9||ix.Length<3) continue;
    var me=new Mesh(); int nv=v.Length/3; if(nv>65000) me.indexFormat=UnityEngine.Rendering.IndexFormat.UInt32;
    var V=new Vector3[nv]; for(int a=0;a<nv;a++) V[a]=new Vector3(v[a*3],v[a*3+1],v[a*3+2]); me.vertices=V;
    if(nn.Length==v.Length){ var N=new Vector3[nv]; for(int a=0;a<nv;a++) N[a]=new Vector3(nn[a*3],nn[a*3+1],nn[a*3+2]); me.normals=N; }
    if(uv.Length==nv*2){ var U=new Vector2[nv]; for(int a=0;a<nv;a++) U[a]=new Vector2(uv[a*2],uv[a*2+1]); me.uv=U; }
    me.triangles=ix; if(nn.Length!=v.Length) me.RecalculateNormals(); me.RecalculateBounds();
    if(Q21Pixel.Enabled(Nome))Q21Pixel.Mesh(me,V,ix); var go=new GameObject("RIP_malha"+(k++)); go.transform.SetParent(tr[i],false); go.layer=pai.gameObject.layer;
    go.AddComponent<MeshFilter>().sharedMesh=me; var mr=go.AddComponent<MeshRenderer>(); mr.sharedMaterial=mu[Math.Min(matIdx,mu.Length-1)];
   }}
  foreach(var t in raiz.GetComponentsInChildren<Transform>(true)) t.gameObject.layer=pai.gameObject.layer;
  var an=raiz.AddComponent<AnimadorRip>(); an.Iniciar(this,tr);
  return raiz;
 }
 /* caixa do modelo no espaço de "ref" */
 public static bool Pular(Renderer r){ var n=r.GetType().Name; return n=="ParticleSystemRenderer"||n=="LineRenderer"||n=="TrailRenderer"||n=="BillboardRenderer"; }
 public static Bounds Caixa(GameObject go, Transform referencia, bool soRip){
  var inv=referencia.worldToLocalMatrix; bool tem=false; var bb=new Bounds(Vector3.zero,Vector3.zero);
  foreach(var r in go.GetComponentsInChildren<Renderer>(true)){
   if(Pular(r)) continue;
   bool rip=r.name.StartsWith("RIP_"); if(soRip!=rip) continue;
   var mf=r.GetComponent<MeshFilter>(); Bounds lb; Matrix4x4 m;
   if(mf!=null&&mf.sharedMesh!=null){ lb=mf.sharedMesh.bounds; m=inv*r.transform.localToWorldMatrix; }
   else if(r is SkinnedMeshRenderer smr&&smr.sharedMesh!=null){ lb=smr.sharedMesh.bounds; m=inv*smr.transform.localToWorldMatrix; }
   else continue;
   foreach(var s in new[]{-1,1}) foreach(var t in new[]{-1,1}) foreach(var u in new[]{-1,1}){ var p=m.MultiplyPoint3x4(lb.center+Vector3.Scale(lb.extents,new Vector3(s,t,u))); if(!tem){bb=new Bounds(p,Vector3.zero);tem=true;} else bb.Encapsulate(p); }
  }
  return bb;
 }
}

/* ---------- anima os nós do modelo: clipes do arquivo (parado/andar/atacar) ou movimento procedural ---------- */
public class AnimadorRip : MonoBehaviour {
 class Canal { public Transform alvo; public char tipo; public float[] t, v; public bool passo; }
 class Clipe { public string nome; public float dur; public List<Canal> canais=new List<Canal>(); }
 readonly List<Clipe> clipes=new List<Clipe>(); Transform[] nos; Vector3[] r0p; Quaternion[] r0r; Vector3[] r0s;
 Clipe atual, parado, andar, atacar; float tempo, tAtaque=-1; public Entity entidade; bool ultimoCooldown; List<int> bracos=new List<int>(); Vector3 base0;
 public void Iniciar(RModelo m, Transform[] tr){
  nos=tr; r0p=tr.Select(x=>x.localPosition).ToArray(); r0r=tr.Select(x=>x.localRotation).ToArray(); r0s=tr.Select(x=>x.localScale).ToArray();
  foreach(var a in (JArray)m.J["anims"]){ var c=new Clipe{nome=((string)a["nome"]).ToLower(),dur=Mathf.Max(0.05f,(float)a["dur"])};
   foreach(var k in (JArray)a["canais"]){ int no=(int)k["no"]; if(no<0||no>=tr.Length) continue; c.canais.Add(new Canal{alvo=tr[no],tipo=((string)k["tipo"])[0],t=k["tempos"].Select(x=>(float)x).ToArray(),v=k["valores"].Select(x=>(float)x).ToArray(),passo=(bool)k["passo"]}); }
   clipes.Add(c); }
  parado=ach("idle","parado"); andar=ach("walk","run","andar"); atacar=ach("attack_1","attack","atacar");
  for(int i=0;i<tr.Length;i++) if(tr[i].name.StartsWith("RIP_Arm")) bracos.Add(i);
  base0=transform.localPosition;
 }
 Clipe ach(params string[] ps){ foreach(var p in ps){ var c=clipes.FirstOrDefault(x=>x.nome.EndsWith("."+p)||x.nome==p); if(c!=null) return c; } foreach(var p in ps){ var c=clipes.FirstOrDefault(x=>x.nome.Contains(p)); if(c!=null) return c; } return null; }
 void Update(){
  if(entidade==null) entidade=GetComponentInParent<Entity>();
  bool andando=false; try{ andando=entidade!=null&&entidade.isMoving; }catch{}
  bool cool=false; try{ cool=entidade!=null&&Traverse.Create(entidade).Field("inAttackCooldown").GetValue<bool>(); }catch{}
  if(cool&&!ultimoCooldown){ tAtaque=0; } ultimoCooldown=cool;
  if(clipes.Count>0){
   Clipe quer=tAtaque>=0&&atacar!=null?atacar:andando&&andar!=null?andar:parado??clipes[0];
   if(quer!=atual){ atual=quer; tempo=0; Restaurar(); }
   tempo+=Time.deltaTime; if(tAtaque>=0){ tAtaque+=Time.deltaTime; if(atacar==null||tAtaque>atacar.dur){ tAtaque=-1; } }
   Amostrar(atual,atual==atacar?Mathf.Min(tempo,atual.dur):tempo%atual.dur);
  } else {
   /* sem clipes: respira, balança ao andar, dá o bote ao atacar; braços (tentáculos) ondulam */
   float t=Time.time; float vel=andando?7f:2.2f;
   transform.localPosition=base0+new Vector3(0,Mathf.Sin(t*vel)*0.03f*(andando?2:1),0);
   transform.localRotation=Quaternion.Euler(0,Mathf.Sin(t*vel*0.5f)*(andando?6f:3f),0)*baseRot;
   if(tAtaque>=0){ tAtaque+=Time.deltaTime; float k=Mathf.Sin(Mathf.Clamp01(tAtaque/0.45f)*Mathf.PI); transform.localPosition+=transform.parent.InverseTransformDirection(transform.parent.forward)*k*0.25f; transform.localRotation=Quaternion.Euler(-12f*k,0,0)*transform.localRotation; if(tAtaque>0.45f) tAtaque=-1; }
   foreach(var i in bracos){ int prof=0; for(var p=nos[i];p!=null&&p.name.StartsWith("RIP_Arm");p=p.parent) prof++; nos[i].localRotation=r0r[i]*Quaternion.Euler(Mathf.Sin(t*2.6f+prof*0.9f+i)*9f,0,Mathf.Cos(t*2.1f+prof*0.7f)*6f); }
  }
 }
 Quaternion baseRot=Quaternion.identity; bool baseOk;
 void Start(){ if(!baseOk){ baseRot=transform.localRotation; base0=transform.localPosition; /* depois do ajuste ao chão */ baseOk=true; } }
 public void Repouso(){ Restaurar(); transform.localPosition=base0; if(baseOk) transform.localRotation=baseRot; }
 void Restaurar(){ for(int i=0;i<nos.Length;i++){ nos[i].localPosition=r0p[i]; nos[i].localRotation=r0r[i]; nos[i].localScale=r0s[i]; } }
 void Amostrar(Clipe c,float t){
  foreach(var k in c.canais){ int n=k.t.Length; if(n==0) continue; int i=0; while(i<n-1&&k.t[i+1]<t) i++; int j=Mathf.Min(i+1,n-1);
   float f=(j==i||k.passo)?0:Mathf.Clamp01((t-k.t[i])/Mathf.Max(1e-5f,k.t[j]-k.t[i])); if(t<k.t[0]){ j=i=0; f=0; }
   if(k.tipo=='r'){ var a=new Quaternion(k.v[i*4],k.v[i*4+1],k.v[i*4+2],k.v[i*4+3]); var b=new Quaternion(k.v[j*4],k.v[j*4+1],k.v[j*4+2],k.v[j*4+3]); k.alvo.localRotation=Quaternion.Slerp(a,b,f); }
   else { var a=new Vector3(k.v[i*3],k.v[i*3+1],k.v[i*3+2]); var b=new Vector3(k.v[j*3],k.v[j*3+1],k.v[j*3+2]); var x=Vector3.Lerp(a,b,f); if(k.tipo=='t') k.alvo.localPosition=x; else k.alvo.localScale=x; }
  }
 }
}

/* ---------- corpo grande não atravessa parede: perto dela, o desenho recua para dentro da sala ---------- */
public class LongeDaParede : MonoBehaviour {
 Transform corpo; Vector3 meia, centro, posta; public Vector3 Soma; float prox; Vector3 alvo; static int camada;
 public void Medir(Transform c,Bounds b){ corpo=c; var s=c.lossyScale; meia=Vector3.Scale(b.extents,s); centro=Vector3.Scale(b.center,s); posta=new Vector3(float.MaxValue,0,0); if(camada==0) camada=LayerMask.GetMask("Obstacle"); }
 float Alcance(Vector3 d){ var l=Quaternion.Inverse(corpo.rotation)*d; return Mathf.Abs(l.x)*meia.x+Mathf.Abs(l.z)*meia.z+l.x*centro.x+l.z*centro.z; }
 /* quanto o corpo passa da parede que está na direção d */
 public float Fora(Vector3 pos,Vector3 d,Vector3 soma){ float a=Alcance(d)+Vector3.Dot(soma,d); RaycastHit h; return a>0&&Physics.Raycast(pos+Vector3.up,d,out h,Mathf.Max(a,0.05f),camada,QueryTriggerInteraction.Collide)?a-h.distance:0; }
 static float Junta(float a,float b){ return a>0&&b>0?(b-a)/2f:b-a; }
 void LateUpdate(){
  if(corpo==null) return; if(Time.time>=prox){ prox=Time.time+0.08f; var p=corpo.position; alvo=new Vector3(Junta(Fora(p,Vector3.right,Vector3.zero),Fora(p,Vector3.left,Vector3.zero)),0,Junta(Fora(p,Vector3.forward,Vector3.zero),Fora(p,Vector3.back,Vector3.zero))); }
  var l=transform.localPosition; if((l-posta).sqrMagnitude<1e-8f) l-=corpo.InverseTransformVector(Soma); Soma=Vector3.Lerp(Soma,alvo,1f-Mathf.Exp(-14f*Time.deltaTime)); posta=l+corpo.InverseTransformVector(Soma); transform.localPosition=posta;
 }
}

/* ---------- monstros novos ---------- */
public static class Modelos {
 public static List<MonstroNovo> Monstros=new List<MonstroNovo>(); public static readonly Dictionary<int,MonstroNovo> PorId=new Dictionary<int,MonstroNovo>();
 public static readonly Dictionary<int,MonsterScriptableObject> Moldes=new Dictionary<int,MonsterScriptableObject>();
 static bool lido;
 public static void LerConfig(){
  if(lido) return; lido=true; var f=Path.Combine(Plugin.Pasta,"rip-monstros.json"); if(!File.Exists(f)) return;
  foreach(var m in JArray.Parse(File.ReadAllText(f))){ var x=new MonstroNovo{Id=(int)m["id"],Nome=(string)m["nome"],Descricao=(string)m["descricao"]??"",Modelo=(string)m["modelo"],Icone=(string)m["icone"],Gigante=(bool?)m["gigante"]??false,Chefe=(bool?)m["chefe"]??false,GiroY=(float?)m["giroY"]??180f,Escala=(float?)m["escala"]??1f,Vida=(int?)m["vida"]??0,Ataque=(int?)m["ataque"]??0,Divide=(int?)m["divide"]??0};
   if(x.Id==920002){x.Escala=Q18Rules.SharkScale(x.Escala);x.Descricao=x.Descricao.Replace("6× maior","2× maior").Replace("6x maior","2x maior");}
   Monstros.Add(x); PorId[x.Id]=x; }
  if(Q19Catalog.Ready()&&!PorId.ContainsKey(Q19Rules.Eco)){var extra=Q19Catalog.Monster();Monstros.Add(extra);PorId.Add(extra.Id,extra);}
  Plugin.Log.LogInfo("RIP: "+Monstros.Count+" monstros novos no pedido");
 }
 public static void Registrar(){
  LerConfig(); if(Moldes.Count>0||Monsters.all==null||Monsters.all.Count==0||Monsters.byID==null) return;
  foreach(var m in Monstros){
   if(Monsters.byID.ContainsKey(m.Id)){ Plugin.Log.LogError("RIP: conflito no ID de monstro "+m.Id); continue; }
   var baseM=m.Chefe?Monsters.all.FirstOrDefault(x=>x!=null&&(int)x.rarity==4&&x.monsterPrefab!=null):null;
   if(baseM==null) baseM=Monsters.byID.ContainsKey(0)?Monsters.byID[0]:Monsters.all.First(x=>x!=null&&(int)x.rarity!=4&&x.monsterPrefab!=null);
   if(m.Id==EnderGirl.Id){if(!Monsters.byID.TryGetValue(0,out baseM)||baseM==null){Plugin.Log.LogError("RIP Ender Girl: base nativa ID 0 ausente");continue;}} baseM=Q17Profile.Base(m.Id,baseM,Monsters.all); var novo=UnityEngine.Object.Instantiate(baseM); novo.name="RIP_"+m.Nome; novo.id=m.Id; novo.isRenamed=true; novo._name=m.Nome; novo.researchNode=null;
   /* números pedidos pela pessoa; o gigante dobra a vida depois, por isso a ficha dele guarda a metade */
   if(m.Vida>0) novo.defense=Mathf.Max(1,Mathf.RoundToInt(m.Gigante?m.Vida/2f:m.Vida)); if(m.Ataque>0) novo.attack=m.Ataque; if(m.Id==EnderGirl.Id){novo.defense=EnderRule.Vida(baseM.defense);novo.attack=0;Plugin.Log.LogInfo("RIP Ender Girl base nativa "+baseM.id+" "+baseM.name+" vida "+baseM.defense+" -> "+novo.defense);}
   Q17Profile.Configure(m.Id,baseM,novo); if(m.Id==Q19Rules.Eco){novo.assignedTo=null;novo.assignedSpawnerGuid=Guid.Empty;if(novo.level!=9)novo.ChangeLevel(9);novo.defense=Mathf.Max(1,Mathf.RoundToInt(novo.defense*1.2f));novo.attack=4;} var tx=m.Id==Q19Rules.Eco?Q19Catalog.Icon(m.Id):Itens.Textura(m.Icone); if(tx!=null) novo.monsterImage=Sprite.Create(tx,new Rect(0,0,tx.width,tx.height),new Vector2(0.5f,0.5f),tx.width);
   novo.hideFlags=HideFlags.DontUnloadUnusedAsset;
   Monsters.all.Add(novo); if(Monsters.baseContent!=null) Monsters.baseContent.Add(novo); /* o Revalidate do jogo refaz a lista a partir daqui */ Monsters.totalDiscoverable+=1; Monsters.byID[m.Id]=novo; if(Monsters.availableContent!=null&&!Monsters.availableContent.Contains(novo)) Monsters.availableContent.Add(novo);
   Moldes[m.Id]=novo; Plugin.Log.LogInfo("RIP: monstro "+m.Nome+" (id "+m.Id+") a partir de "+baseM.name+(m.Gigante?" · gigante":"")+(m.Chefe?" · chefe":""));
  }
 }
 /* dá os monstros ao jogador desde o começo (jogo novo ou save antigo sem eles) */
 public static void Entregar(PlayerMonsters pm){
  if(pm==null||pm.all==null||!Pronto()) return; Registrar();
  foreach(var kv in Moldes){ if(pm.all.Any(x=>x!=null&&x.id==kv.Key)) continue; pm.AddMonster(kv.Value); Plugin.Log.LogInfo("RIP: "+PorId[kv.Key].Nome+" entregue ao jogador (grátis)"); }
 }
 public static bool SaveCarregado { get { return Traverse.Create(typeof(SaveLoadUtils)).Field("isFinishedLoadingSave").GetValue<bool>(); } }
 static bool Pronto(){ return GameManager.state.ToString()=="IN_GAME"&&(!Game.loadedGame||SaveCarregado); }
 public static bool Nosso(MonsterScriptableObject m){ return m!=null&&PorId.ContainsKey(m.id); }
 /* troca o corpo do monstro pelo modelo 3D, ajusta tamanho e vida */
 /* altura do monstro normal no instante da troca: o corpo original respira/pula, medir depois dava 1,77× a 1,82× ao acaso */
 public static readonly Dictionary<int,float> AlturaNormal=new Dictionary<int,float>();
 public static void AplicarNoInimigo(Enemy e){
  var dados=e.myMonsterData; MonstroNovo m; if(dados==null||!PorId.TryGetValue(dados.id,out m)) return;
  var corpo=e.model!=null?e.model:e.transform;
  if(corpo.Find("RIP_Modelo_"+m.Modelo)==null){
   var mdl=RModelo.Ler(m.Modelo); if(mdl==null) return;
   var orig=RModelo.Caixa(corpo.gameObject,corpo,false); var rend=corpo.GetComponentsInChildren<Renderer>(true).FirstOrDefault(r=>r.sharedMaterial!=null&&!RModelo.Pular(r));
   var mat=rend!=null?rend.sharedMaterial:null;
   foreach(var r in corpo.GetComponentsInChildren<Renderer>(true)) if(!RModelo.Pular(r)&&!r.name.StartsWith("RIP_")) r.enabled=false;
   var go=mdl.Montar(corpo,mat); go.transform.localRotation=Quaternion.Euler(0,m.GiroY,0);
   var nat=RModelo.Caixa(go,corpo,true); float alt0=Mathf.Max(orig.size.y,0.3f); AlturaNormal[e.GetInstanceID()]=alt0; float altN=Mathf.Max(nat.size.y,1e-3f);
   float k=alt0/altN*(m.Gigante?2f:1f)*m.Escala*Fracao(m,e); go.transform.localScale=Vector3.one*k;
   nat=RModelo.Caixa(go,corpo,true); go.transform.localPosition+=new Vector3(orig.center.x-nat.center.x,orig.min.y-nat.min.y,orig.center.z-nat.center.z);
   if(m.Gigante||m.Id==Q17Rules.Mutant||m.Id==Q17Rules.Titan) go.AddComponent<LongeDaParede>().Medir(corpo,RModelo.Caixa(go,corpo,true));
   try{ Traverse.Create(e).Field("_cachedRenderers").SetValue(go.GetComponentsInChildren<MeshRenderer>(true)); }catch{}
   var cd=Traverse.Create(e).Field("clickDetector").GetValue<BoxCollider>(); if(cd!=null){ float q=(m.Gigante?2f:1f)*m.Escala*Fracao(m,e); cd.size*=q; cd.center*=q; }
   Plugin.Log.LogInfo("RIP: "+m.Nome+" com modelo 3D ("+mdl.J["malhas"].Count()+" malhas, escala "+k.ToString("0.00")+")");
  }
  if(m.Divide>1){ int g=Geracao(e); if(g>0){ int l=e.loot.value*(g+1); Traverse.Create(e).Property("loot").SetValue(new LimitedStatInt(l,0,l)); e.health.maxValue=Mathf.Max(1f,e.health.maxValue*Fracao(m,e)); e.health.value=e.health.maxValue; e.baseMaxHealth=Mathf.RoundToInt(e.health.maxValue); } }
  if(m.Gigante&&e.health!=null){ e.health.maxValue*=2f; e.health.value=e.health.maxValue; e.baseMaxHealth=Mathf.RoundToInt(e.health.maxValue); }
  if(m.Id==EnderGirl.Id) EnderGirl.Init(e); if(Q17Rules.IsId(m.Id)){var q=e.GetComponent<Q17Monster>()??e.gameObject.AddComponent<Q17Monster>();q.Init(e);}
 }
 /* ---------- divisão: 3 vidas = tamanho 3/3, 2/3 e 1/3; cada geração vale mais XP e mais ouro ---------- */
 public static int Geracao(Enemy e){ var d=e.GetComponent<DivisaoRip>(); return d!=null?d.ger:0; }
 public static float Fracao(MonstroNovo m,Enemy e){ return m.Divide>1?Mathf.Max(1,m.Divide-Geracao(e))/(float)m.Divide:1f; }
 public static readonly List<GameObject> Filhos=new List<GameObject>(); public static readonly Dictionary<int,int> OuroNativoQA=new Dictionary<int,int>();
 public static void TirarFamilia(Spawner s){ if(s==null)return; foreach(var x in Filhos.ToArray()) if(x!=null){ var d=x.GetComponent<DivisaoRip>(); if(d!=null&&d.de==s) UnityEngine.Object.Destroy(x); } }
 public static void Dividir(Enemy e){
  MonstroNovo m; var dados=e.myMonsterData; if(dados==null||!PorId.TryGetValue(dados.id,out m)||m.Divide<2) return; Filhos.RemoveAll(x=>x==null); int g=Geracao(e); var sp=Traverse.Create(e).Field("mySpawner").GetValue<Spawner>();
  if(g<m.Divide-1&&Filhos.Count<150){
   var room=e.currentlyInRoom; if(room==null&&sp!=null) room=sp.containingRoom; var usados=new HashSet<Pathfinding.GraphNode>(); for(int i=0;i<2;i++){
    var p=e.transform.position; try{ var origem=AstarPath.active.GetNearest(p,Pathfinding.NNConstraint.Walkable).node; Pathfinding.GraphNode escolha=null; foreach(float raio in new[]{0.75f,1.25f,1.75f,2.25f}){ foreach(int ang in new[]{0,45,-45,90,-90,135,-135,180}){ var candidato=p+Quaternion.Euler(0,ang+(i==0?180:0),0)*e.transform.right*raio; var n=AstarPath.active.GetNearest(candidato,Pathfinding.NNConstraint.Walkable).node; if(n==null||!n.Walkable||usados.Contains(n)||origem==null||!Pathfinding.PathUtilities.IsPathPossible(origem,n)) continue; var local=(Vector3)n.position; if(Vector3.Distance(local,p)>3f||!PathfindingUtils.Instance.IsInsideDungeon(local)||!PathfindingUtils.Instance.InSameRoom(p,local)) continue; escolha=n; break; } if(escolha!=null) break; } if(escolha!=null){ usados.Add(escolha); p=(Vector3)escolha.position; p.y=e.transform.position.y; }else Plugin.Log.LogWarning("RIP: não encontrei destino nativo para filho "+i+" de "+m.Nome); }catch{}
    var go=UnityEngine.Object.Instantiate(dados.monsterPrefab.gameObject,p,e.transform.rotation); var d=go.AddComponent<DivisaoRip>(); d.ger=g+1; d.de=sp; var f=go.GetComponent<Enemy>(); if(sp!=null) f.LoadSpawnerData(sp); f.myMonsterData=dados; f.LoadMonsterData(); if(room!=null) f.currentlyInRoom=room; Filhos.Add(go); Debug.Log("RIP-QA divisão "+m.Nome+" pai="+e.GetInstanceID()+" filho="+f.GetInstanceID()+" geração="+d.ger+" saúde="+f.health.value+" vivo="+f.isAlive+" posição="+f.transform.position); }
   Plugin.Log.LogInfo("RIP: "+m.Nome+" se dividiu em dois (geração "+(g+2)+" de "+m.Divide+")"); }
  /* a plataforma só gera outro quando a família inteira acabar */
  if(sp!=null&&(sp.myMonster==null||sp.myMonster==e.gameObject)){ var irmao=Filhos.LastOrDefault(x=>x!=null&&x!=e.gameObject&&x.GetComponent<DivisaoRip>().de==sp&&x.GetComponent<Enemy>().isAlive); if(irmao!=null) sp.myMonster=irmao; }
 }
 /* gigantes: além da XP normal (dividida pelo dano), cada guerreiro que bateu ganha a XP inteira como bônus */
 /* o jogo solta a XP ANTES de anotar quem deu o golpe final: sem isto, quem derrota o gigante ficava sem bônus */
 public static readonly Dictionary<Enemy,Entity> UltimoGolpe=new Dictionary<Enemy,Entity>();
 public static void BonusXP(Enemy e){
  var dados=e.myMonsterData; MonstroNovo m; if(dados==null||!PorId.TryGetValue(dados.id,out m)||!m.Gigante) return;
  int loot=0; try{ loot=e.loot.value; }catch{} if(loot<=0||e.xpDropPrefab==null) return;
  var dano=Traverse.Create(e).Field("damageByInstigator").GetValue<Dictionary<Entity,float>>(); if(dano==null) return;
  var calc=AccessTools.Method(typeof(Enemy),"CalculateXPDrops"); var tipoBundle=AccessTools.TypeByName("XPDropBundle");
  var fRar=AccessTools.Field(tipoBundle,"rarity"); var fXp=AccessTools.Field(tipoBundle,"xp"); int n=0;
  var quem=dano.Where(kv=>kv.Key!=null&&kv.Value>0&&kv.Key is Hero).Select(kv=>kv.Key).ToList(); Entity fim; if(UltimoGolpe.TryGetValue(e,out fim)&&fim is Hero&&!quem.Contains(fim)) quem.Add(fim);
  foreach(var h in quem){
   var lista=(System.Collections.IEnumerable)calc.Invoke(e,new object[]{loot});
   foreach(var b in lista){ var go=UnityEngine.Object.Instantiate(e.xpDropPrefab.gameObject,e.transform.position+Vector3.up*1.5f,Quaternion.identity); var xd=go.GetComponent<XPDrop>(); if(xd==null) continue;
    xd.Set((XPDrop.Rarity)fRar.GetValue(b),h,Convert.ToSingle(fXp.GetValue(b))); }
   n++;
  }
  if(n>0) Plugin.Log.LogInfo("RIP: "+m.Nome+" derrotado — bônus de "+loot+" XP para cada um dos "+n+" guerreiros que atacaram");
 }
 /* cenários 3D (itens de construção com visual modelo3d) */
 public static void AplicarItem(GameObject go, ItemNovo it){
  var mdl=RModelo.Ler(it.Modelo); if(mdl==null) return;
  var orig=RModelo.Caixa(go,go.transform,false); var rend=go.GetComponentsInChildren<MeshRenderer>(true).FirstOrDefault(r=>r.sharedMaterial!=null);
  foreach(var r in go.GetComponentsInChildren<Renderer>(true)) if(!RModelo.Pular(r)&&!r.name.StartsWith("RIP_")) r.enabled=false;
  var m=mdl.Montar(go.transform,rend!=null?rend.sharedMaterial:null,it.SemParedes?(Func<string,bool>)(n=>n.StartsWith("wall",StringComparison.OrdinalIgnoreCase)):null);
  m.transform.localRotation=Quaternion.Euler(0,it.GiroY,0);
  var nat=RModelo.Caixa(m,go.transform,true); float lado0=Mathf.Max(orig.size.x,orig.size.z,0.5f), ladoN=Mathf.Max(nat.size.x,nat.size.z,1e-3f);
  float kk=lado0/ladoN*it.Fator, muro=Salas.AlturaMuro(); /* regra do jogo: nada passa do topo do muro */ if(muro>0&&nat.size.y*kk>muro) kk=muro/Mathf.Max(1e-3f,nat.size.y); m.transform.localScale=Vector3.one*kk;
  nat=RModelo.Caixa(m,go.transform,true); m.transform.localPosition+=new Vector3(orig.center.x-nat.center.x,orig.min.y-nat.min.y,orig.center.z-nat.center.z);
  var anim=m.GetComponent<AnimadorRip>(); if(anim!=null) anim.enabled=false;
 }
}

[HarmonyPatch(typeof(Monsters),"Load")] static class P_MonstrosBanco{ static void Postfix(){ try{ Modelos.Registrar(); }catch(Exception e){ Debug.LogError("RIP: erro em monstros: "+e); } } }
[HarmonyPatch(typeof(PlayerMonsters),"Start")] static class P_MonstrosInicio{ static void Postfix(PlayerMonsters __instance){ try{ Modelos.Entregar(__instance); }catch(Exception e){ Debug.LogError("RIP: erro em entregar monstros: "+e); } } }
[HarmonyPatch(typeof(MonsterScriptableObject),"get_moneyUpkeep")] static class P_Gratis1{ static void Postfix(MonsterScriptableObject __instance, ref int __result){ if(Modelos.Nosso(__instance)) __result=0; } }
[HarmonyPatch(typeof(MonsterScriptableObject),"get_soulUpkeep")] static class P_Gratis2{ static void Postfix(MonsterScriptableObject __instance, ref int __result){ if(Modelos.Nosso(__instance)) __result=0; } }
[HarmonyPatch(typeof(MonsterScriptableObject),"get_description")] static class P_MonstroDesc{ static void Postfix(MonsterScriptableObject __instance, ref string __result){ MonstroNovo m; if(__instance!=null&&Modelos.PorId.TryGetValue(__instance.id,out m)&&m.Descricao.Length>0) __result=m.Descricao; } }
[HarmonyPatch(typeof(Enemy),"LoadMonsterData")] static class P_MonstroCorpo{ static void Postfix(Enemy __instance){ try{ Modelos.AplicarNoInimigo(__instance); }catch(Exception e){ Debug.LogError("RIP: erro em modelo do monstro: "+e); } } }
[HarmonyPatch(typeof(Enemy),"TakeDamage")] static class P_UltimoGolpe{ static void Prefix(Enemy __instance, Entity instigator){ if(__instance!=null&&instigator!=null&&Modelos.Nosso(__instance.myMonsterData)) Modelos.UltimoGolpe[__instance]=instigator; } static void Postfix(Enemy __instance){ if(__instance!=null) Modelos.UltimoGolpe.Remove(__instance); } }
/* modo construir: o jogo tira o monstro da plataforma; os irmãos dele saem juntos */
[HarmonyPatch(typeof(Spawner),"OnGameModeChanged")] static class P_DivideConstruir{ static void Postfix(Spawner __instance){ if(Game.Instance!=null&&Game.Instance.gameMode==Game.GameMode.BUILD) Seguro.Rodar("família no modo construir",()=>Modelos.TirarFamilia(__instance)); } }
[HarmonyPatch(typeof(Entity),"SendLootToContainers")] static class P_OuroNativoQA{ static void Prefix(Entity __instance,int __0){ if(Arena.Ativa&&__instance is Enemy&&__instance.GetComponent<DivisaoRip>()!=null) Modelos.OuroNativoQA[__instance.GetInstanceID()]=__0; } }
[HarmonyPatch(typeof(Enemy),"OnDestroy")] static class P_FilhoFimQA { static void Prefix(Enemy __instance){ var d=__instance.GetComponent<DivisaoRip>(); if(d!=null) Debug.Log("RIP-QA filho destruído "+__instance.GetInstanceID()+" geração="+d.ger+" vivo="+__instance.isAlive+" hp="+__instance.health.value+" pos="+__instance.transform.position); } }
[HarmonyPatch(typeof(Enemy),"Death")] static class P_Divide{ static void Postfix(Enemy __instance){ Seguro.Rodar("divisão do monstro",()=>Modelos.Dividir(__instance)); } }
[HarmonyPatch(typeof(Enemy),"DropXP")] static class P_MonstroXP{ static void Postfix(Enemy __instance){ try{ Modelos.BonusXP(__instance); }catch(Exception e){ Debug.LogError("RIP: erro em bônus de XP: "+e); } } }
/* saves antigos: quando a lista de monstros do jogador fica pronta, entrega o que faltar */
public class VigiaMonstros : MonoBehaviour { float prox; void Update(){ if(Time.unscaledTime<prox) return; prox=Time.unscaledTime+2f; try{ var p=Player.Instance; if(p==null) return; if(p.monsters!=null&&p.monsters.all!=null&&p.monsters.all.Count>0) Modelos.Entregar(p.monsters); if(GameManager.state.ToString()=="IN_GAME"&&p.research!=null) Itens.Liberar(p.research); }catch(Exception e){ Seguro.Rodar("vigia",()=>{ throw e; }); } } }
}


