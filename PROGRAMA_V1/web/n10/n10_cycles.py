"""PLAYER N10 lab reference renderer. Run only the fixed scene contract via Blender."""
import argparse, json, sys, math, hashlib, pathlib
import bpy
from mathutils import Vector
P=pathlib.Path
p=argparse.ArgumentParser()
p.add_argument('--contract',type=P,required=True)
p.add_argument('--assets',type=P,required=True)
p.add_argument('--out',type=P,required=True)
p.add_argument('--level',type=int,choices=(1,10),required=True)
p.add_argument('--samples',type=int,default=64,choices=(32,64,128,256,512))
a=p.parse_args(sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else [])
contract_bytes=a.contract.read_bytes(); assert hashlib.sha256(contract_bytes).hexdigest()=='1f990ad819df267494024840c0021523c76c0921715c1f5661938bab9893e4b6','Only the exported PLAYER lab contract is supported'; s=json.loads(contract_bytes); assert s['schema']=='PLAYER-N10-LAB-1'
n10=a.level==10
root=a.assets.resolve()
raw_manifest=json.loads((root/'manifest.json').read_text(encoding='utf-8')); manifest=raw_manifest['files'] if isinstance(raw_manifest,dict) else raw_manifest
for f in manifest:
    path=root/f['name']
    assert path.parent==root and path.is_file()
    data=path.read_bytes()
    assert len(data)==f['size'] and hashlib.sha256(data).hexdigest()==f['sha256'],f['name']
assert {x['name'] for x in manifest}=={'concrete_diff.jpg','concrete_nor.jpg','concrete_arm.jpg','metal_diff.jpg','metal_nor.jpg','metal_arm.jpg','studio.hdr'}
bpy.ops.object.select_all(action='SELECT'); bpy.ops.object.delete(use_global=False)
def material(name,color,metal=0,rough=.5,transmission=0,ior=1.45):
    m=bpy.data.materials.new(name);m.use_nodes=True
    bs=m.node_tree.nodes.get('Principled BSDF')
    bs.inputs['Base Color'].default_value=(*color,1)
    bs.inputs['Metallic'].default_value=metal;bs.inputs['Roughness'].default_value=rough
    bs.inputs['Transmission Weight'].default_value=transmission;bs.inputs['IOR'].default_value=ior
    return m,bs
def texture(name,file,tree,noncolor=False):
    n=tree.nodes.new('ShaderNodeTexImage');n.name=name
    n.image=bpy.data.images.load(str(root/file),check_existing=False)
    if noncolor:n.image.colorspace_settings.name='Non-Color'
    n.extension='REPEAT'; return n
def scanned(kind):
    spec=s['materials'][kind]
    m,b=material(kind,s['materials']['n1'][kind],0 if kind=='concrete' else .7,.62)
    if not n10:return m
    t=m.node_tree; uv=t.nodes.new('ShaderNodeTexCoord')
    c=texture('Photographic albedo',spec['diffuse'],t)
    ar=texture('Linear ARM',spec['arm'],t,True)
    nm=texture('Linear tangent normal',spec['normal'],t,True)
    for x in [c,ar,nm]:t.links.new(uv.outputs['UV'],x.inputs['Vector'])
    t.links.new(c.outputs['Color'],b.inputs['Base Color'])
    sep=t.nodes.new('ShaderNodeSeparateColor');t.links.new(ar.outputs['Color'],sep.inputs['Color'])
    t.links.new(sep.outputs['Green'],b.inputs['Roughness']);t.links.new(sep.outputs['Blue'],b.inputs['Metallic'])
    nor=t.nodes.new('ShaderNodeNormalMap');nor.inputs['Strength'].default_value=spec['normalStrength']
    t.links.new(nm.outputs['Color'],nor.inputs['Color']);t.links.new(nor.outputs['Normal'],b.inputs['Normal'])
    return m
def assign(o,m):o.data.materials.append(m);return o
def box(key,m):
    z=s['geometry'][key];bpy.ops.mesh.primitive_cube_add(size=1,location=z['position'])
    o=bpy.context.object;o.name=key;o.dimensions=z['size'];bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    uv=o.data.uv_layers.active.data
    for poly in o.data.polygons:
        d=max(range(3),key=lambda i:abs(poly.normal[i]));axes=[x for x in range(3) if x!=d]
        for li in poly.loop_indices:
            v=o.data.vertices[o.data.loops[li].vertex_index].co
            uv[li].uv=(v[axes[0]]/2+0.5,v[axes[1]]/2+0.5)
    bevel=o.modifiers.new('Measured radius','BEVEL');bevel.width=z['bevel'];bevel.segments=4
    o.modifiers.new('Weighted normals','WEIGHTED_NORMAL')
    assign(o,m);return o
concrete=scanned('concrete');metal=scanned('metal')
box('floor',concrete);box('concrete',concrete);plate=box('plate',metal)
polished=material('Machined steel',(.33,.34,.35),1,.22)[0]
g=s['geometry']['plate'];b=s['geometry']['bolts']
for x,y in b['offsets']:
    bpy.ops.mesh.primitive_cylinder_add(vertices=6,radius=b['radius'],depth=b['height'],location=(g['position'][0]+x,g['position'][1]+y,g['position'][2]+g['size'][2]/2+b['height']/2))
    bolt=assign(bpy.context.object,polished);bolt.name='Fastener'
    v=bolt.modifiers.new('Bevel','BEVEL');v.width=.006;v.segments=3
    bolt.modifiers.new('Weighted normals','WEIGHTED_NORMAL')
