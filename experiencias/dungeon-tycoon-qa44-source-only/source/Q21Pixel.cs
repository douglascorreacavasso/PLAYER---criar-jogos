using UnityEngine;
using System;
using System.Linq;
namespace RipMod {
public static class Q21Pixel {
 public static bool Enabled(string model)=>model=="player-qa21-kitchen"||(model!=null&&model.StartsWith("player-autoral-",StringComparison.Ordinal));
 public static Texture2D Texture(Color baseColor,string label){
  const int N=16;var t=new Texture2D(N,N,TextureFormat.RGBA32,false);
  bool wood=label.Contains("balcao")||label.Contains("tampo")||label.Contains("gaveta")||label.Contains("assento")||label=="pe"||label.Contains("travessa");
  var p=new Color32[N*N];int seed=19;foreach(char ch in label)seed=unchecked(seed*31+ch);
  for(int y=0;y<N;y++)for(int x=0;x<N;x++){
   int h=unchecked(seed+x*73856093+y*19349663);
   h^=h>>13;h=unchecked(h*1274126177);h^=h>>16;
   float shade=.76f+((h&7)/7f)*.36f;
   if(wood){if(y%5==0)shade*=.69f;else if(y%5==1)shade*=1.08f;if((x+(y/5)*3)%13==0)shade*=.83f;}
   else {if(x==0||y==0)shade*=.72f;if(x==1||y==N-2)shade*=1.08f;}
   p[y*N+x]=new Color(Mathf.Clamp01(baseColor.r*shade),Mathf.Clamp01(baseColor.g*shade),Mathf.Clamp01(baseColor.b*shade),1f);
  }
  t.SetPixels32(p);t.Apply(false,true);t.wrapMode=TextureWrapMode.Repeat;t.filterMode=FilterMode.Point;return t;
 }
 public static void Material(Material m,Color c,string label){
  var tex=Texture(c,label);
  foreach(var n in new[]{"_BaseMap","_MainTex"})if(m.HasProperty(n))m.SetTexture(n,tex);
  foreach(var n in new[]{"_BaseColor","_Color"})if(m.HasProperty(n))m.SetColor(n,Color.white);
  foreach(var n in new[]{"_Smoothness","_Glossiness","_Metallic","_AlphaClip"})if(m.HasProperty(n))m.SetFloat(n,0);
  if(m.HasProperty("_EmissionColor"))m.SetColor("_EmissionColor",Color.black);
  m.DisableKeyword("_EMISSION");m.DisableKeyword("_ALPHATEST_ON");m.DisableKeyword("_METALLICSPECGLOSSMAP");
 }
 // Each triangle has its own flat-normal and per-plane pixel UV; triangle count/positions unchanged.
 public static void Mesh(Mesh mesh,Vector3[] original,int[] ix){
  Vector3 min=original[0],max=original[0];foreach(var p in original){min=Vector3.Min(min,p);max=Vector3.Max(max,p);}
  var v=new Vector3[ix.Length];var uv=new Vector2[ix.Length];var ii=new int[ix.Length];
  for(int i=0;i<ix.Length;i+=3){
   var a=original[ix[i]];var b=original[ix[i+1]];var c=original[ix[i+2]];
   var n=Vector3.Cross(b-a,c-a);float x=Mathf.Abs(n.x),y=Mathf.Abs(n.y),z=Mathf.Abs(n.z);int u=0,w=2;
   if(x>=y&&x>=z){u=2;w=1;}else if(z>=y){u=0;w=1;}
   for(int j=0;j<3;j++){int k=i+j;var p=original[ix[k]];v[k]=p;ii[k]=k;uv[k]=new Vector2((p[u]-min[u])/Mathf.Max(.00001f,max[u]-min[u]),(p[w]-min[w])/Mathf.Max(.00001f,max[w]-min[w]));}
  }
  mesh.Clear();if(v.Length>65000)mesh.indexFormat=UnityEngine.Rendering.IndexFormat.UInt32;mesh.vertices=v;mesh.uv=uv;mesh.triangles=ii;mesh.RecalculateNormals();mesh.RecalculateBounds();
 }
}}


