using System;using System.Collections;using System.IO;using System.Linq;using UnityEngine;using HarmonyLib;using Pathfinding;
namespace RipMod {
internal static class Q44Probe {
 public static IEnumerator Run(Arena a){
  if(!Arena.Ativa||!Arena.SomenteConstrucao||!Q34ArenaScope.Fresh(SavesIsolados.Pasta)){a.Prova(false,"QA44 arena guard","not fresh");yield break;}
  var g=Salas.Chao;var r=g.GetComponent<Renderer>();var m=g.GetGridMetrics();var p=Player.Instance.research;
  a.Nota("FLOOR "+g.name+" transform "+g.transform.position+" scale "+g.transform.lossyScale+" bounds "+r.bounds+" size "+g.gridWidth+"x"+g.gridHeight+" metrics "+m);
  for(int i=0;i<g.transform.childCount;i++){var t=g.transform.GetChild(i);a.Nota("FLOOR CHILD "+t.name+" pos "+t.position+" scale "+t.lossyScale+" isContainer="+(t==g.objectsContainer));}
  a.Nota("objectsContainer "+g.objectsContainer.name+" parent "+g.objectsContainer.parent.name+" children "+g.objectsContainer.childCount);
  foreach(var c in g.GetComponents<Collider>())a.Nota("FLOOR COLLIDER "+c.GetType().Name+" bounds "+c.bounds);
  foreach(var graph in AstarPath.active.data.graphs){var q=graph as GridGraph;a.Nota("GRAPH "+graph.GetType().Name+(q==null?"":$" width={q.width} depth={q.depth} nodeSize={q.nodeSize} center={q.center} rotation={q.rotation}"));}
  var cam=CameraController.Instance;var tr=Traverse.Create(cam);a.Nota("CAMERA "+string.Join(",",new[]{"xMax","xMin","zMax","zMin","minZoom","maxZoom"}.Select(k=>k+"="+tr.Field(k).GetValue())));
  a.Nota("RESEARCH MODE "+Game.Instance.data.mode+" completed="+p.completedResearchIDs.Count);
  foreach(var n in Pooling.ResearchNodes.listsByRealmID[-1])a.Nota("BASIC "+n.id+" "+n.localizedName+" "+n.coordinates+" "+n.rarity+" cost="+n.cost+" visible="+n.alwaysVisible+" researched="+p.completedResearchIDs.Contains(n.id));
  a.Prova(g.gridWidth==50&&g.gridHeight==50&&g.cells!=null,"QA44 real baseline","50 grid and native research list");yield return null;
 }
}}
