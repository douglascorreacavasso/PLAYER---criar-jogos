using System;
using System.Collections.Generic;
using System.Linq;
using System.Reflection;
namespace UnityEngine {
 public class Object {
  public static T[] FindObjectsByType<T>(FindObjectsSortMode _) where T:class=>Fixture.Enemies.OfType<T>().ToArray();
  public static void Destroy(Object o){if(o is GameObject go)go.transform.Detach();}
 }
 public enum FindObjectsSortMode{None}
 public enum QueryTriggerInteraction{Collide}
 public struct Vector2 {public float x,y;public Vector2(float x,float y){this.x=x;this.y=y;}public static Vector2 zero=>new(0,0);public static Vector2 one=>new(1,1);public static Vector2 up=>new(0,1);public static Vector2 right=>new(1,0);public static Vector2 operator+(Vector2 a,Vector2 b)=>new(a.x+b.x,a.y+b.y);public static float Distance(Vector2 a,Vector2 b)=>MathF.Sqrt((a.x-b.x)*(a.x-b.x)+(a.y-b.y)*(a.y-b.y));}
 public struct Vector2Int {public int x,y;public Vector2Int(int x,int y){this.x=x;this.y=y;}public static bool operator==(Vector2Int a,Vector2Int b)=>a.x==b.x&&a.y==b.y;public static bool operator!=(Vector2Int a,Vector2Int b)=>!(a==b);public override bool Equals(object o)=>o is Vector2Int v&&this==v;public override int GetHashCode()=>HashCode.Combine(x,y);}
 public struct Vector3 {public float x,y,z;public Vector3(float x,float y,float z){this.x=x;this.y=y;this.z=z;}public static Vector3 zero=>new(0,0,0);public static Vector3 down=>new(0,-1,0);public float sqrMagnitude=>x*x+y*y+z*z;public static Vector3 operator+(Vector3 a,Vector3 b)=>new(a.x+b.x,a.y+b.y,a.z+b.z);public static Vector3 operator-(Vector3 a,Vector3 b)=>new(a.x-b.x,a.y-b.y,a.z-b.z);public static bool operator==(Vector3 a,Vector3 b)=>a.x==b.x&&a.y==b.y&&a.z==b.z;public static bool operator!=(Vector3 a,Vector3 b)=>!(a==b);public override bool Equals(object o)=>o is Vector3 v&&this==v;public override int GetHashCode()=>HashCode.Combine(x,y,z);}
 public struct Vector4 {public Vector4(float a,float b,float c,float d){}}
 public struct Quaternion {}
 public struct Bounds {public Vector3 center,size;public Bounds(Vector3 c,Vector3 s){center=c;size=s;}}
 public class ScriptableObject:Object{public static T CreateInstance<T>()where T:new()=>new T();}
 public class Component:Object {public GameObject gameObject;public Transform transform=>gameObject.transform;public T GetComponentInParent<T>()where T:class {var t=transform;while(t!=null){if(t.owner!=null&&t.owner.Get<T>() is T v)return v;t=t.parent;}return null;}}
 public class MonoBehaviour:Component{}
 public class Transform {public GameObject owner;public Transform parent;public Vector3 position;public string name=>owner?.name??"container";public readonly List<Transform> children=new();public int childCount=>children.Count;public Transform GetChild(int i)=>children[i];public void SetParent(Transform t,bool keep){Detach();parent=t;t.children.Add(this);}public void Detach(){parent?.children.Remove(this);parent=null;}public bool IsChildOf(Transform t){for(var p=parent;p!=null;p=p.parent)if(ReferenceEquals(p,t))return true;return false;}public Vector3 InverseTransformPoint(Vector3 v)=>v-position;}
 public class GameObject:Object {public string name;public int layer;public Transform transform;public bool active=true;readonly List<object> parts=new();public GameObject(string name){this.name=name;transform=new(){owner=this};}public void SetActive(bool b){active=b;}public T AddComponent<T>()where T:Component,new(){var c=new T{gameObject=this};parts.Add(c);return c;}public void Add(object x){parts.Add(x);}public T Get<T>()where T:class=>parts.OfType<T>().FirstOrDefault();}
 public class Mesh:Object {public string name;public Vector3[] vertices;public Vector2[] uv;public int[] triangles;public void RecalculateNormals(){}public void RecalculateBounds(){}}
 public class Material:Object {public Material(){}public Material(Material m){}public bool HasProperty(string _)=>true;public void SetVector(string _,Vector4 __){}}
 public class MeshFilter:Component {public Mesh sharedMesh;}
 public class MeshRenderer:Component {public Material sharedMaterial=new();public Bounds bounds;}
 public class MeshCollider:Component {public Mesh sharedMesh;public object sharedMaterial;public bool isTrigger;}
 public struct RaycastHit {public MeshCollider collider;public Vector3 normal,point;}
 public static class Physics {public const int DefaultRaycastLayers=0;public static int syncs;public static void SyncTransforms(){syncs++;}public static RaycastHit[] RaycastAll(Vector3 o,Vector3 d,float n,int l,QueryTriggerInteraction q)=>new[]{new RaycastHit{collider=Fixture.Floor.collider,normal=new Vector3(0,1,0),point=new Vector3(o.x,0,o.z)}};}
 public static class Debug{public static int errors;public static void LogError(string s){errors++;}}
 public static class Time{public static float unscaledTime;}
}
namespace HarmonyLib {
 public class HarmonyPatch:Attribute{public HarmonyPatch(){}public HarmonyPatch(Type _,string __){}}
 public static class AccessTools{public static MethodInfo Method(Type t,string n)=>t.GetMethod(n,BindingFlags.Public|BindingFlags.NonPublic|BindingFlags.Instance|BindingFlags.Static);}
 public class Traverse {object obj;string field;Traverse(object obj,string field=null){this.obj=obj;this.field=field;}public static Traverse Create(object o)=>new(o);public Traverse Field(string f)=>new(obj,f);FieldInfo Info()=>obj.GetType().GetField(field,BindingFlags.Public|BindingFlags.NonPublic|BindingFlags.Instance);public T GetValue<T>()=>(T)Info().GetValue(obj);public object GetValue()=>Info().GetValue(obj);public void SetValue(object val)=>Info().SetValue(obj,val);}
}
namespace Pathfinding {
 using UnityEngine;
 public struct Int3 {public int x,z;public Int3(int x,int z){this.x=x;this.z=z;}public static explicit operator Vector3(Int3 p)=>new(p.x,0,p.z);public override bool Equals(object o)=>o is Int3 p&&x==p.x&&z==p.z;public override int GetHashCode()=>HashCode.Combine(x,z);}
 public class GraphNode {public Int3 position;public uint Tag,Penalty;public bool Walkable=true;}
 public class GridNode:GraphNode {public bool WalkableErosion=true;int mask=255;public bool HasConnectionInDirection(int i)=>(mask&(1<<i))!=0;public void SetConnectionInternal(int i,bool b){if(b)mask|=1<<i;else mask&=~(1<<i);}}
 public class GridGraph {public int width,depth;public float nodeSize=1;public Vector3 rotation=Vector3.zero,center=Vector3.zero;public int[] neighbourXOffsets={-1,0,1,0,-1,1,1,-1},neighbourZOffsets={0,1,0,-1,1,1,-1,-1};GridNode[,] nodes;public void SetDimensions(int w,int d,float s){width=w;depth=d;nodeSize=s;}public void Rebuild(){nodes=new GridNode[width,depth];for(int x=0;x<width;x++)for(int z=0;z<depth;z++)nodes[x,z]=new GridNode{position=new Int3(x,z)};}public void GetNodes(Action<GraphNode> f){foreach(var n in nodes)f(n);}public GraphNode GetNode(int x,int z)=>x>=0&&z>=0&&x<width&&z<depth?nodes[x,z]:null;public void CalculateConnections(int x,int z){} }
 public class AstarData{public object[] graphs;}
 public class AstarPath {public static AstarPath active;public AstarData data;public int scans;public HashSet<int> throwAt=new();public void Scan(GridGraph g){scans++;if(throwAt.Contains(scans))throw new InvalidOperationException("fixture Scan fault "+scans);g.Rebuild();}public void AddWorkItem(Action a)=>a();public void FlushWorkItems(){}public void FloodFill(){}}
}
public class Grid:UnityEngine.Component{}
public class FloorGrid:Grid {
 public int gridWidth,gridHeight,layoutReads;public Cell[,] cells;public UnityEngine.Transform objectsContainer;
 public UnityEngine.MeshCollider collider;public UnityEngine.MeshRenderer renderer;
 public FloorGrid(int size){gameObject=new UnityEngine.GameObject("floor");gameObject.Add(this);renderer=gameObject.AddComponent<UnityEngine.MeshRenderer>();collider=gameObject.AddComponent<UnityEngine.MeshCollider>();renderer.bounds=new UnityEngine.Bounds(new(size/2f,0,size/2f),new(size,1,size));objectsContainer=new UnityEngine.Transform();gridWidth=gridHeight=size;cells=new Cell[size,size];for(int x=0;x<size;x++)for(int z=0;z<size;z++)cells[x,z]=new Cell(new(x,z));}
 public T GetComponent<T>()where T:class {layoutReads++;return gameObject.Get<T>();}
 public (float,float,UnityEngine.Vector3) GetGridMetrics()=>(1,1,UnityEngine.Vector3.zero);
 public UnityEngine.Vector3 GetWorldPosition(UnityEngine.Vector2Int p)=>new(p.x,0,p.y);
 public UnityEngine.Vector2Int ToGridPosition(UnityEngine.Vector3 p)=>new((int)Math.Floor(p.x),(int)Math.Floor(p.z));
 public bool IsInGrid(UnityEngine.Vector2Int p)=>p.x>=0&&p.y>=0&&p.x<gridWidth&&p.y<gridHeight;
}
public class Cell {public UnityEngine.Vector2Int pos;public Cell(UnityEngine.Vector2Int p){pos=p;}}
public class Enemy:UnityEngine.Component {public bool isAlive=true;}
public class Game {public static Game Instance;public List<object> heroes=new();public enum GameMode{BUILD,OTHER};public GameMode gameMode=GameMode.BUILD;}
public static class GameManager {public static string state="IN_GAME";}
public class Player{public static Player Instance;public PlayerResearch research=new();}
public class PlayerResearch{public List<int> completedResearchIDs=new();public ResearchNode activeResearch;public UnityEngine.Vector2Int researchVisitors;}
public class ResearchNode:UnityEngine.ScriptableObject{public int id,realmID,revealRadius;public string name;public enum Rarity{Common,Rare};public Rarity rarity;public UnityEngine.Vector2 coordinates;public bool alwaysVisible,isVisible,isResearched;public object icon;public List<GridObject> unlockItems;public List<MonsterScriptableObject> unlockMonsters;public List<OverseerAbility> unlockOverseerAbilities;}
public class SoulNode:ResearchNode{public List<UnityEngine.Vector2> coordinateList;}
public class GridObject{public UnityEngine.Vector2Int size;}
public class MonsterScriptableObject{}
public class OverseerAbility{}
public class ResearchMapGenerator{}
public class ResearchObject{public ResearchNode myNode;}
public class DungeonObjects{}
public static class Salas{public static FloorGrid Chao;}
public class CameraController{public static CameraController Instance;public float xMax=50,zMax=50,maxZoom=35;}
public static class Seguro{public static void Rodar(string _,Action a)=>a();}
public static class Plugin{public static Logger Log=new();public class Logger{public int warnings;public void LogInfo(string _){}public void LogWarning(string _){warnings++;}}}
namespace Pooling{
 public static class ResearchNodes{public static List<ResearchNode> all=new();public static Dictionary<int,ResearchNode> byID=new();public static Dictionary<int,List<ResearchNode>> listsByRealmID=new();public static int totalAvailableCount;}
 public static class GridObjects{public static Dictionary<int,GridObject> byID=new();}
}
namespace Preview {public static class Position {public static (object,UnityEngine.Vector2Int,UnityEngine.Vector2Int) GetOccupiedCells(UnityEngine.Vector2Int p,UnityEngine.Vector2Int s,UnityEngine.Quaternion q)=>(null,p,p);}}
public static class Fixture {
 public static readonly List<Enemy> Enemies=new();
 public static FloorGrid Floor;
 public static Pathfinding.GridGraph Graph=>Pathfinding.AstarPath.active.data.graphs[0] as Pathfinding.GridGraph;
 public static void Reset(int size=50){
  Floor=new FloorGrid(size);Salas.Chao=Floor;CameraController.Instance=new CameraController();Game.Instance=new();Player.Instance=new();Enemies.Clear();
  var g=new Pathfinding.GridGraph();g.SetDimensions(size,size,1);g.Rebuild();var a=new Pathfinding.AstarPath{data=new Pathfinding.AstarData{graphs=new object[]{g}}};Pathfinding.AstarPath.active=a;
  var n=g.GetNode(0,0) as Pathfinding.GridNode;n.Tag=7;n.Penalty=77;n.Walkable=false;n.WalkableErosion=false;
  Pooling.ResearchNodes.all=new();Pooling.ResearchNodes.byID=new();Pooling.ResearchNodes.listsByRealmID=new();foreach(int id in new[]{RipMod.Q44Expansion.First,RipMod.Q44Expansion.Second}){var node=new ResearchNode{id=id};Pooling.ResearchNodes.byID.Add(id,node);Pooling.ResearchNodes.all.Add(node);}
 }
}
