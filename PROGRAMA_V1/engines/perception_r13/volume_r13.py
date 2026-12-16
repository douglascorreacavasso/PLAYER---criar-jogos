"""R13: closed, reference-conditioned relief volumes. Single-view priors, not scans."""
import cv2
import numpy as np
from skimage.measure import marching_cubes
from scipy.ndimage import distance_transform_edt


def build(rgb, mask, kind, resolution=224):
    if kind not in ('shield','pillar','disk','banner') or rgb.dtype!=np.uint8 or rgb.shape!=mask.shape+(3,) or not mask.any() or not 48<=resolution<=320:
        raise ValueError('invalid input')
    h,w=mask.shape; scale=resolution/max(h,w); w,h=max(16,round(w*scale)),max(16,round(h*scale))
    rgb=cv2.resize(rgb,(w,h),interpolation=cv2.INTER_AREA if scale<1 else cv2.INTER_CUBIC)
    m=cv2.resize(mask.astype(np.uint8),(w,h),interpolation=cv2.INTER_NEAREST)>0
    y,x=np.indices((h,w),dtype=np.float32); X=(x-(w-1)/2)/resolution; Y=((h-1)/2-y)/resolution
    lum=rgb.astype(np.float32)@np.array([.2126,.7152,.0722],np.float32)/255
    # Extend nearest valid values before smoothing; do not mix the background into relief.
    ij=distance_transform_edt(~m,return_distances=False,return_indices=True)
    gray=lum[tuple(ij)]; fine=gray-cv2.GaussianBlur(gray,(0,0),1.6)
    fine=cv2.GaussianBlur(np.clip(fine,-.12,.12),(0,0),.7)
    d=distance_transform_edt(m).astype(np.float32)/resolution
    if kind in ('shield','disk'):
        pts=np.column_stack(np.where(m)[::-1]).astype(np.float32); hull=cv2.convexHull(pts); (cx,cy),(a,b),angle=cv2.fitEllipse(hull)
        t=np.deg2rad(angle);u=((x-cx)*np.cos(t)+(y-cy)*np.sin(t))/max(a/2,1);v=(-(x-cx)*np.sin(t)+(y-cy)*np.cos(t))/max(b/2,1)
        radial=np.sqrt(u*u+v*v); rim=.015*np.exp(-((radial-.88)/.048)**2)
        tilt=.40*X if kind=='shield' else 0*X
        # local raised rim and separate central boss; back is an unobserved planar prior.
        boss=.105*np.maximum(0,1-((X+.055)/.105)**2-((Y-.015)/.105)**2)**.5 if kind=='shield' else 0
        front=tilt+.036+rim+boss+fine*.075; back=tilt-.047-.012*(1-np.minimum(radial,1))
    elif kind=='pillar':
        left=np.min(np.where(m,x,w),axis=1);right=np.max(np.where(m,x,-1),axis=1);center=(left+right)/2;half=np.maximum((right-left)/2,1)
        u=np.clip((x-center[:,None])/half[:,None],-1,1); r=half[:,None]/resolution
        yy=y/max(h-1,1); planar=(yy<.115)|(yy>.84)
        # Square plinth/cap faces meet at a ridge, shaft has cylindrical depth.
        section=np.where(planar,1-.70*np.abs(u+.10),np.sqrt(np.maximum(0,1-u*u)))
        front=r*section+.012+fine*.060;back=-r*section-.012
    else:
        front=.015+.009*np.sin(X*27)+fine*.025;back=front-.030
    # Smooth silhouette bevel without removing support pixels.
    center=(front+back)*.5; half=np.maximum((front-back)*.5,.012)*(.58+.42*np.minimum(d/.022,1))
    front=center+half;back=center-half
    step=1/resolution; z0=float(back[m].min()-3*step);z1=float(front[m].max()+3*step);zz=np.arange(z0,z1+step,step,dtype=np.float32)
    front=z0+np.round((front-z0)/step*16)*step/16;back=z0+np.round((back-z0)/step*16)*step/16
    signed=(distance_transform_edt(m)-distance_transform_edt(~m)).astype(np.float32)*step
    field=np.minimum(np.minimum(front[...,None]-zz,zz-back[...,None]),signed[...,None]);field=np.pad(field,1,constant_values=-step)
    v,f,_,_=marching_cubes(field,step*.037,allow_degenerate=False);v-=1
    vertices=np.stack([(v[:,1]-(w-1)/2)*step,((h-1)/2-v[:,0])*step,z0+v[:,2]*step],axis=1).astype(np.float32)
    # Color on the front is reference-conditioned; unseen back and side are explicit estimates.
    ix=np.clip(np.rint(v[:,1]).astype(int),0,w-1);iy=np.clip(np.rint(v[:,0]).astype(int),0,h-1);py,px=ij[:,iy,ix]
    c=rgb[py,px].astype(np.float32)/255; depth=front[py,px]-back[py,px]; ratio=np.clip((vertices[:,2]-back[py,px])/depth,0,1)
    base=np.median(rgb[m],axis=0)/255; c=c*ratio[:,None]+(base*.78)*(1-ratio[:,None]); c=np.clip(c,0,1).astype(np.float32)
    # Taubin smoothing reduces voxel stair steps without a large shrink.
    from scipy.sparse import coo_matrix
    e=np.concatenate([f[:,[0,1]],f[:,[1,2]],f[:,[2,0]]]);e=np.unique(np.sort(e,axis=1),axis=0);e=np.concatenate([e,e[:,::-1]])
    A=coo_matrix((np.ones(len(e),np.float32),(e[:,0],e[:,1])),shape=(len(vertices),len(vertices))).tocsr();degree=np.asarray(A.sum(1)).ravel()[:,None]
    for strength in (.45,-.47,.45,-.47):vertices+=strength*(A@vertices/np.maximum(degree,1)-vertices)
    q=vertices[f];vol=float(np.einsum('ij,ij->i',q[:,0],np.cross(q[:,1],q[:,2])).sum()/6)
    if vol<0:f=f[:,[0,2,1]];vol=-vol
    return vertices,f.astype(np.int32),c,{'volume_relative':vol,'depth_relative':float(np.ptp(vertices[:,2])),'vertices':len(vertices),'triangles':len(f),'scope':'closed volume prior; back unobserved; source-conditioned vertex color'}


