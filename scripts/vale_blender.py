"""Blender 4.3 Python. Pass the extracted human_base_meshes_bundle.blend (v1.1, CC0)."""
import bpy,sys,json
import numpy as np
from pathlib import Path
out=Path(__file__).resolve().parents[1]/'PROGRAMA_V1/web/data/vale_mesh.js'
bpy.ops.wm.open_mainfile(filepath=str(Path(sys.argv[-1]).resolve()),load_ui=False,use_scripts=False)
assert 'CC0' in bpy.data.texts['README'].as_string()
data=[]
for kind in ['female','male']:
 obj=bpy.data.objects['GEO-body_'+kind+'_realistic']
 obj.modifiers[0].levels=1
 eye=bpy.data.objects[obj.name+'.eye.L']
 center=np.mean([list(eye.matrix_world@v.co) for v in eye.data.vertices],axis=0)
 live=obj.evaluated_get(bpy.context.evaluated_depsgraph_get())
 mesh=live.to_mesh()
 mesh.calc_loop_triangles()
 xyz=np.array([list(obj.matrix_world@v.co) for v in mesh.vertices])
 xyz=(xyz-[obj.location.x,center[1],center[2]])*1000
 xyz=xyz[:,[0,2,1]]*[1,1,-1]
 tris=np.array([list(tri.vertices) for tri in mesh.loop_triangles])
 tris=tris[(xyz[tris,1]>-222).all(axis=1)]
 used,idx=np.unique(tris.flatten(),return_inverse=True)
 pos=xyz[used]
 # Fit the lower neck inside the garment. Preserve chin and upper cervical contours.
 x,y,z=pos.T
 k=np.clip((-y-116)/20,0,1)
 build=int(kind=='male')
 radius=np.hypot(x/(61+build*6),(z+91)/(70+build*6))
 scale=1-k+k/np.maximum(1,radius)
 x*=scale
 z[:]=(z+91)*scale-91
 print(kind,len(pos),len(tris),pos.min(0),pos.max(0),flush=True)
 data.append(dict(pos=np.rint(pos*100).astype(int).flatten().tolist(),tri=idx.tolist()))
 live.to_mesh_clear()
out.write_text('const ValeMesh='+json.dumps(data,separators=(',',':'))+';\n',encoding='utf8')
