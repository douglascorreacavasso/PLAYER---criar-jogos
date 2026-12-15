"""PLAYER: OTA-assisted material observation and stochastic texture synthesis.
Requires a local OTA checkout on PYTHONPATH, NumPy and OpenCV. No camera/models.
Output is observed appearance, not measured albedo or certified PBR.
"""
import cv2
import numpy as np
from ota.visao3d import subject_mask, rgb_check
from ota.surface_observation import inspect_surface


def observe(rgb, roi):
    rgb_check(rgb)
    cv2.setRNGSeed(42)
    mask = subject_mask(rgb, roi)
    x, y, w, h = map(int, roi)
    pixels = rgb[mask]
    return mask, {'foreground_fraction': float(mask[y:y+h,x:x+w].mean()),
                  'palette_median': np.median(pixels,axis=0).tolist() if len(pixels) else None,
                  'depth': None, 'semantic_class': None,
                  'mode': 'OTA GrabCut ROI candidate; review required'}


def _rank_match(values, target):
    order = np.argsort(values.ravel(), kind='stable')
    out = np.empty(values.size, dtype=float)
    out[order] = np.sort(target.ravel())
    return out.reshape(values.shape)


def synthesize(patch, seed=42, iterations=12):
    """Stationary appearance only: random phase + iterative spectral/histogram projections.
    A manually reviewed material patch is mandatory; never apply to whole objects/UI.
    Native resolution, no reference raster pasted into output.
    """
    rgb_check(patch)
    if patch.shape[0]*patch.shape[1] > 262144 or not 1 <= iterations <= 30:
        raise ValueError('Patch or iteration budget exceeded')
    a = patch.astype(float)
    mean = a.mean(axis=(0,1),keepdims=True)
    amp = np.abs(np.fft.fft2(a-mean,axes=(0,1)))
    rng = np.random.default_rng(seed)
    phase = np.angle(np.fft.fft2(rng.normal(size=a.shape[:2])))[:,:,None]
    b = np.fft.ifft2(amp*np.exp(1j*phase),axes=(0,1)).real + mean
    for _ in range(iterations):
        b = np.stack([_rank_match(b[:,:,i],a[:,:,i]) for i in range(3)],axis=2)
        spec = np.fft.fft2(b-mean,axes=(0,1))
        b = np.fft.ifft2(amp*np.exp(1j*np.angle(spec)),axes=(0,1)).real + mean
    b = np.stack([_rank_match(b[:,:,i],a[:,:,i]) for i in range(3)],axis=2)
    return np.rint(np.clip(b,0,255)).astype(np.uint8)


def metrics(a,b):
    """Appearance descriptors only, not geometric or pixel-fidelity scores."""
    rgb_check(a); rgb_check(b)
    if a.shape != b.shape: raise ValueError('Shape mismatch')
    a,b=a.astype(float),b.astype(float)
    quant=lambda x: np.percentile(x,[5,25,50,75,95],axis=(0,1))
    gray=lambda x: x@np.array([.2126,.7152,.0722])
    def gradients(x):
        g=gray(x);return np.array([np.abs(np.diff(g,axis=i)).mean() for i in (0,1)])
    def power(x):
        g=gray(x); p=np.abs(np.fft.fft2(g-g.mean()))**2;return p/max(p.sum(),1e-12)
    return {'quantile_mae':float(np.abs(quant(a)-quant(b)).mean()),
            'gradient_mae':float(np.abs(gradients(a)-gradients(b)).mean()),
            'spectral_l1':float(np.abs(power(a)-power(b)).sum()),
            'pixel_mae':float(np.abs(a-b).mean())}


