"""Independent oracle and negative controls for a wholly synthetic Godot 4.8 asset."""
import argparse
import copy
import hashlib
import json
import math
from pathlib import Path
import struct

SRC=Path(__file__).with_name('diorama-godot48.glb')
V='6b1d9928daae3867beddb1110a99468b4b09cf34'


def read(path):
    b=path.read_bytes()
    mime, ver, size=struct.unpack_from('<4sII',b)
    assert (mime,ver,size)==(b'glTF',2,len(b))
    jsize,typ=struct.unpack_from('<II',b,12);assert typ==0x4E4F534A
    js=json.loads(b[20:20+jsize]); n,typ=struct.unpack_from('<II',b,20+jsize);assert typ==0x004E4942
    org=28+jsize; assert org+n==len(b)
    return b,js,b[org:org+n]


def encode(j,b):
    s=json.dumps(j,separators=(',',':'),ensure_ascii=True).encode()
    s+=b' '*((-len(s))%4)
    b+=b'\x00'*((-len(b))%4)
    return (struct.pack('<4sIIII', b'glTF',2,28+len(s)+len(b),len(s),0x4E4F534A)
            +s+struct.pack('<II',len(b),0x004E4942)+b)


def accessor(j,b,i):
    a=j['accessors'][i];v=j['bufferViews'][a['bufferView']]
    component={5121:'B',5123:'H',5125:'I',5126:'f'}[a['componentType']]
    count={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}[a['type']]
    fmt='<'+component*count
    offset=v.get('byteOffset',0)+a.get('byteOffset',0)
    stride=v.get('byteStride',struct.calcsize(fmt))
    return [struct.unpack_from(fmt,b,offset+k*stride) for k in range(a['count'])]


def mul(a,b):
    return [[sum(a[i][k]*b[k][j] for k in range(len(b))) for j in range(len(b[0]))] for i in range(len(a))]


def node_matrix(n):
    px,py,pz=n.get('translation',(0,0,0))
    sx,sy,sz=n.get('scale',(1,1,1))
    x,y,z,w=n.get('rotation',(0,0,0,1))
    return [[(1-2*(y*y+z*z))*sx,2*(x*y-z*w)*sy,2*(x*z+y*w)*sz,px],
            [2*(x*y+z*w)*sx,(1-2*(x*x+z*z))*sy,2*(y*z-x*w)*sz,py],
            [2*(x*z-y*w)*sx,2*(y*z+x*w)*sy,(1-2*(x*x+y*y))*sz,pz],
            [0,0,0,1]]


def transform(t,p):
    return [sum(t[i][j]*x for j,x in enumerate((*p,1))) for i in range(3)]


def near(actual,expect,tol=2e-6):
    assert len(actual)==len(expect)
    assert all(math.isclose(a,e,rel_tol=0,abs_tol=tol) for a,e in zip(actual,expect)),(actual,expect)


