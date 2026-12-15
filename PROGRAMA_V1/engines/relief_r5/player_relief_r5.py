"""PLAYER R5: reference-conditioned spherical relief and relighting, not a measured scan.
Uses the Studio Games V7/V8 baseline plus independent geometric normals and shadow tests.
A single image cannot certify hidden surfaces or intrinsic PBR maps.
"""
import numpy as np
import cv2

KINDS=('wood','brick','concrete','metal','fabric','stone','ground','tiles')
DEPTH=dict(zip(KINDS,[.022,.042,.009,.022,.009,.04,.029,.022]))
ROUGH=dict(zip(KINDS,[.72,.82,.85,.33,.91,.86,.88,.36]))
LIGHT=np.array([-.23,.84,.49],np.float32)

def unit(a): return a/np.maximum(np.linalg.norm(a,axis=-1,keepdims=True),1e-8)
def lin(a): return np.where(a<=.04045,a/12.92,((a+.055)/1.055)**2.4)
def srgb(a): return np.where(a<=.0031308,a*12.92,1.055*np.maximum(a,0)**(1/2.4)-.055)
def uvgrid(n):
    u,v=np.meshgrid((np.arange(n*2)+.5)/(n*2),(np.arange(n)+.5)/n)
    return (u-.5)*2*np.pi,(.5-v)*np.pi

def coords(p,rotation=0):
    r=np.maximum(np.linalg.norm(p,axis=-1),1e-8)
    return np.arctan2(p[...,0],p[...,2])+rotation,np.arcsin(np.clip(p[...,1]/r,-1,1))

def sample(a,lon,lat):
    h,w=a.shape[:2]
    x=np.asarray(((lon/(2*np.pi)+.5)%1)*w-.5,np.float32)
    y=np.asarray(np.clip((.5-lat/np.pi)*h-.5,0,h-1),np.float32)
    return cv2.remap(a,x,y,cv2.INTER_LINEAR,borderMode=cv2.BORDER_WRAP)

def build(rgb,kind,n=256):
    if kind not in KINDS or rgb.dtype!=np.uint8 or rgb.ndim!=3 or rgb.shape[0]!=rgb.shape[1] or rgb.shape[2]!=3 or n not in (128,256,512):raise ValueError('Invalid sphere crop or map size')
    lon,lat=uvgrid(n); rad=rgb.shape[0]*.475; c=(rgb.shape[0]-1)/2
    # Mirror extension outside the observed hemisphere; only the front is evidence.
    fold=lambda a,b: b-np.abs((a+b)%(4*b)-2*b)
    lo=fold(lon,1.36);la=fold(lat,1.36)
    px=(c+rad*np.sin(lo)*np.cos(la)).astype(np.float32);py=(c-rad*np.sin(la)).astype(np.float32)
    observed=cv2.remap(rgb,px,py,cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE).astype(np.float32)/255
    normal=np.stack([np.sin(lo)*np.cos(la),np.sin(la),np.cos(lo)*np.cos(la)],-1)
    diffuse=np.maximum(normal@unit(LIGHT),0)
    # Source-calibrated apparent color: division is an estimate, not intrinsic albedo.
    shade=.24+.76*diffuse
    color=np.clip(lin(observed)/shade[...,None],0,1).astype(np.float32)
    gray=color@np.array([.2126,.7152,.0722],np.float32)
    mid=cv2.GaussianBlur(gray,(0,0),3);low=cv2.GaussianBlur(gray,(0,0),13)
    residual=mid-low; fine=gray-mid
    def scaled(x):return np.tanh(x/max(float(np.percentile(np.abs(x),90)),.008))
    # Local dark joint evidence makes each visible edge different; no repeated identical bevel.
    height=.53+.29*scaled(residual)+.12*scaled(fine)
    if kind in ('brick','stone','tiles'):
        local=cv2.dilate(mid,np.ones((7,7),np.uint8))-mid
        grooves=np.clip(local/max(float(np.percentile(local,93)),.015),0,1)
        height-=.27*grooves
    else:grooves=np.maximum(0,-scaled(residual))*.4
    height=cv2.GaussianBlur(np.clip(height,.03,.97).astype(np.float32),(0,0),.65)
    # Prevent longitude-dependent pole vertices from making a pinched open mesh.
    taper=np.clip(np.cos(lat)/.16,0,1);height=(.5+(height-.5)*taper).astype(np.float32)
    rough=np.clip(ROUGH[kind]+.14*scaled(fine)+.09*grooves,.08,.98).astype(np.float32)
    return {'color':color,'height':height,'roughness':rough,'metallic':np.full_like(height,.82 if kind=='metal' else 0.),'ao':np.clip(1-.38*grooves,.45,1).astype(np.float32),'kind':kind,'depth':DEPTH[kind],'observed':(np.abs(lon)<=1.36)&(np.abs(lat)<=1.36)}