def structured(patch, kind, seed=42, rows=4, cols=3, angle=0.0):
    """Editable structural primitives + generated fine residual. Parameters are authored,
    not inferred physical geometry. Supports mortar, boards and crossed leather straps.
    """
    rgb_check(patch)
    if kind not in ('brick','stone','boards','leather') or not (1 <= rows <= 30 and 1 <= cols <= 30) or not np.isfinite(angle):
        raise ValueError('Invalid structural recipe')
    h,w=patch.shape[:2]; rng=np.random.default_rng(seed)
    y,x=np.indices((h,w),dtype=float); u=x/w; v=y/h
    # Rotation is in normalized UV, not physical surface coordinates.
    theta=np.deg2rad(angle); u,v=u*np.cos(theta)-v*np.sin(theta),u*np.sin(theta)+v*np.cos(theta)
    yy=v*rows; row=np.floor(yy); fy=yy-row
    xx=u*cols+0.5*(row%2); fx=xx-np.floor(xx)
    if kind in ('brick','stone'):
        dx=np.minimum(fx,1-fx); dy=np.minimum(fy,1-fy)
        if kind=='stone':
            dx+=.035*np.sin(yy*10+row);dy+=.025*np.sin(xx*8)
        edge=np.minimum(dx,dy); face=np.clip((edge-.045)/.09,0,1)
    elif kind=='boards':
        edge=np.minimum(fy,1-fy);face=np.clip((edge-.016)/.045,0,1)
    else:
        a=(v*rows+u*cols)%1; b=(v*rows-u*cols)%1
        edge=np.minimum(np.minimum(a,1-a),np.minimum(b,1-b));face=1-np.exp(-(edge/.05)**2)
    base=patch.astype(float); lum=base@np.array([.2126,.7152,.0722]); lo=np.percentile(lum,15); hi=np.percentile(lum,75)
    dark=np.median(base[lum<=lo],axis=0); light=np.median(base[lum>=hi],axis=0)
    middle=np.median(base,axis=(0,1))
    blur=cv2.GaussianBlur(base,(0,0),1.2); residual=base-blur
    # New random field with the measured high-frequency amplitude; no phase reused.
    amp=np.abs(np.fft.fft2(residual,axes=(0,1))); phase=np.angle(np.fft.fft2(rng.normal(size=(h,w))))[:,:,None]
    detail=np.fft.ifft2(amp*np.exp(1j*phase),axes=(0,1)).real
    if kind=='leather':
        color=middle[None,None,:]*face[:,:,None]+light[None,None,:]*(1-face[:,:,None]);color+=detail*.65
    else:
        color=dark[None,None,:]*(1-face[:,:,None])+middle[None,None,:]*face[:,:,None];color+=detail*.8
        color+=((face>0.9)*np.sin(xx*2.1+row*3.5))[:,:,None]*(light-middle)[None,None,:]*.45
    return np.rint(np.clip(color,0,255)).astype(np.uint8)


def generate_from_roi(rgb, roi, *, confirmed=False, kind='spectral', seed=42, rows=4, cols=3, angle=0.):
    patch, observation=inspect_surface(rgb,roi,confirmed=confirmed)
    output=synthesize(patch,seed) if kind=='spectral' else structured(patch,kind,seed,rows,cols,angle)
    return output, {'observation':observation,'recipe':{'kind':kind,'seed':seed,'rows':rows,'cols':cols,'angle':angle},
                    'metrics':metrics(patch,output),'certified':False,'map_type':'observed_appearance_not_albedo'}


def main():
    import argparse, json
    from pathlib import Path
    from PIL import Image
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('image');p.add_argument('--roi',nargs=4,type=int,required=True);p.add_argument('--out',required=True)
    p.add_argument('--confirmed',action='store_true');p.add_argument('--kind',choices=['spectral','brick','stone','boards','leather'],default='spectral')
    p.add_argument('--seed',type=int,default=42);p.add_argument('--rows',type=int,default=4);p.add_argument('--cols',type=int,default=3);p.add_argument('--angle',type=float,default=0)
    a=p.parse_args()
    with Image.open(a.image) as im: rgb=np.array(im.convert('RGB'))
    b,report=generate_from_roi(rgb,tuple(a.roi),confirmed=a.confirmed,kind=a.kind,seed=a.seed,rows=a.rows,cols=a.cols,angle=a.angle)
    out=Path(a.out);out.mkdir(parents=True,exist_ok=False)
    Image.fromarray(b).save(out/'appearance.png');(out/'report.json').write_text(json.dumps(report,indent=2),encoding='utf8')

if __name__=='__main__':main()