r=s['geometry']['ring']
bpy.ops.mesh.primitive_torus_add(major_segments=96,minor_segments=32,location=r['position'],rotation=(math.pi/2,0,0),major_radius=r['majorRadius'],minor_radius=r['minorRadius'])
ring=assign(bpy.context.object,polished);ring.name='Machined ring'
for f in ring.data.polygons:f.use_smooth=True
# Glass profile closed in cross-section, physically separate inner/outer walls and base.
g=s['geometry']['glass'];R=g['outerRadius'];I=g['innerRadius'];H=g['height'];B=g['baseThickness']
profile=[(0,.006),(R-.012,.006),(R,.019),(R,H-.014),(R-.008,H),(I+.007,H),(I,H-.014),(I,B+.012),(I-.012,B),(0,B)]
# Small axial epsilon avoids degenerate faces while maintaining a closed object.
profile=[(max(.0001,x),y) for x,y in profile]
n=128;verts=[];faces=[];L=len(profile)
for j in range(n):
    t=math.tau*j/n
    for x,y in profile:verts.append((x*math.cos(t),x*math.sin(t),y))
for j in range(n):
    for k in range(L):
        a0=j*L+k;a1=j*L+(k+1)%L;b0=((j+1)%n)*L+k;b1=((j+1)%n)*L+(k+1)%L
        faces.append((a0,b0,b1,a1))
mesh=bpy.data.meshes.new('Hollow glass cross-section');mesh.from_pydata(verts,[],faces);mesh.update()
glass=bpy.data.objects.new('Thick-walled borosilicate',mesh);bpy.context.collection.objects.link(glass);glass.location=g['position']
# Recalculate outward normals, keeping closed geometry.
bpy.context.view_layer.objects.active=glass;glass.select_set(True);bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT');bpy.ops.mesh.normals_make_consistent(inside=False);bpy.ops.object.mode_set(mode='OBJECT');glass.select_set(False)
for poly in mesh.polygons:poly.use_smooth=True
glassmat=material('Borosilicate',(.96,.985,1) if n10 else s['materials']['n1']['glass'],0,s['materials']['glass']['roughness'] if n10 else .65,1 if n10 else 0,s['materials']['glass']['ior'])[0]
assign(glass,glassmat)
def point(o,target):o.rotation_euler=(Vector(target)-o.location).to_track_quat('-Z','Y').to_euler()
world=bpy.context.scene.world;world.use_nodes=True;nodes=world.node_tree.nodes
bg=nodes.get('Background');bg.inputs['Strength'].default_value=s['lighting']['strength']
env=nodes.new('ShaderNodeTexEnvironment');env.image=bpy.data.images.load(str(root/'studio.hdr'));world.node_tree.links.new(env.outputs['Color'],bg.inputs['Color'])
for name in ('key','fill','rim'):
    l=s['lighting'][name];d=bpy.data.lights.new(name,'AREA');d.energy=l['powerW'];d.shape='DISK';d.size=l['size'];d.color=l['color']
    o=bpy.data.objects.new(name,d);bpy.context.collection.objects.link(o);o.location=l['position'];point(o,(0,0,.35))
cam=bpy.data.cameras.new('PLAYER N10 camera');cam.lens=s['camera']['focalLengthMm'];cam.sensor_width=s['camera']['sensorWidthMm']
o=bpy.data.objects.new('PLAYER Camera',cam);bpy.context.collection.objects.link(o);o.location=s['camera']['eye'];point(o,s['camera']['target']);bpy.context.scene.camera=o
scene=bpy.context.scene;scene.render.engine='CYCLES';scene.cycles.samples=a.samples;scene.cycles.use_denoising=False  # Portable CPU build (no OIDN requirement)
scene.cycles.use_adaptive_sampling=True;scene.cycles.adaptive_threshold=.003;scene.cycles.max_bounces=10;scene.cycles.transmission_bounces=8;scene.cycles.glossy_bounces=6;scene.cycles.diffuse_bounces=4
scene.render.resolution_x=s['resolution'][0];scene.render.resolution_y=s['resolution'][1];scene.render.resolution_percentage=100
scene.view_settings.view_transform='AgX';scene.view_settings.look='AgX - Medium High Contrast';scene.view_settings.exposure=s['exposure']
scene.render.image_settings.file_format='PNG';scene.render.image_settings.color_mode='RGB';scene.render.filepath=str(a.out.resolve())
scene.render.threads_mode='FIXED';scene.render.threads=8
a.out.parent.mkdir(exist_ok=True,parents=True)
bpy.ops.render.render(write_still=True)
receipt={'engine':'Blender Cycles','version':bpy.app.version_string,'n':a.level,'samples':a.samples,'resolution':s['resolution'],'camera':s['camera'],'materials':sorted(x['name'] for x in manifest),'contract_sha256':hashlib.sha256(a.contract.read_bytes()).hexdigest(),'image_sha256':hashlib.sha256(a.out.read_bytes()).hexdigest(),'scope':'offline path tracing, not gameplay or WebGL'}
a.out.with_suffix('.json').write_text(json.dumps(receipt,indent=2))
print('PLAYER_N10_RECEIPT',json.dumps(receipt),flush=True)
