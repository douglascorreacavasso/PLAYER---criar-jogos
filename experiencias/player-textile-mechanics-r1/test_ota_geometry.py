import hashlib,pathlib,sys,json, numpy as np,cv2
from textile_model import shirt_grid,deform
if len(sys.argv)!=2:raise SystemExit('Usage: python test_ota_geometry.py <OTA checkout>')
ota_root=pathlib.Path(sys.argv[1]).resolve()
sys.path.insert(0,str(ota_root))
from ota.contour_cpu import analyze_cpu
uv,v,tri=shirt_grid()
rows=[]
for mode in ('flat','rigid_yaw','planar_twist','accordion','roll'):
 q=deform(v,mode,.7);pts=np.round(q[:,:2]*28+48).astype(np.int32)
 # In-memory synthetic binary geometry, never saved/rendered for presentation.
 m=np.zeros((96,96),dtype=np.uint8)
 for t in tri:cv2.fillConvexPoly(m,pts[t],255)
 rgb=np.stack((m,m,m),axis=-1)
 a=analyze_cpu(rgb,(8,8,80,80))
 row={'mode':mode,'analytic_mask_pixels':int((m>0).sum()),'ota_state':a.get('review_state'),'reason':a.get('reason')}
 if a.get('regions'):
  region=a['regions'][0];row['ota_area_px']=region['area_px'];row['area_equal']=row['ota_area_px']==row['analytic_mask_pixels']
 rows.append(row); print(row)
pathlib.Path('ota-synthetic-proof.json').write_text(json.dumps({'source_sha256':hashlib.sha256((ota_root/'ota/contour_cpu.py').read_bytes()).hexdigest(),'scope':'authored numeric geometry only','cases':rows},indent=2),encoding='utf8')
