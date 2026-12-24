using System;using System.Collections.Generic;using System.Linq;using System.IO;using Newtonsoft.Json.Linq;using UnityEngine;using PlayerDungeonDesign;
namespace RipMod {
public static class Q19Catalog {
 public const string Pin=Q19CatalogData.Pin;const string EcoName=Q19CatalogData.EcoName,FonteName=Q19CatalogData.FonteName;
 static bool tried,valid;static Dictionary<string,JObject> models=new Dictionary<string,JObject>();static Dictionary<int,Texture2D> icons=new Dictionary<int,Texture2D>();
 public static bool IsName(string name)=>name==EcoName||name==FonteName;
 public static bool Ready(){if(tried)return valid;tried=true;try{
  string path=Path.Combine(Plugin.Pasta,"player-dungeon-catalog.json");if(!File.Exists(path))return false;models=Q19CatalogData.Parse(File.ReadAllBytes(path));
  valid=true;return true;
 }catch(Exception ex){models.Clear();Plugin.Log.LogWarning("RIP QA19 catálogo recusado: "+ex.GetType().Name);return false;}}
 public static RModelo Model(string name){if(!IsName(name)||!Ready()||!models.TryGetValue(name,out var m))return null;return new RModelo{Nome=name,J=(JObject)m.DeepClone(),Tex=new Texture2D[m["mats"].Count()]};}
 public static MonstroNovo Monster()=>new MonstroNovo{Id=Q19Rules.Eco,Nome="Eco-Orbe",Modelo=EcoName,Icone="",Descricao="Desafio direita-esquerda-direita por movimento real; ouro limitado ao espaço nativo do herói, foco sem API não aplicado.",Ataque=4,Escala=1,GiroY=0};
 public static ItemNovo Machine()=>new ItemNovo{Id=Q19Rules.Fonte,Nome="Fonte de Agilidade",Modelo=FonteName,Icone="",Mundo="",Descricao="Atravesse esquerda-direita dentro da sala; +25% velocidade por 18s, cooldown 20s, sem acumular.",Preco=0,Visual="modelo3d",Categoria="Decoration",BaseTipo="GridObject",BaseCampo="",BaseValor="",Excluir=Array.Empty<string>(),MundoAberta="",Comportamento=""};
 public static Texture2D Icon(int id){if(!Q19Rules.Accepted(id)||!Ready())return null;if(icons.TryGetValue(id,out var t))return t;t=new Texture2D(48,48,TextureFormat.RGBA32,false);var pix=new Color[48*48];for(int y=0;y<48;y++)for(int x=0;x<48;x++){float d=Mathf.Abs(x-23.5f)+Mathf.Abs(y-23.5f);pix[y*48+x]=d<16?(id==Q19Rules.Eco?new Color(.62f,.34f,.96f):new Color(.15f,.8f,.9f)):d<20?new Color(.85f,.9f,.9f):new Color(.11f,.16f,.22f);}t.SetPixels(pix);t.Apply();icons[id]=t;return t;}
}
}
