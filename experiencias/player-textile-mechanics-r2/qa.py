"""Frozen deterministic synthetic QA; all geometry is original."""
import sys,pathlib,json,math,hashlib,time
import numpy as np
sys.path.insert(0,str(pathlib.Path(__file__).resolve().parent.parent/'player-textile-mechanics-r1'))
from textile_model import shirt_grid,deform,metrics,dye
from regularizer import bounded_winding,regularized_twist,report,boundary_crossings,twist_differential,unique_edges

def measure(v,q,t,g,p):
    m=report(v,q,t,g)
    m.update(r1_median=metrics(v,q,t)['median_edge_strain'],
             boundary_crossings=boundary_crossings(q,t),
             differential_rad=twist_differential(v,q,p))
    return m

def gate(b,c):
    return dict(median_reduced=c['r1_median']<=.8*b['r1_median'],
                p95_reduced=c['p95']<=.75*b['p95'], same_sign=(b['differential_rad']*c['differential_rad']>0),
                differential_retained=abs(c['differential_rad'])>=.5*abs(b['differential_rad']),
                no_inversion=c['inverted']==0,no_boundary_crossing=c['boundary_crossings']==0,
                target_motion_retained=c['target_retention']>=.8)

def case(n,a,p):
    uv,v,t=shirt_grid(n);g=deform(v,'planar_twist',a,p)
    q=bounded_winding(v,a,p);s=regularized_twist(v,t,a,p)
    b=measure(v,g,t,g,p);c=measure(v,q,t,g,p);r=measure(v,s,t,g,p)
    return dict(grid=n,amount=a,pivot=p,r1=b,bounded=c,solver=r,bounded_gates=gate(b,c),solver_gates=gate(b,r))

def chart():
    # SVG vector QA built from authored triangle coordinates, not generated game artwork.
    u,v,t=shirt_grid(41);p=(0.,0.);a=.7;g=deform(v,'planar_twist',a,p);q=bounded_winding(v,a,p);s=regularized_twist(v,t,a,p)
    out=['<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 470"><rect width="1200" height="470" fill="#101b2e"/>',
         '<text x="36" y="40" fill="white" font-family="sans-serif" font-size="22">ARTESÃO R2 — malha autoral, mesma coordenada/material</text>',
         '<text x="36" y="64" fill="#b9c8df" font-family="sans-serif" font-size="14">Arestas: azul sem deformação, vermelho ≥ 50%; sem ativos de jogo</text>']
    e=unique_edges(t);rl=np.linalg.norm(v[e[:,0]]-v[e[:,1]],axis=1)
    for i,(name,pts) in enumerate([('R1 twist',g),('R2 campo limitado',q),('R2 solver experimental',s)]):
        center=200+400*i;xy=pts[:,:2]*145+[center,245];xy[:,1]=490-xy[:,1]
        er=np.abs(np.linalg.norm(pts[e[:,0]]-pts[e[:,1]],axis=1)/rl-1)
        out.append(f'<rect x="{i*400+12}" y="80" width="376" height="374" rx="12" fill="#1c2a40"/>')
        # Draw all outer edges and one in eight interior edges for legible QA.
        raw=np.sort(np.concatenate((t[:,[0,1]],t[:,[1,2]],t[:,[2,0]])),axis=1)
        _,cnt=np.unique(raw,axis=0,return_counts=True)
        choose=(cnt==1)|(np.arange(len(e))%8==0)
        bins=[[] for _ in range(6)]
        for edge,d in zip(e[choose],er[choose]):
            x1,y1=xy[edge[0]];x2,y2=xy[edge[1]]
            k=min(5,int(float(d)*10));bins[k].append(f'M{x1:.0f} {y1:.0f}L{x2:.0f} {y2:.0f}')
        for k,paths in enumerate(bins):
            f=k/5; rgb=f'rgb({int(45+210*f)},{int(172-100*f)},{int(232-170*f)})'
            path=' '.join(paths)
            out.append(f'<path d="{path}" stroke="{rgb}" stroke-width=".75" fill="none"/>')
        m=measure(v,pts,t,g,p)
        out.append(f'<text x="{center}" y="110" text-anchor="middle" fill="white" font-family="sans-serif" font-size="17">{name}</text>')
        out.append(f'<text x="{center}" y="418" text-anchor="middle" fill="#c5d5eb" font-family="sans-serif" font-size="15">Mediana: {m["r1_median"]*100:.1f}% | torção: {m["differential_rad"]*180/math.pi:.1f}°</text>')
        out.append(f'<text x="{center}" y="438" text-anchor="middle" fill="#c5d5eb" font-family="sans-serif" font-size="13">Inversões: {m["inverted"]} | cruzamentos: {m["boundary_crossings"]}</text>')
    out.append('</svg>')
    return '\n'.join(out)

def run():
    # Chosen constants were tuned on separate development list. Never fit against this seeded holdout.
    rng=np.random.default_rng(202612241248)
    holdout=[]
    for i in range(16):
        n=int(rng.integers(31,54));a=float(rng.uniform(.15,.95))*((-1)**i)
        p=tuple(float(x) for x in rng.uniform(-.23,.23,2))
        holdout.append(case(n,a,p))
    ref=case(41,.7,(0.,0.))
    uv,v,t=shirt_grid()
    q=bounded_winding(v,.7)
    pg,ix=dye(uv,q,np.ones((len(v),3)),[0,0],.2,[.25,.4,.9])
    checks={'zero_exact':bool(np.array_equal(v,bounded_winding(v,0))),
      'same_shape':q.shape==v.shape,'finite':bool(np.isfinite(q).all()),
      'deterministic':bool(np.array_equal(q,bounded_winding(v,.7))),
      'radius_invariance':bool(np.allclose(np.linalg.norm(q[:,:2],axis=1),np.linalg.norm(v[:,:2],axis=1))),
      'dye_material_identity':bool(np.array_equal(uv,v[:,:2]) and len(ix)>0 and np.count_nonzero(pg!=1)>0)}
    for name,amount in [('invalid_nan',float('nan')),('invalid_range',2)]:
       try:bounded_winding(v,amount);checks[name]=False
       except ValueError:checks[name]=True
    summary={}
    for name in ['bounded','solver']:
        keys=holdout[0][name+'_gates']
        summary[name]={'passed_cases':sum(all(r[name+'_gates'].values()) for r in holdout),
           'gates':{k:sum(r[name+'_gates'][k] for r in holdout) for k in keys},
           'median_of_r1_style_edge_medians':float(np.median([r[name]['r1_median'] for r in holdout])),
           'median_differential_ratio':float(np.median([abs(r[name]['differential_rad']/r['r1']['differential_rad']) for r in holdout]))}
    summary['r1']={'median_of_r1_style_edge_medians':float(np.median([r['r1']['r1_median'] for r in holdout]))}
    return {'scope':'authored planar geometry, no calibrated real cloth or APK','seed':202612241248,'holdout_count':len(holdout),'checks':checks,'summary':summary,'r1_reference_amount_0_7':ref,'holdout':holdout}
if __name__=='__main__':
    if '--svg' in sys.argv:print(chart())
    else:
        proof=run();print(json.dumps(proof,indent=2,allow_nan=False))
        raise SystemExit(0 if all(proof['checks'].values()) else 1)
