"""R5.1: localized repair of the mirrored longitude seam, not a new scan.
Retain all fields outside the seam band; unobserved sides remain estimates.
"""
import numpy as np
import cv2
from player_relief_r5 import uvgrid, sample

FIELDS=('color','height','roughness','metallic','ao')

def _smoothstep(x):
    t=np.clip(x,0,1);return t*t*(3-2*t)

def clean_lateral(m):
    if m.get('edge_cleanup')=='r5.1':return m
    n=m['height'].shape[0];lo,la=uvgrid(n);a=np.abs(lo)
    # The old mirror folded at 1.36 rad, reusing grazing-angle source pixels.
    # A Hermite continuation joins interior source angles without a sharp turn.
    left,right=1.04,1.78;length=right-left;t=np.clip((a-left)/length,0,1)
    src=(2*t**3-3*t**2+1)*left+(t**3-2*t**2+t)*length+(-2*t**3+3*t**2)*(2*1.36-right)-(t**3-t**2)*length
    src_lon=np.sign(lo)*src
    # Feather both edges of the repair; never disturb the central or polar regions.
    weight=_smoothstep((a-left)/.12)*_smoothstep((right-a)/.18)*(1-_smoothstep((np.abs(la)-1.0)/.28))
    keep=weight==0
    q=dict(m)
    for k in FIELDS:
        a=m[k];v=sample(a,src_lon,la);w=weight[...,None] if a.ndim==3 else weight
        q[k]=np.where(keep[...,None] if a.ndim==3 else keep,a,a*(1-w)+v*w).astype(np.float32)
    q['observed']=m['observed']&keep;q['edge_cleanup']='r5.1'
    return q

def render_clean(m,size=240,**kwargs):
    from player_relief_r5 import render
    if not 32<=size<=1024:raise ValueError('Render size out of range')
    factor=2 if size<=512 else 1
    a,_=render(m,size*factor,**kwargs)
    return cv2.resize(a,(size,size),interpolation=cv2.INTER_AREA) if factor>1 else a