def radius(m,lon,lat):return 1+m['depth']*(2*sample(m['height'],lon,lat)-1)

def render(m,size=240,rotation=0.,light=LIGHT,shadow=True,ground=False,displacement=True):
    if not 32<=size<=1024:raise ValueError('Render size out of range')
    light=unit(np.asarray(light,np.float32)); d=m['depth'] if displacement else 0.
    yy,xx=np.indices((size,size),dtype=np.float32); scale=size*(.37 if ground else .475)
    x=(xx+.5-size/2)/scale; y=(size/2-yy-.5)/scale + (-.24 if ground else 0)
    r2=x*x+y*y; outer=np.sqrt(np.maximum((1+d)**2-r2,0));inner=np.sqrt(np.maximum((1-d)**2-r2,0))
    hit=np.zeros(x.shape,bool);z=outer.copy();prev=outer
    for t in np.linspace(0,1,36):
        cur=outer*(1-t)+inner*t;p=np.stack([x,y,cur],-1);lo,la=coords(p,rotation)
        rr=1+d*(2*sample(m['height'],lo,la)-1)
        ok=(r2+cur*cur<=rr*rr)&(r2<=(1+d)**2);first=ok&~hit;z[first]=(cur[first]+prev[first])*.5;hit|=ok;prev=cur
    if not displacement: hit=r2<=1;z=np.sqrt(np.maximum(1-r2,0))
    p=np.stack([x,y,z],-1);N=unit(p);lo,la=coords(p,rotation);eps=2*np.pi/m['height'].shape[1]
    # Derivative of the actual radial field in radians, rather than a scaled normal-map guess.
    du=d*(sample(m['height'],lo+eps,la)-sample(m['height'],lo-eps,la))/eps
    dv=d*(sample(m['height'],lo,la+eps)-sample(m['height'],lo,la-eps))/eps
    phi=lo-rotation;T=np.stack([np.cos(phi),np.zeros_like(phi),-np.sin(phi)],-1);B=np.stack([-np.sin(phi)*np.sin(la),np.cos(la),-np.cos(phi)*np.sin(la)],-1)
    r=np.maximum(np.linalg.norm(p,axis=-1),.8);n=unit(N-T*(du/(r*np.maximum(np.cos(la),.1)))[...,None]-B*(dv/r)[...,None]);nl=np.maximum(n@light,0)
    visibility=np.ones_like(nl)
    if shadow and displacement:
        # Rays toward the key light intersect the displaced radial field (self-shadow).
        start=p+N*.002
        for t in np.geomspace(.005,.25,13):
            q=start+t*light;ql,qa=coords(q,rotation)
            blocked=(np.linalg.norm(q,axis=-1)<radius(m,ql,qa)-.001)&hit
            visibility[blocked]=0
        visibility=cv2.GaussianBlur(visibility,(3,3),.5)
    color=sample(m['color'],lo,la);rough=sample(m['roughness'],lo,la);metal=sample(m['metallic'],lo,la);ao=sample(m['ao'],lo,la)
    # Linear-light diffuse + restrained roughness-dependent specular + sky/ground ambient.
    H=unit(light+np.array([0,0,1],np.float32));nh=np.maximum(n@H,0)
    spec=nh**(8+100*(1-rough)**2)*(.025+.28*metal)*visibility*nl
    ambient=(.15+.09*np.clip(n[...,1]*.5+.5,0,1))*ao
    lighting=ambient+.76*nl*visibility
    rgb=color*lighting[...,None]+spec[...,None]*(.6+.4*color)
    bg=np.broadcast_to(np.array([.012,.018,.022],np.float32),rgb.shape).copy()
    if ground:
        # Orthographic presentation floor: tilted plane y+0.46*z=-1.12.
        # Analytical occlusion by the bounding sphere with 9 angular light samples.
        floor_z=(-1.12-y)/.46;floor=(y<-.43)&(floor_z<3)&(floor_z>-4)
        gp=np.stack([x,y,floor_z],-1);vis=np.zeros_like(y)
        for dx in (-.13,0,.13):
            for dz in (-.13,0,.13):
                l=unit(light+np.array([dx,0,dz]));t=-(gp@l);dist=np.linalg.norm(gp+np.maximum(t,0)[...,None]*l,axis=-1)
                vis+=((t<=0)|(dist>=1+d))/9
        base=(.055+.045*vis)[...,None]*np.array([.85,.93,1.]);bg=np.where(floor[...,None],base,bg)
    result=np.where(hit[...,None],rgb,bg)
    return np.uint8(np.clip(srgb(np.clip(result,0,1))*255+.5,0,255)),{'depth':np.where(hit,z,np.nan),'normal':n,'mask':hit,'visibility':visibility,'lighting':lighting}

