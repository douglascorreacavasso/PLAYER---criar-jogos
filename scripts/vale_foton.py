"""Procedural fabric maps using the PLAYER version of the MOTRIZ functions and Foton Studio."""
from pathlib import Path
import subprocess,os,sys,io,json,base64,importlib.util
from PIL import Image
root=Path(__file__).resolve().parents[1]
spec=importlib.util.spec_from_file_location('effects',Path(os.getenv('FOTON_SRC',root.parent/'Foton-R7'))/'app/effects.py')
fx=importlib.util.module_from_spec(spec);spec.loader.exec_module(fx)
raw=subprocess.check_output(['node','-e',"""
const {tailoring}=require('./PROGRAMA_V1/web/engines/vale');
const a=Buffer.alloc(256*256*3);
for(let y=0;y<256;y++)for(let x=0;x<256;x++){
 const i=(y*256+x)*3,v=(Math.sin(x*Math.PI/2)+1)/2,u=(Math.cos(y*Math.PI/2)+1)/2;
 const w=(Math.floor(x/4)+Math.floor(y/4))%2;
 const f=tailoring({warp:w?u:v,weft:w?v:u,edge:+(x%64<2&&y%12<8),tension:.4});
 a[i]=120+119*f.relief;a[i+1]=255*f.rough;a[i+2]=255*f.relief;
}
process.stdout.write(a)
"""],cwd=root)
maps=[]
for i,band in enumerate(Image.frombytes('RGB',(256,256),raw).split()):
 im=fx.aplicar(band,[dict(op='contraste',valor=[1.15,1,1.06][i]),dict(op='nitidez',valor=1.12)])
 b=io.BytesIO();im.convert('L').save(b,'PNG')
 maps.append('data:image/png;base64,'+base64.b64encode(b.getvalue()).decode())
(root/'PROGRAMA_V1/web/data/vale_cloth.js').write_text('const ValeCloth='+json.dumps(maps)+';\n',encoding='utf8')
