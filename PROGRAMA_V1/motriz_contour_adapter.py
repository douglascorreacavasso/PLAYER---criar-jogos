"""PLAYER opt-in consumer of the unmodified MOTRIZ L2-04 CPU candidate."""
import hashlib
from pathlib import Path
PIN='a838290e17a1849036103c92a9987c466520a3ebb1b345a1fd11793ddeec807c'
ENGINE='MOTRIZ/L2-04/0.1.1'
def measure(b):
    if set(b)!={'schema','pixels','width','height'} or b['schema']!='player.author-raster/1':
        raise ValueError('Raster autoral v1 exigido')
    w,h=b['width'],b['height']; p=b['pixels']
    if type(w)!=int or type(h)!=int or not 16<=w<=128 or not 16<=h<=128 or not isinstance(p,list) or len(p)!=w*h or any(type(x)!=int or x not in (0,255) for x in p):
        raise ValueError('Raster binário 16–128 px inválido')
    try:
        if hashlib.sha256(Path(__file__).with_name('motriz_contour_native.py').read_bytes().replace(b'\r\n', b'\n')).hexdigest()!=PIN:
            raise RuntimeError('Integridade do motor não conferida')
        import numpy as np
        from motriz_contour_native import executar
    except (OSError,ImportError,RuntimeError) as exc:
        raise RuntimeError('Motor candidato NumPy indisponível ou não íntegro; use a caixa manual') from exc
    gray=np.asarray(p,dtype=np.uint8).reshape(h,w)
    out=executar({'imagem':np.repeat(gray[:,:,None],3,axis=2)})
    if 'erro' in out:
        raise ValueError(out['erro'])
    return {'ok':True,'engine':ENGINE,'sha256':PIN,'measurement':out,'scope':'raster_autoral_pixel_edges_only'}
