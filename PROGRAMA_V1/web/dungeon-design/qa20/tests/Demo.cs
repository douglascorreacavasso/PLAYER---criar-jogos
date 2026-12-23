using System;using System.Collections.Generic;using System.Linq;using System.Text.Json;using RipMod;using static RipMod.Q20Rules;
class D {
sealed class Host:IHost{public Board B;public Board Read()=>B;public bool ApplyLayout(Board p,string h){if(Digest(B)!=h)return false;B=p.Copy(p.Pieces);return true;}public bool Restore(Board b){B=b.Copy(b.Pieces);return true;}}
static object PieceJson(Piece p)=>new{id=p.Id,type=p.Type,kind=p.Kind.ToString(),x=p.Pos.X,y=p.Pos.Y,w=p.W,h=p.H,fix=p.Fixed};
static void Main(){
var b=new Board{W=9,H=5,Entrance=new Cell(0,2)};for(int x=0;x<9;x++)for(int y=0;y<5;y++){var c=new Cell(x,y);b.Floor.Add(c);b.Zones[c]="main";}
for(int i=0;i<4;i++)b.Pieces.Add(new Piece{Id="ornamento-"+i,Type="decoracao-"+i,Zone="main",Kind=Kind.Decoration,W=1,H=1,Pos=new Cell(2+i,1),Blocks=true});
b.Pieces.Add(new Piece{Id="entrada1",Type="porta",Zone="main",Kind=Kind.Door,Fixed=true,W=1,H=1,Pos=new Cell(1,2)});
var host=new Host{B=b};var state=new DayState();var stages=new List<object>{new{used=0,reason="original sintetico",hash=Digest(b),score=Score(b),pieces=b.Pieces.Select(PieceJson)}};
for(int i=0;i<4;i++){var p=Propose(host.B,state,1);var good=TryCommit(host,p,state,1,out state,out var status);stages.Add(new{used=state.Used,reason=good?status:p.Reason,hash=Digest(host.B),score=Score(host.B),pieces=host.B.Pieces.Select(PieceJson)});}
Console.WriteLine(JsonSerializer.Serialize(new{schema="player-qa20-proof/1",synthetic=true,unity=false,board=new{w=9,h=5,entrance=new{x=0,y=2}},research=new[]{new{id=Corneta200,label="Corneta 200",kind="normal inicial"},new{id=Corneta500,label="Corneta 500",kind="normal distante"},new{id=Reorganizar,label="Auto-organização",kind="35 almas uma vez"},new{id=Mente,label="Mente coletiva",kind="normal + 4 energia"}},stages,neural=new{kind="dense-logistic-4to1",holdoutMaeBefore=.281157,holdoutMaeAfter=.040531,realGameTraining=false},guard="only verified isolated host; no Unity launch"},new JsonSerializerOptions{WriteIndented=true}));
}}