def oracle(path):
    raw,j,b=read(path)
    assert j['asset']['generator'].endswith(V)
    assert len(j['nodes'])==5 and len(j['meshes'])==2 and len(j['materials'])==2
    assert all('uri' not in f for f in j['buffers'])
    assert not j.get('images') and not j.get('skins') and not j.get('extensionsRequired')
    expected={
       'Cubo_Ambar':([3.125,3.,-5.],[2.875,2.5,-7.],[3.375,3.5,-3.]),
       'Bloco_Azul':([3.5,1.25,-1.],[3.21875,.875,-1.8],[3.78125,1.625,-.2]),
    }
    by_name={}
    triangles=0
    def visit(i,m):
        nonlocal triangles
        n=j['nodes'][i];w=mul(m,node_matrix(n))
        if 'mesh' in n:
            p=j['meshes'][n['mesh']]['primitives'][0]
            assert p.get('mode',4)==4
            xyz=accessor(j,b,p['attributes']['POSITION'])
            inds=accessor(j,b,p['indices'])
            assert len(xyz)==24 and len(inds)==36 and all(0<=x[0]<len(xyz) for x in inds)
            triangles+=len(inds)//3
            pts=[transform(w,p) for p in xyz]
            c=transform(w,(0,0,0));lo=[min(p[k] for p in pts) for k in range(3)];hi=[max(p[k] for p in pts) for k in range(3)]
            for a,e in zip((c,lo,hi),expected[n['name']]):near(a,e)
            by_name[n['name']]={'center_m':c,'bounds_m':[lo,hi],'material':p['material'],'positions':len(xyz)}
        for child in n.get('children',[]):visit(child,w)
    ident=[[1,0,0,0],[0,1,0,0],[0,0,1,0],[0,0,0,1]]
    assert j['scenes'][j.get('scene',0)]['nodes']==[0]
    visit(0,ident)
    assert set(by_name)==set(expected)
    colors=[(.92,.35,.09,.05,.72),(.08,.28,.77,.42,.31)]
    mats=[]
    lin=lambda x:x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4
    for name,values in zip(expected,colors):
        r=j['materials'][by_name[name]['material']]['pbrMetallicRoughness']
        rgb=[lin(x) for x in values[:3]]
        near(r['baseColorFactor'],rgb+[1.]);near([r['metallicFactor'],r['roughnessFactor']],values[3:])
        mats.append({'node':name,'rgba_linear':r['baseColorFactor'],'metallic':r['metallicFactor'],'roughness':r['roughnessFactor']})
    assert len(j['animations'])==1
    a=j['animations'][0]
    assert a['name']=='Elevar_suporte' and len(a['channels'])==1
    ch=a['channels'][0];target=j['nodes'][ch['target']['node']]['name']
    assert target=='Suporte' and ch['target']['path']=='translation'
    s=a['samplers'][ch['sampler']];assert s['interpolation']=='LINEAR'
    inp=accessor(j,b,s['input']);out=accessor(j,b,s['output'])
    near([r[0] for r in inp],[0,.5,1.])
    for actual,e in zip(out,[(1,2,0),(1,2.6,0),(1,2,0)]):near(actual,e)
    return {'sha256':hashlib.sha256(raw).hexdigest(),'godot_source_commit':V,'bytes':len(raw),
            'nodes':len(j['nodes']),'meshes':len(j['meshes']),'primitives':2,'triangles':triangles,'materials':mats,
            'instances':by_name,'animation':{'target':target,'path':'translation','length_s':1.0,
                                            'times_s':[r[0] for r in inp],'values_m':out},
            'scope':'native Godot export; synthetic; transformations are in source coordinates'}


def negatives(src,root,oversize_mb):
    raw,j,binchunk=read(src)
    root.mkdir(exist_ok=True,parents=True)
    def set_fixture(name,obj):
        (root/(name+'.glb')).write_bytes(encode(obj,binchunk))
    (root/'nao-e-glb.glb').write_bytes(b'fixture nao-GLB\n')
    (root/'truncado.glb').write_bytes(raw[:-12])
    q=copy.deepcopy(j);q['buffers'][0]['uri']='https://example.invalid/malha-fixture.bin';set_fixture('buffer-externo',q)
    q=copy.deepcopy(j);q['images']=[{'uri':'https://example.invalid/textura-fixture.png'}];set_fixture('textura-externa',q)
    q=copy.deepcopy(j);q['nodes'][3]['children']=[0];set_fixture('ciclo-no',q)
    q=copy.deepcopy(j);q['extensionsRequired']=['FIXTURE_nao_suportada'];set_fixture('extensao-obrigatoria-incompativel',q)
    q=copy.deepcopy(j);q['nodes'][0]['extras']={'script':'MARCADOR_TEXTUAL_NAO_EXECUTAVEL'};set_fixture('extras-marcador-nao-executavel',q)
    q=copy.deepcopy(j);q['asset']['version']='1.0';set_fixture('versao-incompativel',q)
    if oversize_mb:
        # Generate locally on demand, never publish this file.
        with (root/'limite-tamanho.glb').open('wb') as fp:
            fp.write(raw)
            fp.truncate(oversize_mb*1024*1024+1)
    return sorted(p.name for p in root.glob('*.glb'))


def main():
    p=argparse.ArgumentParser()
    p.add_argument('--input',type=Path,default=SRC)
    p.add_argument('--report',type=Path,default=SRC.with_name('oracle-godot48.json'))
    p.add_argument('--negative-dir',type=Path)
    p.add_argument('--oversize-mb',type=int,choices=(0,16,32,64,128,256),default=0)
    a=p.parse_args()
    r=oracle(a.input)
    if a.negative_dir:r['negative_names']=negatives(a.input,a.negative_dir,a.oversize_mb)
    a.report.write_text(json.dumps(r,ensure_ascii=False,indent=2)+'\n')
    print(json.dumps({k:r[k] for k in ('sha256','nodes','meshes','triangles','animation')},ensure_ascii=False))

if __name__=='__main__':main()
