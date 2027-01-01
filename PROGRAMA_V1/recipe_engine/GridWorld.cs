using System.Text.Json;
using RipMod;
record Cell(int X,int Y);
record Segment(string Key,int Side,bool BlockAB,bool BlockBC,int From,int To,Cell[] Steps,string Receipt,string? Batch=null);
record SegmentFile(string SourceDigest,Segment[] Entries);
sealed class GridWorld {
 public readonly int Side;public readonly bool BlockAB,BlockBC;
 public GridWorld(int side,bool ab,bool bc){Side=side;BlockAB=ab;BlockBC=bc;}
 public int Room(Cell p)=>p.X/Side;
 public Cell Center(int r)=>new(r*Side+Side/2,Side/2);
 public bool Inside(Cell p)=>p.X>=0&&p.X<3*Side&&p.Y>=0&&p.Y<Side;
 public IEnumerable<Cell> Neighbors(Cell p){
  foreach(var n in new[]{new Cell(p.X-1,p.Y),new Cell(p.X+1,p.Y),new Cell(p.X,p.Y-1),new Cell(p.X,p.Y+1)}){
   if(!Inside(n))continue;int a=Room(p),b=Room(n);if(a!=b&&(p.Y!=Side/2||n.Y!=Side/2||Math.Min(a,b)==0&&BlockAB||Math.Min(a,b)==1&&BlockBC))continue;yield return n;
  }
 }
 public static bool CanStep(bool pending,bool path,bool movable,bool travelling,bool alive)=>Q79Contract.CanIssue(pending,path,movable,travelling,alive);
 public static bool CanArrive(bool callback,bool alive,bool targetRoom,bool safe)=>Q79Contract.AcceptCallback(callback,alive,targetRoom,safe);
 public List<Cell>? Search(Cell start,Cell end){
  GridMemory.Searches++;var queue=new Queue<Cell>();var prev=new Dictionary<Cell,Cell?>{{start,null}};queue.Enqueue(start);
  while(queue.Count>0){var p=queue.Dequeue();GridMemory.Visited++;if(p==end){var path=new List<Cell>();Cell? q=p;while(q!=null){path.Add(q);q=prev[q];}path.Reverse();return path;}foreach(var n in Neighbors(p))if(!prev.ContainsKey(n)){prev.Add(n,p);queue.Enqueue(n);}}return null;
 }
 public string Key(int from,int to)=>$"grid/1:{Side}:{BlockAB}:{BlockBC}:{from}:{to}";
 public bool ValidSegment(Segment s){
  return s.Key==Key(s.From,s.To)&&s.Side==Side&&s.BlockAB==BlockAB&&s.BlockBC==BlockBC&&s.From is >=0 and <=2&&s.To is >=0 and <=2&&Math.Abs(s.From-s.To)==1&&s.Steps!=null&&s.Steps.Length==Side+1&&s.Steps[0]==Center(s.From)&&s.Steps[^1]==Center(s.To)&&s.Steps.Distinct().Count()==s.Steps.Length&&s.Steps.All(Inside)&&s.Steps.Zip(s.Steps.Skip(1)).All(x=>Neighbors(x.First).Contains(x.Second));
 }
 public List<Cell>? Plan(Cell start,Cell end){
  int a=Room(start),b=Room(end);if(start!=Center(a)||end!=Center(b)||a==b)return Search(start,end);
  var route=new List<Cell>{start};for(int r=a;r!=b;r+=Math.Sign(b-a)){
   int next=r+Math.Sign(b-a);var key=Key(r,next);
   if(!GridMemory.Cold&&GridMemory.TryGet(key,out var existing)&&ValidSegment(existing)){GridMemory.Hits++;route.AddRange(existing.Steps.Skip(1));}
   else {var cells=Search(Center(r),Center(next));if(cells==null)return null;var segment=new Segment(key,Side,BlockAB,BlockBC,r,next,cells.ToArray(),"");if(!ValidSegment(segment))return null;route.AddRange(cells.Skip(1));}
  }return route;
 }
 public void ObserveArrival(List<Cell> actual){
  if(actual.Count<2)return;for(int i=0;i+Side<actual.Count;i+=Side){var cells=actual.Skip(i).Take(Side+1).ToArray();var a=Room(cells[0]);var b=Room(cells[^1]);var item=new Segment(Key(a,b),Side,BlockAB,BlockBC,a,b,cells,"");if(ValidSegment(item))GridMemory.Stage(item);}
 }
}
static class GridMemory {
 static readonly Dictionary<string,Segment> Known=new(),Pending=new();
 public static int Searches,Visited,Hits;public static bool Cold;
 static string Digest="",FilePath="";
 public static void Initialize(string directory,string digest){
  Digest=digest;FilePath=Path.Combine(directory,"grid-cache.json");Known.Clear();if(!File.Exists(FilePath))return;
  var f=JsonSerializer.Deserialize<SegmentFile>(File.ReadAllText(FilePath));if(f==null||f.SourceDigest!=Digest||f.Entries==null||f.Entries.Length>128)throw new InvalidOperationException("grid cache source invalid");
  foreach(var s in f.Entries){if(s.Side is <3 or >9||!new GridWorld(s.Side,s.BlockAB,s.BlockBC).ValidSegment(s)||s.Receipt==null||s.Receipt.Length!=64||!s.Receipt.All(Uri.IsHexDigit)||!ValidReceipt(directory,s.Receipt,s.Batch)||!Known.TryAdd(s.Key,s))throw new InvalidOperationException("grid cache segment invalid");}
 }
 static bool ValidReceipt(string directory,string receipt,string? batch){
  string path=Path.Combine(directory,batch==null?"receipts":"batches",(batch??receipt)+".json");if(batch!=null&&(batch.Length!=64||!batch.All(Uri.IsHexDigit)))return false;if(!File.Exists(path)||new FileInfo(path).Length>2000000)return false;
  try{using var doc=JsonDocument.Parse(File.ReadAllText(path));var e=batch==null?doc.RootElement:doc.RootElement.GetProperty("reports").EnumerateArray().Single(x=>x.GetProperty("receiptHash").GetString()==receipt);return e.GetProperty("receiptHash").GetString()==receipt&&e.GetProperty("outcome").GetString()=="PASSED_MICROTEST"&&e.GetProperty("failed").GetArrayLength()==0&&e.GetProperty("checks").EnumerateArray().Any(x=>(x.GetString()??"").Contains("shared-grid"));}catch{return false;}
 }
 public static void Begin(bool cold){Cold=cold;Hits=Searches=Visited=0;Pending.Clear();}
 public static bool TryGet(string key,out Segment segment)=>Known.TryGetValue(key,out segment!);
 public static void Stage(Segment s){Pending.TryAdd(s.Key,s);}
 public static object[] Export()=>Known.Values.Where(x=>x.Batch!="pending").OrderBy(x=>x.Key).Select(x=>(object)new{key=x.Key,from=x.From,to=x.To,side=x.Side,steps=x.Steps,receipt=x.Receipt,batch=x.Batch}).ToArray();
 public static string Metrics=>$"shared-grid searches={Searches}; visited={Visited}; reused={Hits}; observedSegments={Pending.Count}";
 public static void Commit(string receipt){
  foreach(var x in Pending)Known.TryAdd(x.Key,x.Value with{Receipt=receipt});
  if(Pending.Count==0)return;Save();}
 public static void Defer(string receipt){foreach(var x in Pending)Known.TryAdd(x.Key,x.Value with{Receipt=receipt,Batch="pending"});}
 public static void FinalizeBatch(string batch){bool any=false;foreach(var x in Known.Where(x=>x.Value.Batch=="pending").ToArray()){Known[x.Key]=x.Value with{Batch=batch};any=true;}if(any)Save();}
 static void Save(){var tmp=FilePath+".tmp-"+Guid.NewGuid().ToString("N");try{using(var w=new FileStream(tmp,FileMode.CreateNew,FileAccess.Write,FileShare.None)){JsonSerializer.Serialize(w,new SegmentFile(Digest,Known.Values.ToArray()));w.Flush(true);}File.Move(tmp,FilePath,true);}finally{if(File.Exists(tmp))File.Delete(tmp);}
 }
 public static void Reset(){if(File.Exists(FilePath)){var backup=FilePath+".backup-"+Guid.NewGuid().ToString("N");File.Copy(FilePath,backup,false);}Known.Clear();Pending.Clear();if(File.Exists(FilePath))File.Delete(FilePath);}
}