def audit(v,f):
    e=np.sort(np.concatenate([f[:,[0,1]],f[:,[1,2]],f[:,[2,0]]]),axis=1);counts=np.unique(e,axis=0,return_counts=True)[1]
    q=v[f];return {'nonmanifold_edges':int(np.sum(counts!=2)),'degenerate_faces':int(np.sum(np.linalg.norm(np.cross(q[:,1]-q[:,0],q[:,2]-q[:,0]),axis=1)<1e-12))}


def emission(rgb, solid, roi):
    """Warm excess over local background; separate alpha and moving candidate sparks."""
    x=rgb.astype(np.float32)/255;m=np.asarray(solid,bool);r=np.asarray(roi,bool)
    if m.shape!=x.shape[:2] or r.shape!=m.shape:raise ValueError('invalid masks')
    bg=np.median(x[r&~m],axis=0) if (r&~m).any() else np.zeros(3)
    excess=np.maximum(x-bg,0); warm=np.maximum(0,np.minimum(x[...,0]-x[...,2],x[...,1]-x[...,2])); alpha=np.clip((warm-.055)*3.5,0,1)*np.clip(excess.max(2)*3,0,1)*r
    alpha=np.where(alpha>.025,alpha,0).astype(np.float32);n,lab,stats,cent=cv2.connectedComponentsWithStats((alpha>.12).astype(np.uint8),8)
    sparks=[(float(cx),float(cy),int(a)) for (cx,cy),a in zip(cent[1:],stats[1:,4]) if 1<=a<=18]
    return alpha,excess.astype(np.float32),sparks
