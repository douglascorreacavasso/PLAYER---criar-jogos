import numpy as np
from numba import njit
import cv2

@njit(cache=True)
def raster(p,f,c,n,size):
    z=np.full((size,size),-1e9,np.float32); out=np.zeros((size,size,3),np.float32); normals=np.zeros_like(out)
    for tri in f:
        a,b,d=p[tri[0]],p[tri[1]],p[tri[2]];den=(b[1]-d[1])*(a[0]-d[0])+(d[0]-b[0])*(a[1]-d[1])
        if abs(den)<1e-8:continue
        for y in range(max(0,int(np.floor(min(a[1],b[1],d[1])))),min(size,int(np.ceil(max(a[1],b[1],d[1])))+1)):
            for x in range(max(0,int(np.floor(min(a[0],b[0],d[0])))),min(size,int(np.ceil(max(a[0],b[0],d[0])))+1)):
                u=((b[1]-d[1])*(x+.5-d[0])+(d[0]-b[0])*(y+.5-d[1]))/den;v=((d[1]-a[1])*(x+.5-d[0])+(a[0]-d[0])*(y+.5-d[1]))/den;w=1-u-v
                if min(u,v,w)<-1e-6:continue
                zz=u*a[2]+v*b[2]+w*d[2]
                if zz>z[y,x]:
                    z[y,x]=zz
                    for k in range(3):out[y,x,k]=u*c[tri[0],k]+v*c[tri[1],k]+w*c[tri[2],k];normals[y,x,k]=u*n[tri[0],k]+v*n[tri[1],k]+w*n[tri[2],k]
    return out,normals,z

def render(v,f,c,angle=0,clay=False,size=360,light=(.5,.7,.7),reference_view=False):
    t=np.deg2rad(angle);R=np.array([[np.cos(t),0,np.sin(t)],[0,1,0],[-np.sin(t),0,np.cos(t)]],np.float32);q=v@R.T
    normals=np.zeros_like(v);a=v[f];fn=np.cross(a[:,1]-a[:,0],a[:,2]-a[:,0]);
    for k in range(3):np.add.at(normals,f[:,k],fn)
    normals/=np.maximum(np.linalg.norm(normals,axis=1,keepdims=True),1e-9);normals=normals@R.T
    p=q.copy();s=size*.85;p[:,0]=p[:,0]*s+size/2;p[:,1]=-p[:,1]*s+size/2
    color,n,z=raster(p,f,c,normals,size);m=z>-1e8;n/=np.maximum(np.linalg.norm(n,axis=2,keepdims=True),1e-9);L=np.asarray(light);L=L/np.linalg.norm(L);diff=np.maximum(n@L,0)
    shade=.35+.65*diff
    if clay:color[:]=[.72,.73,.70];color*=shade[...,None]
    elif not reference_view:color*= (.74+.36*diff)[...,None]
    yy,xx=np.indices(m.shape);bg=np.zeros_like(color)+np.array([.12,.15,.19]);bg+=.025*(1-yy/size)[...,None]
    # soft contact indication on the presentation plane, not a recovered physical floor.
    if m.any():
        ybottom=np.where(m)[0].max();width=max(9,np.ptp(np.where(m)[1])*.37);shadow=np.exp(-((xx-size/2)/width)**2-((yy-ybottom-2)/7)**2)*.4;bg*=1-shadow[...,None]
    return np.uint8(np.clip(np.where(m[...,None],color,bg)*255+.5,0,255)),m
