// QA37: predict only native door-wall adjacency for newly placed fixed exterior rooms.
// This can veto a preview, never force native validity, move walls, create doors or alter save loading.
using System;using System.Linq;using System.Collections.Generic;using UnityEngine;using HarmonyLib;
namespace RipMod {
 internal static class Q37DoorProjection {
  public static bool ValidSlot(bool projectedBoundary,bool corner,bool normal1,bool normal2,bool tangent1,bool tangent2,bool hasExistingRef,bool exactExisting)
   =>projectedBoundary&&!corner&&!normal1&&!normal2&&tangent1&&tangent2&&(!hasExistingRef||exactExisting);
 }
 internal static class Q37Placement {
  public static bool Check(SalaDados d,Vector2Int pos,int angle,out string reason){
   reason="";
   if(d==null||!d.Fixas||d.Composto)return true;
   if(Salas.Chao==null){reason="Nao foi possivel verificar as portas desta sala.";return false;}
   try{
    var grid=Salas.Chao;var oc=Preview.Position.GetOccupiedCells(pos,d.Tamanho,Quaternion.Euler(0,angle,0));var cells=new HashSet<Vector2Int>(oc.Item1);
    bool Boundary(Vector2Int c)=>cells.Contains(c)&&(c.x==oc.Item2.x||c.x==oc.Item3.x||c.y==oc.Item2.y||c.y==oc.Item3.y);
    bool Corner(Vector2Int c)=>(c.x==oc.Item2.x||c.x==oc.Item3.x)&&(c.y==oc.Item2.y||c.y==oc.Item3.y);
    // Native predicate for existing objects; new perimeter predicted only, never applied to the grid.
    bool Wall(Vector2Int c)=>grid.IsInGrid(c)&&(Boundary(c)||Preview.Position.IsAdjacentWall(grid,c));
    var seen=new HashSet<Vector2Int>();int index=0;
    foreach(var p in d.Portas){
     var c=pos+Salas.Gira(d.CelLocal(p),angle);int a=(SalaDados.AnguloFora(p.Lado)+angle)%360;
     if(!grid.IsInGrid(c)||!seen.Add(c)){reason="Porta "+(index+1)+": celula fora do terreno ou duplicada.";return false;}
     var cell=grid.GetCellFromGridPosition(c);if(cell==null){reason="Porta "+(index+1)+": celula indisponivel.";return false;}
     var wall=cell.cellObject as Wall;var door=wall!=null?wall.myDoor:null;
     bool has=wall!=null&&(wall.HasDoor()||door!=null);
     bool exact=has&&wall.HasDoor()&&door!=null&&door.isBuilt&&door.buildPosition==c&&(Salas.Ang(door.transform.rotation)-a)%180==0;
     var groups=Preview.Position.GetDoorAdjacencies(c,1,a);
     bool normal1=groups.Item1.Any(Wall),normal2=groups.Item2.Any(Wall),tangent1=groups.Item3.Any(Wall),tangent2=groups.Item4.Any(Wall);
     if(!Q37DoorProjection.ValidSlot(Boundary(c),Corner(c),normal1,normal2,tangent1,tangent2,has,exact)){
      reason="Porta "+(index+1)+" em "+c+": passagem bloqueada por parede vizinha ou abertura incompatível. Mova ou gire o comodo para manter todas as portas.";return false;
     }
     index++;
    }
    if(index==0){reason="Comodo fixo sem abertura definida.";return false;}
    return true;
   }catch(Exception){reason="Nao foi possivel verificar as portas desta sala.";return false;}
  }
 }
 // Grid.BuildObject is also used by save load/preview/Room.Place: do not patch it.
 // Native click checks isValid before charging; re-check the NEW room at this single entry.
 [HarmonyPatch(typeof(Grid),"OnClicked")] static class P_Q37NewRoomClick {
  static bool Prefix(Grid __instance){
   if(!Salas.Pronto||__instance!=Salas.Chao)return true;
   var preview=Dungeon.Instance.objects.preview.previewObject;var prefab=preview!=null?preview.objectPrefab:null;
   if(preview==null||!preview.isValid||prefab==null||prefab.isBuilt||!(prefab is Room))return true;
   var s=prefab.GetComponent<SalaRip>();if(s==null||s.D==null||Q37Placement.Check(s.D,preview.position,Salas.Ang(preview.rotation),out var why))return true;
   Salas.Aviso(why);return false;
  }
 }
}

