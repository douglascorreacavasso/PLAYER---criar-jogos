using System;
namespace RipMod {
 // Authorial pixel tile. No game sprite, texture, font, or mesh is copied.
 internal static class QA22HornTile {
  public const int TexturePixels=28, DesignPixels=56;
  static readonly byte[] Dark={19,19,19,255}, Mid={39,39,39,255}, Bevel={93,93,93,255}, Low={61,61,61,255}, Inner={47,47,47,255};
  static readonly byte[] Ink={20,19,19,255}, Bronze={160,88,31,255}, Gold={225,160,55,255}, Light={255,207,102,255}, Shade={112,57,25,255};
  public static bool IsHorn(string id,int[] options){return id=="estresse"&&options!=null&&options.Length==2&&((options[0]==200&&options[1]==500)||(options[0]==500&&options[1]==200));}
  static void Put(byte[] dst,int x,int y,byte[] c){if(x<0||y<0||x>=TexturePixels||y>=TexturePixels)return;int i=((TexturePixels-1-y)*TexturePixels+x)*4;for(int j=0;j<4;j++)dst[i+j]=c[j];}
  static void Rect(byte[] b,int x,int y,int w,int h,byte[] c){for(int yy=y;yy<y+h;yy++)for(int xx=x;xx<x+w;xx++)Put(b,xx,yy,c);}
  static bool Inside(double px,double py,int[] poly){bool inside=false;for(int i=0,j=poly.Length-2;i<poly.Length;j=i,i+=2){double xi=poly[i],yi=poly[i+1],xj=poly[j],yj=poly[j+1];if((yi>py)!=(yj>py)&&px<(xj-xi)*(py-yi)/(yj-yi)+xi)inside=!inside;}return inside;}
  static void Poly(byte[] b,int[] p,byte[] c){for(int y=0;y<TexturePixels;y++)for(int x=0;x<TexturePixels;x++)if(Inside(x+.5,y+.5,p))Put(b,x,y,c);}
  public static byte[] Generate(){
   int n=TexturePixels;var b=new byte[n*n*4];
   for(int y=0;y<n;y++)for(int x=0;x<n;x++){
    int l=Math.Min(x,n-1-x),v=Math.Min(y,n-1-y),d=Math.Min(l,v);
    if(l+v<2)continue;
    byte[] col=d==0?Dark:d==1?Mid:d==2?(x<3||y<3?Bevel:Low):d==3?Dark:Inner;
    Put(b,x,y,col);
   }
   // 19-pixel silhouette with dark pixel outline, bronze bell and restrained highlight.
   Poly(b,new[]{5,12,9,12,9,11,15,11,22,7,23,7,23,21,22,21,15,17,9,17,9,16,5,16},Ink);
   Poly(b,new[]{7,13,10,13,10,12,15,12,21,9,22,9,22,19,21,19,15,16,10,16,10,15,7,15},Bronze);
   Poly(b,new[]{10,12,15,12,21,9,22,9,22,12,16,14,10,14},Gold);
   Rect(b,20,9,1,10,Gold);Rect(b,21,9,1,10,Light);Rect(b,22,10,1,8,Shade);
   Rect(b,8,16,1,4,Ink);Rect(b,9,19,6,1,Ink);Rect(b,14,16,1,3,Ink);
   Rect(b,9,16,1,3,Bronze);Rect(b,10,18,4,1,Bronze);Rect(b,11,12,2,1,Light);
   // Three valve stems distinguish a trumpet from a plain megaphone.
   for(int x=10;x<=14;x+=2){Rect(b,x,8,1,4,Ink);Rect(b,x,9,1,2,Gold);Rect(b,x,8,1,1,Light);Rect(b,x,12,1,1,Shade);}
   return b;
  }
 }
}