def refine(rgb,m,passes=2):
    size=rgb.shape[0];yy,xx=np.indices((size,size));mask=(xx-size/2+.5)**2+(yy-size/2+.5)**2<(size*.38)**2
    lo,la=uvgrid(m['height'].shape[0]);c=(size-1)/2;rad=size*.475
    px=(c+rad*np.sin(lo)*np.cos(la)).astype(np.float32);py=(c-rad*np.sin(la)).astype(np.float32)
    valid=np.clip((1.34-np.abs(lo))/.12,0,1)*np.clip((1.34-np.abs(la))/.12,0,1)
    def score(img):return float(np.abs(img.astype(float)-rgb)[mask].mean())
    images=[];errors=[];prev,info=render(m,size);images.append(prev);errors.append(score(prev));decisions=[]
    for k in range(passes):
        residual=lin(rgb.astype(np.float32)/255)-lin(prev.astype(np.float32)/255)
        delta=cv2.remap(residual,px,py,cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)
        lightmap=cv2.remap(info['lighting'].astype(np.float32),px,py,cv2.INTER_LINEAR,borderMode=cv2.BORDER_REPLICATE)
        delta=cv2.GaussianBlur(delta,(0,0),[1.6,.55][min(k,1)])/np.maximum(lightmap[...,None],.18)
        cand={**m,'color':np.clip(m['color']+delta*valid[...,None]*.78,0,1).astype(np.float32)}
        # Geometry change is optional: select only if the same-view error does not worsen.
        g=delta.mean(2);g-=cv2.GaussianBlur(g,(0,0),4)
        geom={**cand,'height':np.clip(m['height']+g*valid*.11,0,1).astype(np.float32)}
        options=[]
        for label,v in [('color',cand),('color+relief',geom)]:
            a,b=render(v,size);options.append((score(a),label,v,a,b))
        val,label,v,a,b=min(options,key=lambda q:q[0]);accepted=val<errors[-1]
        if accepted:m,prev,info=v,a,b
        images.append(prev);errors.append(score(prev));decisions.append(label if accepted else 'keep previous')
    return m,images,errors,decisions

def mesh(m,nu=384,nv=192):
    if not 16<=nu<=1024 or not 8<=nv<=512:raise ValueError('Mesh budget')
    lon,lat=np.meshgrid(np.linspace(-np.pi,np.pi,nu,endpoint=False),np.linspace(np.pi/2,-np.pi/2,nv+1)[1:-1])
    r=radius(m,lon,lat);v=np.stack([r*np.sin(lon)*np.cos(lat),r*np.sin(lat),r*np.cos(lon)*np.cos(lat)],-1).reshape(-1,3)
    v=np.vstack([[0,1,0],v,[0,-1,0]])
    f=[];uv=[]
    for j in range(nv):
        for i in range(nu):
            k=(i+1)%nu;u0=i/nu;u1=(i+1)/nu;t0=1-j/nv;t1=1-(j+1)/nv
            a=0 if j==0 else 1+(j-1)*nu+i;b=0 if j==0 else 1+(j-1)*nu+k
            c=len(v)-1 if j==nv-1 else 1+j*nu+i;d=len(v)-1 if j==nv-1 else 1+j*nu+k
            if j!=0:f.append((a,c,b));uv.append(((u0,t0),(u0,t1),(u1,t0)))
            if j!=nv-1:f.append((b,c,d));uv.append(((u1,t0),(u0,t1),(u1,t1)))
    f=np.array(f,np.int32);uv=np.array(uv,np.float32)
    # Explicit outward winding check.
    q=v[f];out=np.einsum('ij,ij->i',np.cross(q[:,1]-q[:,0],q[:,2]-q[:,0]),q.mean(1))
    if np.median(out)<0:f=f[:,[0,2,1]];uv=uv[:,[0,2,1]]
    return v,f,uv
