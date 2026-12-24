"""R2 original local/global length regularizer for planar twist; experimental."""
import numpy as np
from scipy.sparse import coo_matrix, eye
from scipy.sparse.linalg import factorized
from textile_model import shirt_grid, deform, metrics

def unique_edges(tri):
    return np.unique(np.sort(np.concatenate((tri[:,[0,1]],tri[:,[1,2]],tri[:,[2,0]])),axis=1),axis=0)

def relax(rest,tri,target,weight=.003,iterations=48,trajectory=None):
    rest=np.asarray(rest,float); target=np.asarray(target,float)
    tri=np.asarray(tri)
    if rest.shape!=target.shape or rest.ndim!=2 or rest.shape[1]!=3 or len(rest)<3 or not np.isfinite(rest).all() or not np.isfinite(target).all():
        raise ValueError("invalid mesh coordinates")
    if tri.ndim!=2 or tri.shape[1]!=3 or not np.issubdtype(tri.dtype,np.integer) or len(tri)==0 or tri.min()<0 or tri.max()>=len(rest):
        raise ValueError("invalid triangles")
    if not 0<weight<=1 or not isinstance(iterations,int) or not 1<=iterations<=200:raise ValueError("invalid solver controls")
    ed=unique_edges(tri); m=len(ed); n=len(rest)
    rl=np.linalg.norm(rest[ed[:,0]]-rest[ed[:,1]],axis=1)
    if np.any(rl<=1e-12):raise ValueError("zero rest edge")
    B=coo_matrix((np.tile([1.,-1.],m),(np.repeat(np.arange(m),2),ed.ravel())),shape=(m,n)).tocsc()
    solve=factorized((B.T@B+weight*eye(n,format='csc')).tocsc())
    q=rest.copy()
    A0=signed_xy(rest,tri)
    if np.any(A0<=1e-12): raise ValueError('orientation')
    for stage in range(1,9):
     moving=rest+(target-rest)*stage/8 if trajectory is None else trajectory(stage/8)
     for _ in range(iterations):
        edge=B@q; el=np.linalg.norm(edge,axis=1)
        unit=np.divide(edge,el[:,None],out=(B@rest)/rl[:,None],where=el[:,None]>1e-12)
        projected=unit*rl[:,None]
        rhs=B.T@projected+weight*moving
        proposal=np.column_stack([solve(rhs[:,i]) for i in range(3)])
        for k in range(16):
            trial=q+(proposal-q)*2.**(-k)
            if np.all(signed_xy(trial,tri)>=.08*A0):
                q=trial; break
    return q

def signed_xy(v,t):
    a=v[t[:,1],:2]-v[t[:,0],:2];b=v[t[:,2],:2]-v[t[:,0],:2]
    return a[:,0]*b[:,1]-a[:,1]*b[:,0]

def report(v,q,t,goal):
    e=unique_edges(t);rl=np.linalg.norm(v[e[:,0]]-v[e[:,1]],axis=1); strain=np.abs(np.linalg.norm(q[e[:,0]]-q[e[:,1]],axis=1)/rl-1)
    d=goal-v; norm=np.linalg.norm(d)
    return dict(median=float(np.median(strain)),p95=float(np.quantile(strain,.95)),max=float(np.max(strain)),inverted=int(np.count_nonzero(signed_xy(v,t)*signed_xy(q,t)<=0)),target_retention=float(np.vdot(q-v,d)/(norm*norm)) if norm>1e-12 else 1.,target_rmse=float(np.sqrt(np.mean(np.sum((q-goal)**2,axis=1)))))

def regularized_twist(rest,tri,amount,pivot=(0.,0.)):
    goal=deform(rest,'planar_twist',amount,pivot)
    if amount==0:return goal
    return relax(rest,tri,goal,weight=.001,trajectory=lambda s:deform(rest,'planar_twist',amount*s,pivot))

def boundary_crossings(q,t):
    raw=np.sort(np.concatenate((t[:,[0,1]],t[:,[1,2]],t[:,[2,0]])),axis=1)
    edges,counts=np.unique(raw,axis=0,return_counts=True)
    if np.any(counts>2): raise ValueError("nonmanifold edge")
    b=edges[counts==1]; i,j=np.triu_indices(len(b),1)
    keep=np.all(b[i,:,None]!=b[j,None,:],axis=(1,2)); i,j=i[keep],j[keep]
    a,c=q[b[i,0],:2],q[b[j,0],:2]; ab=q[b[i,1],:2]-a; cd=q[b[j,1],:2]-c
    det=lambda u,v:u[:,0]*v[:,1]-u[:,1]*v[:,0]
    tol=1e-10; d1=det(ab,c-a);d2=det(ab,c+cd-a);d3=det(cd,a-c);d4=det(cd,a+ab-c)
    overlap=np.all(np.maximum(np.minimum(a,a+ab),np.minimum(c,c+cd))<=np.minimum(np.maximum(a,a+ab),np.maximum(c,c+cd))+tol,axis=1)
    return int(np.count_nonzero(overlap & (d1*d2<=tol*tol) & (d3*d4<=tol*tol)))

def twist_differential(v,q,pivot):
    p=np.asarray(pivot,float); x=v[:,:2]-p; y=q[:,:2]-p
    r=np.linalg.norm(x,axis=1); theta=np.angle((y[:,0]+1j*y[:,1])/(x[:,0]+1j*x[:,1]+1e-20))
    inner=(r>.10)&(r<.32); outer=(r>.65)&(r<.95)
    average=lambda m:np.angle(np.mean(np.exp(1j*theta[m])))
    if not inner.any() or not outer.any():return 0.
    return float(np.angle(np.exp(1j*(average(inner)-average(outer)))))

def bounded_winding(v,amount,pivot=(0.,0.),gain=1.15,eps=.04):
    # Original angle field whose dimensionless local shear |r*dtheta/dr| <= gain*abs(amount).
    validated=deform(v,'planar_twist',amount,pivot)  # R1 validation
    if amount==0:return validated
    if not np.isfinite(gain) or not 0<gain<=2 or not np.isfinite(eps) or eps<=0:raise ValueError('invalid profile')
    p=np.asarray(pivot,float);xy=np.asarray(v,float)[:,:2]-p;r=np.linalg.norm(xy,axis=1)
    anchor=.5
    a=amount*(2*np.pi*(1-anchor/1.6)-gain*np.log((r+eps)/(anchor+eps)))
    q=np.column_stack((xy[:,0]*np.cos(a)-xy[:,1]*np.sin(a)+p[0],xy[:,0]*np.sin(a)+xy[:,1]*np.cos(a)+p[1],np.asarray(v)[:,2]))
    return q
