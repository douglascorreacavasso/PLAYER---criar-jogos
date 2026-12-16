"""R12: separate geometry support, appearance cues, and emissive FX.
Reviewed contours are not automatic segmentation; one image is not a calibrated scan.
"""
import cv2
import numpy as np


def _rgb(rgb):
    if rgb.dtype != np.uint8 or rgb.ndim != 3 or rgb.shape[2] != 3 or min(rgb.shape[:2]) < 16 or rgb.shape[0]*rgb.shape[1] > 4194304:
        raise ValueError('Expected bounded RGB uint8 image')
    return rgb.astype(np.float32)/255


def reviewed_support(shape, polygons):
    """First polygon is outer contour; remaining polygons are explicit holes."""
    h,w=shape
    if not polygons: raise ValueError('Reviewed contour required')
    m=np.zeros((h,w),np.uint8)
    for i,p in enumerate(polygons):
        p=np.asarray(p,float)
        if p.ndim!=2 or p.shape[1]!=2 or len(p)<3 or not np.isfinite(p).all() or np.any(p<0) or np.any(p>1):
            raise ValueError('Invalid normalized polygon')
        cv2.fillPoly(m,[np.rint(p*[w-1,h-1]).astype(np.int32)],1 if i==0 else 0)
    if not m.any(): raise ValueError('Empty support')
    return m.astype(bool)


def observe(rgb, solid, fx_roi=None):
    """Solid support is supplied by reviewed geometry, never gated by luminance.
    Warm luminous pixels are candidates, not proof of flame or emitted power.
    FX ROI should exclude unrelated objects; small disconnected particles retained.
    """
    x=_rgb(rgb); m=np.asarray(solid,bool)
    if m.shape!=x.shape[:2] or not m.any(): raise ValueError('Invalid solid support')
    roi=np.zeros_like(m) if fx_roi is None else np.asarray(fx_roi,bool)
    if roi.shape!=m.shape: raise ValueError('Invalid FX ROI')
    lum=x@np.array([.2126,.7152,.0722],np.float32)
    r,g,b=x.transpose(2,0,1)
    warm=np.maximum(0,np.minimum(r-b,g-b))
    bg=roi&~m
    base=float(np.median(lum[bg])) if bg.any() else 0.
    fx=roi&(warm>.065)&(lum>base+.045)&(r>g*.85)&(r>b+.10)
    # Do not turn the luminous halo or particles into an opaque geometric surface.
    fx_alpha=np.where(fx,np.clip((lum-base)/max(.12,1-base),0,1),0).astype(np.float32)
    # Separate cue maps: normalized masked blur prevents contamination by the background.
    def blur(a,s):
        den=cv2.GaussianBlur(m.astype(np.float32),(0,0),s)
        return cv2.GaussianBlur(a*m,(0,0),s)/np.maximum(den,1e-6)
    log=np.log(np.maximum(lum,.025)); low=blur(log,max(2,min(m.shape)/18))
    mid=blur(log,1.0); chrom=np.log(np.maximum(x,.025))-log[...,None]
    ce=np.sqrt(sum(sum(d*d for d in np.gradient(chrom[...,k])) for k in range(3)))
    le=np.hypot(*np.gradient(log)); neutral=np.clip(1-ce/(le+.04),0,1)
    shadow=np.maximum(low-mid,0)*neutral*m*~fx
    highlight=np.maximum(mid-low,0)*neutral*m*~fx
    # Thin features must be preserved at native resolution; no morphological thickening.
    fine=(log-mid)*m*~fx
    return dict(solid=m,fx=fx,fx_alpha=fx_alpha,shadow_cue=shadow,highlight_cue=highlight,fine=fine,
                light_direction=None,scope='reviewed support; appearance hypotheses, not measured lighting')


def fit_direction(normals, linear_luminance, eligible):
    """Fit directional light only on supplied reliable normals and uniform reflectance.
    Reject underdetermined data; returns direction in the normal coordinate system.
    """
    n=np.asarray(normals,float); y=np.asarray(linear_luminance,float); m=np.asarray(eligible,bool)
    if n.shape!=y.shape+(3,) or m.shape!=y.shape: raise ValueError('Invalid light-fit shapes')
    n=n[m]; y=y[m]
    if len(y)<32 or not np.isfinite(n).all() or not np.isfinite(y).all() or np.any(y<0) or np.any(y>1) or np.max(abs(np.linalg.norm(n,axis=1)-1))>.02: return None
    A=np.column_stack((np.ones(len(y)),n))
    if np.linalg.matrix_rank(A)<4 or np.linalg.cond(A)>100: return None
    w=np.ones(len(y))
    for _ in range(5):
        p=np.linalg.lstsq(A*w[:,None],y*w,rcond=None)[0]
        err=y-A@p; s=max(float(np.median(abs(err)))*1.4826,.005); w=np.sqrt(np.minimum(1,2*s/np.maximum(abs(err),1e-8)))
    energy=float(np.linalg.norm(p[1:]))
    if p[0]<0 or energy<.02 or np.sqrt(np.mean(err**2))>.08: return None
    return dict(direction=(p[1:]/energy).tolist(),ambient=float(p[0]),strength=energy,rmse=float(np.sqrt(np.mean(err**2))))


def composite(rgb, obs, background=(70,76,87), shade=None):
    """Diagnostic source-pixel composite, not independent texture generation.
    Solid can receive shading; FX uses additive blending and does not cast geometry shadows.
    """
    x=_rgb(rgb); m=obs['solid']; alpha=obs['fx_alpha']; bg=np.asarray(background,np.float32)/255
    if bg.shape!=(3,) or not np.isfinite(bg).all() or np.any(bg<0) or np.any(bg>1): raise ValueError('Background')
    s=np.ones(m.shape,np.float32) if shade is None else np.asarray(shade,np.float32)
    if s.shape!=m.shape or not np.isfinite(s).all() or np.any(s<0) or np.any(s>1): raise ValueError('Shade')
    # For the solid's luminous candidate pixels, don't attenuate emission with the shadow field.
    opaque=np.where(obs['fx'][...,None],x,x*s[...,None])
    out=np.where(m[...,None],opaque,bg)
    out=np.where((~m)[...,None],np.clip(out+x*alpha[...,None],0,1),out)
    return np.uint8(np.clip(out*255+.5,0,255))


def silhouette_audit(candidate, reviewed):
    a=np.asarray(candidate,bool); b=np.asarray(reviewed,bool)
    if a.shape!=b.shape or not b.any(): raise ValueError('Invalid masks')
    return dict(missing=int((b&~a).sum()),extra=int((a&~b).sum()),reference_pixels=int(b.sum()),iou=float((a&b).sum()/(a|b).sum()))
