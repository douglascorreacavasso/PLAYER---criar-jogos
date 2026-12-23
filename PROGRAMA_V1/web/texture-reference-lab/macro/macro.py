import os
os.environ.update(OPENBLAS_NUM_THREADS='1',OMP_NUM_THREADS='1',MKL_NUM_THREADS='1')
from pathlib import Path
import hashlib,json,sys
import numpy as np,cv2
from PIL import Image,ImageDraw
b=Path(__file__).parent;q=Path(sys.argv[1]) if len(sys.argv)>1 else b/'private';sys.path.insert(0,str(b/'native'))
from shaded_surface import shade,image
from lighting_v11 import light
cv2.setNumThreads(1);n=256
rows=[]
def rgb(l,k,default=None):
 p=q/f'N{l}-{k}.rgba'
 return np.fromfile(p,np.uint8).reshape(n,n,4)[:,:,:3]/255. if p.exists() else np.broadcast_to(default,(n,n,3)).copy()
def norm(v):return v/np.maximum(np.linalg.norm(v,axis=-1,keepdims=True),1e-8)
def img(x):return Image.fromarray(np.uint8(np.clip(x,0,1)*255+.5))
def mono(x):return img(np.repeat(x[:,:,None],3,2))
def linearize(x):return x**2.2
def enc(x):return np.clip(x,0,1)**(1/2.2)
def stats(a,b):
 return {'mae_rgb':float(np.mean(abs(a-b))),'pixels_changed_8bit':int(np.count_nonzero(np.max(abs(a-b),axis=-1)>1/255))}
