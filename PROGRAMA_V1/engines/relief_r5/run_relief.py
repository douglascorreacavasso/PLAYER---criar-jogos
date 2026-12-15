"""Explicit local R5 benchmark CLI; input must be a square crop of one material sphere."""
import argparse,json
from pathlib import Path
import cv2
import numpy as np
from PIL import Image
import player_relief_r5 as P
from edge_cleanup import clean_lateral, render_clean

def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('image');p.add_argument('--kind',choices=P.KINDS,required=True);p.add_argument('--out',required=True)
    a=p.parse_args()
    with Image.open(a.image) as im:
        if im.width!=im.height or not 32<=im.width<=512:p.error('Use a 32–512 px square sphere crop')
        rgb=np.array(im.convert('RGB'))
    cv2.setNumThreads(1)
    m=P.build(rgb,a.kind,256);candidates=[]
    for factor in (.45,.65,1.):
        q,im,er,de=P.refine(rgb,{**m,'depth':m['depth']*factor},2)
        candidates.append((er[-1],factor,q,im,er,de))
    _,factor,m,imgs,errs,dec=min(candidates,key=lambda q:q[0])
    m,im2,er2,de2=P.refine(rgb,m,3)
    m=clean_lateral(m)
    out=Path(a.out);out.mkdir(parents=True,exist_ok=False)
    for i,img in enumerate(imgs+im2[1:]):Image.fromarray(img).save(out/f'pass_{i}.png')
    for name,opts in [('front',{}),('floor',{'ground':True}),('relight',{'ground':True,'rotation':.25,'light':[.75,.55,.42]})]:
        Image.fromarray(render_clean(m,256,**opts)).save(out/(name+'.png'))
    v,f,uv=P.mesh(m,512 if a.kind=='brick' else 384,256 if a.kind=='brick' else 192)
    np.savez_compressed(out/'mesh.npz',vertices=v.astype(np.float32),faces=f,uv=uv)
    np.savez_compressed(out/'material.npz',**m)
    (out/'report.json').write_text(json.dumps({'mae_before_edge_cleanup':errs+er2[1:],'edge_cleanup':'r5.1','decisions':dec+de2,'depth_factor':factor,'vertices':len(v),'triangles':len(f),'certified':False,'scope':'reference-conditioned; geometry and lighting hypotheses'},indent=2),encoding='utf8')
if __name__=='__main__':main()
