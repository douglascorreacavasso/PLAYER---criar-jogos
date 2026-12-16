"""Calibrated point-light candidate fitting and deterministic visual spark motion."""
import numpy as np


def fit_point(positions, normals, values, candidates):
    p,n,y,q=map(lambda a:np.asarray(a,dtype=float),(positions,normals,values,candidates))
    if p.ndim!=2 or p.shape[1]!=3 or n.shape!=p.shape or y.shape!=(len(p),) or q.ndim!=2 or q.shape[1]!=3 or not 64<=len(p)<=50000 or not 2<=len(q)<=4096 or not all(np.isfinite(a).all() for a in (p,n,y,q)) or np.any(y<0) or np.any(y>1) or np.max(abs(np.linalg.norm(n,axis=1)-1))>.02:
        raise ValueError('calibrated samples required')
    if np.linalg.matrix_rank(p-p.mean(0))<2:return None
    # Deterministic held-out split. Known normals and homogeneous diffuse reflectance required.
    train=np.arange(len(y))%5!=0;test=~train;results=[]
    for pos in q:
        d=pos-p;dist=np.linalg.norm(d,axis=1)
        if dist.min()<.05:continue
        feature=np.maximum(np.sum(n*d,axis=1),0)/dist**3
        A=np.column_stack((np.ones(len(y)),feature))
        if np.linalg.cond(A[train])>1e4:continue
        b=np.linalg.lstsq(A[train],y[train],rcond=None)[0]
        if min(b)<0 or b[1]<=1e-6:continue
        err=float(np.sqrt(np.mean((A[test]@b-y[test])**2)));results.append((err,pos,b))
    if len(results)<2:return None
    results.sort(key=lambda a:a[0]);err,pos,b=results[0];margin=results[1][0]-err
    if err>.035 or margin<.0001:return None
    return dict(position=pos.tolist(),ambient=float(b[0]),strength_relative=float(b[1]),heldout_rmse=err,margin=float(margin),scope='calibrated diffuse samples; candidate grid only')


def sparks_at(sparks, t, height):
    if not np.isfinite(t) or t<0 or not np.isfinite(height) or height<=0:raise ValueError('invalid time or height')
    out=[]
    for i,(x,y,area) in enumerate(sparks):
        life=1.4+.15*(i%5);age=(t+i*.23)%life
        out.append((x+np.sin(age*5+i)*height*.018, y-age*height*.13, max(0.,1-age/life),area))
    return out