def panel(l,title,entries,metrics):
 sheet=Image.new('RGB',(3*274,2*296),'#111d2a');d=ImageDraw.Draw(sheet)
 d.text((8,5),f'N{l} {title}',fill='white')
 for i,(label,pic) in enumerate(entries):
  x=(i%3)*274+8;y=(i//3)*296+30;d.text((x,y-14),label,fill='white');sheet.paste(pic.resize((256,256)),(x,y))
 sheet.save(q/f'N{l}-macro.png');rows.append({'level':l,'gate':title,'metrics':metrics,'reviewer':'pending','douglas':'pending','scope':'own procedural surface; controlled same plane/material UV/view; no reference measurements'})
yy,xx=np.indices((n,n),dtype=np.float32);u=xx/(n-1);v=yy/(n-1)
for l in range(4,9):
 al=rgb(l,'albedo');raw=rgb(l,'normal',np.array([.5,.5,1.]));N=norm(raw*2-1);normal_flat=np.zeros_like(N);normal_flat[:,:,2]=1
 rough=rgb(l,'roughness',np.array([.7,.7,.7]))[:,:,0];metal=rgb(l,'metallic',np.zeros(3))[:,:,0];ao=rgb(l,'ao',np.ones(3))[:,:,0];mask=rgb(l,'mask',np.full(3,.5))[:,:,0]
 z=np.fromfile(q/f'N{l}-height.f32',np.float32).reshape(n,n);valid=np.ones_like(z,bool)
 # fixed tangent light, actual normals decoded from PLAYER maps.
 L=norm(np.array([.95,.15,.22]));sh=lambda nn:np.clip(.20+.80*np.maximum(0,nn@L),0,1)
 base=enc(linearize(al)*sh(normal_flat)[:,:,None]);rel=enc(linearize(al)*sh(N)[:,:,None])
 if l==4:
  panel(l,'normal map - luz tangencial',[('Albedo',img(al)),('Normal PLAYER',img(raw)),('Rugosidade (fallback/linear)',mono(rough)),('Sem normal',img(base)),('Com normal',img(rel)),('Diferenca',img(abs(rel-base)*3))],{**stats(base,rel),'native_normal_unit_error_mean':float(np.mean(abs(np.linalg.norm(N,axis=2)-1))),'source_height_not_geometry':True})
 elif l==5:
  # Same plane, fixed view and point light; separate independent BRDF channels.
  pos=np.stack([(u-.5)*2,(v-.5)*2,np.zeros_like(u)],2);lightpos=np.array([-.25,-.28,1.4]);camera=np.array([.3,.25,2.2]);ld=lightpos-pos;V=norm(camera-pos);LL=norm(ld);H=norm(LL+V)
  nv=np.maximum(np.sum(N*V,2),.001);nl=np.maximum(np.sum(N*LL,2),0);nh=np.maximum(np.sum(N*H,2),0);hv=np.maximum(np.sum(H*V,2),0)
  def pbr(R,albedo):
   a2=np.maximum(.03,R*R)**2;den=nh*nh*(a2-1)+1;D=a2/(np.pi*den*den);k=(R+1)**2/8;G=(nv/(nv*(1-k)+k))*(nl/np.maximum(.001,nl*(1-k)+k));b=linearize(albedo);f0=.04*(1-metal[:,:,None])+b*metal[:,:,None];F=f0+(1-f0)*(1-hv[:,:,None])**5
   S=D[:,:,None]*G[:,:,None]*F/np.maximum(.004,(4*nv*nl)[:,:,None]);d=(1-F)*(1-metal[:,:,None])*b/np.pi
   return enc(b*.07*ao[:,:,None]+(S+d)*nl[:,:,None]*3.2/(1+np.sum(ld*ld,2)[:,:,None])),S
  dry,sd=pbr(rough,al);wet,sw=pbr(np.full_like(rough,.13),al*.7)
  panel(l,'GGX ponto controlado - seco/molhado',[('Albedo',img(al)),('Roughness',mono(rough)),('Metallic',mono(metal)),('Seco',img(dry)),('Molhado',img(wet)),('Specular molhado amplificado',img(np.clip(sw*3,0,1)))],{**stats(dry,wet),'dry_specular_peak':float(sd.max()),'wet_specular_peak':float(sw.max()),'roughness_mean':float(rough.mean()),'wet_roughness':.13,'metallic_mean':float(metal.mean()),'ibrdf_measured':False})
 elif l==6:
  f=np.clip(.5*np.sin(23*u+5*np.sin(8*v))+.5*np.cos(19*v-3*np.sin(9*u)),0,1);det=np.clip((f-.4)*2,0,1)*mask;edge=np.clip((abs(np.sin(u*31+v*4))-.92)*12,0,1)*mask
  layer=linearize(al)*(1-.55*det[:,:,None]);layer=np.clip(layer+edge[:,:,None]*np.array([.10,.075,.045]),0,1);after=enc(layer*sh(N)[:,:,None])
  panel(l,'desgaste - terra e lascas independentes',[('Albedo',img(al)),('Mascara native',mono(mask)),('Terra procedural',mono(det)),('Sem decal',img(rel)),('Com decal',img(after)),('Lasca procedural',mono(edge))],{**stats(rel,after),'dirt_coverage':float(np.mean(det>.1)),'chip_coverage':float(np.mean(edge>.1))})
 elif l==7:
  moss=np.clip((.55*mask+.45*(.5+.5*np.sin(9*u+5*np.cos(12*v)))-.48)*4,0,1)*(.25+.75*v)
  puddle=np.clip(1-((u-.68)/.24)**2-((v-.66)/.18)**2,0,1);b0=linearize(al);mossRgb=np.array([.06,.13,.025]);layer=(b0*(1-moss[:,:,None])+mossRgb*moss[:,:,None])*(1-.45*puddle[:,:,None]);after=enc(layer*sh(N)[:,:,None])
  panel(l,'blend - musgo e poca separados',[('Albedo',img(al)),('Mascara de musgo',mono(moss)),('Mascara de poca',mono(puddle)),('Sem blend',img(rel)),('Com blend',img(after)),('Roughness combinada',mono(np.clip(rough*(1-puddle)+.13*puddle+moss*.1,0,1)))],{**stats(rel,after),'moss_coverage':float(np.mean(moss>.1)),'puddle_coverage':float(np.mean(puddle>.1)),'mask_iou':float(np.mean((moss>.1)&(puddle>.1))/max(np.mean((moss>.1)|(puddle>.1)),1e-9))})
 else:
  # Actual Studio Games native height field and area ray test, independent of PLAYER's WebGL shader.
  height=(z-.5)*.08;sh1,occ,ao1,N1=shade(height,valid,[.95,.15,.23],ambient=.28,shadows=True)
  sh0,*_=shade(np.zeros_like(height),valid,[.95,.15,.23],ambient=.28,shadows=True)
  soft=light(height,valid,[.95,.15,.23],softness=.035)
  flat=enc(linearize(al)*sh0[:,:,None]);real=enc(linearize(al)*sh1[:,:,None])
  profile=Image.new('RGB',(256,256),'#152435');d=ImageDraw.Draw(profile)
  line=height[n//2,:];mn,mx=float(line.min()),float(line.max());d.line([(i,235-(val-mn)/max(mx-mn,1e-8)*210) for i,val in enumerate(line)],fill='#55dced',width=2);d.text((5,5),f'min={mn:.5f} max={mx:.5f}',fill='white')
  panel(l,'deslocamento + Studio real ray/ao',[('Altura procedural',mono(np.clip(z,0,1))),('Studio sombra macia',mono(soft['shadow'])),('Perfil central em unidades',profile),('Plano sem altura',img(flat)),('Studio relevo e sombra',img(real)),('Oclusao ambiente Studio',mono(soft['ao']))],{**stats(flat,real),'height_min':float(height.min()),'height_max':float(height.max()),'height_range':float(np.ptp(height)),'height_profile_range':mx-mn,'studio_shadow_coverage':float(np.mean(soft['shadow']>.01)),'studio_shadow_max':float(soft['shadow'].max()),'studio_ao_min':float(soft['ao'].min()),'self_shadow_native':True})
assert all(r['metrics']['pixels_changed_8bit']>0 for r in rows)
out={'schema':'player-studio-macro-proof-v1','rows':rows,'native_source_sha256':{p.name:hashlib.sha256(p.read_bytes()).hexdigest() for p in (b/'native').glob('*') if p.is_file()},'scope':'controlled procedural macro; no physical reference, no texture copying, no Blender/GI/scan. No approval. Stop after this round.'}
(q/'macro-report.json').write_text(json.dumps(out,indent=2));print(json.dumps(rows))
