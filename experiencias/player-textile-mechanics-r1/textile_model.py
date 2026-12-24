"""Original textile deformation experiment. Geometry only, no game assets or claimed APK reconstruction."""
import math
import numpy as np

def shirt_grid(n=41):
    if not isinstance(n,int) or n<15 or n>121:raise ValueError('grid range')
    axis=np.linspace(-1,1,n); x,y=np.meshgrid(axis,axis)
    # Original generic T-shirt plan, not traced from a reference.
    torso=(abs(x)<=.49)&(y>=-.79)&(y<=.58)
    sleeves=(abs(x)<=.91)&(y>=.26)&(y<=.58)&(abs(x)+.70*y<=1.29)
    neck=(x*x+(y-.65)**2)<.155**2
    m=(torso|sleeves)&~neck
    uv=np.column_stack((x[m],y[m]));verts=np.column_stack((uv,np.zeros(len(uv))))
    ids=np.full(m.shape,-1,int);ids[m]=np.arange(len(uv));tri=[]
    for j in range(n-1):
        for i in range(n-1):
            a,b,c,d=ids[j,i],ids[j,i+1],ids[j+1,i],ids[j+1,i+1]
            if min(a,b,c)>=0:tri.append((a,b,c))
            if min(b,c,d)>=0:tri.append((b,d,c))
    return uv,verts,np.array(tri,dtype=np.int64)

def deform(verts,mode,amount,pivot=(0.,0.)):
    v=np.asarray(verts,float)
    if v.ndim!=2 or v.shape[1]!=3 or not np.isfinite(v).all() or not isinstance(amount,(int,float)) or not math.isfinite(amount) or abs(amount)>1:raise ValueError('bounded finite deformation')
    p=np.asarray(pivot,float)
    if p.shape!=(2,) or not np.isfinite(p).all() or np.max(np.abs(p))>1:raise ValueError('bounded pivot')
    x,y=v[:,0]-p[0],v[:,1]-p[1];z=v[:,2];r=np.hypot(x,y)
    if mode=='flat' or amount==0:return v.copy()
    if mode=='rigid_yaw':
        a=amount*math.pi/2;return np.column_stack((x*math.cos(a)+z*math.sin(a)+p[0],y+p[1],-x*math.sin(a)+z*math.cos(a)))
    if mode=='planar_twist':
        # Differential winding increases toward pivot, no vertical compression.
        a=amount*math.pi*2*np.clip(1-r/1.6,0,1)
        return np.column_stack((x*np.cos(a)-y*np.sin(a)+p[0],x*np.sin(a)+y*np.cos(a)+p[1],z))
    if mode=='accordion':
        # Fold across X; continuous piecewise path with alternating depth.
        k=abs(amount);width=.34;u=x/width;fold=np.floor(u);f=u-fold
        zig=np.where(fold.astype(int)%2==0,f,1-f)-.5
        xx=(1-k)*x+k*zig*width
        zz=z+np.sign(amount)*k*(x*.18+(1-abs(2*f-1))*.075)
        return np.column_stack((xx+p[0],y+p[1],zz))
    if mode=='roll':
        # Bend around Y axis, signed direction; preserves local curve arc length analytically.
        k=abs(amount)*6.;a=x*k
        return np.column_stack((np.sin(a)/k+p[0],y+p[1],z+np.sign(amount)*(1-np.cos(a))/k))
    raise ValueError('unknown mode')

def dye(uv,world,pigment,center,radius,color):
    uv=np.asarray(uv,float);world=np.asarray(world,float);pigment=np.asarray(pigment,float)
    center=np.asarray(center,float);color=np.asarray(color,float)
    if world.shape!=(len(uv),3) or pigment.shape!=(len(uv),3) or center.shape!=(2,) or color.shape!=(3,) or not np.isfinite(world).all() or not np.isfinite(pigment).all() or not np.isfinite(center).all() or not np.isfinite(color).all() or not (0<radius<=1.) or np.any(color<0) or np.any(color>1):raise ValueError('invalid brush')
    # Coarse z visibility sample per grid cell; never paint all overlapping layers.
    d=np.linalg.norm(world[:,:2]-center,axis=1);active=np.where(d<=radius)[0]
    cells=np.floor(world[:,:2]/.035).astype(np.int64);front={}
    for i,(a,b) in enumerate(cells):
        key=int(a),int(b)
        if key not in front or world[i,2]>world[front[key],2]:front[key]=i
    keep=np.array([i for i in active if front[tuple(cells[i])]==i],dtype=int)
    out=pigment.copy()
    if len(keep):
        alpha=np.maximum(0,1-d[keep]/radius)[:,None]
        out[keep]=out[keep]*(1-alpha)+color*alpha
    return out,keep

def metrics(rest,deformed,tri):
    # Relative edge change distinguishes rigid 3D projection from intrinsic strain.
    edge=np.concatenate((tri[:,[0,1]],tri[:,[1,2]],tri[:,[2,0]]))
    lengths=lambda a:np.linalg.norm(a[edge[:,0]]-a[edge[:,1]],axis=1)
    restl=lengths(rest);strain=np.abs(lengths(deformed)/restl-1)
    # Projected span is not calibrated physical area. Projected triangle sum counts overlaps.
    t=deformed[tri]
    a=t[:,1,:2]-t[:,0,:2];b=t[:,2,:2]-t[:,0,:2]
    area=np.abs(a[:,0]*b[:,1]-a[:,1]*b[:,0]).sum()/2
    return {'projected_tri_area_sum':float(area),'depth_span':float(np.ptp(deformed[:,2])),'median_edge_strain':float(np.median(strain)),'max_edge_strain':float(np.max(strain))}
