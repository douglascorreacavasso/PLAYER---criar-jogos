from pathlib import Path
import tempfile,subprocess,json,io,base64
from PIL import Image
p=Path(__file__).resolve().parents[1]
js=r"""const D=require(process.argv[1]);require(process.argv[2]);const f=[];for(let z=0;z<3;z++){let a=new Uint8ClampedArray(64*64*4);for(let i=0;i<4096;i++){if((i+z)%7===0)continue;let k=(i*37+z*13)%251;a.set([k,(k*3)%256,(k*7)%256,255],i*4)}f.push({width:64,height:64,data:a});}
const out={frames:f.map(q=>Buffer.from(q.data).toString('base64')),exact:Buffer.from(Gif.criar(f,{exactPalette:true,atrasoMs:1000/13})).toString('base64'),legacy:Buffer.from(Gif.criar(f,{atrasoMs:1000/13})).toString('base64')};
let bad=new Uint8ClampedArray(256*4);for(let i=0;i<256;i++)bad.set([i,123,45,255],i*4);try{Gif.criar([{width:256,height:1,data:bad}],{exactPalette:true});throw Error('accepted')}catch(e){if(!String(e).includes('acima de 255'))throw e;}
bad[3]=128;try{Gif.criar([{width:256,height:1,data:bad}],{exactPalette:true});throw Error('accepted')}catch(e){if(!String(e).includes('alpha fracionário'))throw e;}
console.log(JSON.stringify(out));"""
out=json.loads(subprocess.check_output(['node','-e',js,str(p/'web/engines/pixel_doc.js'),str(p/'web/gif.js')],text=True))
expected=[base64.b64decode(x) for x in out['frames']]
def decode(key):
    im=Image.open(io.BytesIO(base64.b64decode(out[key])));decoded=[];durations=[]
    for i in range(im.n_frames):
        im.seek(i); decoded.append(im.convert('RGBA').tobytes());durations.append(im.info['duration'])
    return decoded,durations
actual,duration=decode('exact')
assert actual==expected,(len(actual),len(expected),sum(a!=b for a,b in zip(actual,expected)))
assert duration==[80]*3,duration
baseline,old_duration=decode('legacy')
assert baseline!=expected
report={'exact_rgba':True,'frames':3,'pixels_per_frame':4096,'delay_ms':duration,'fps_requested':13,'legacy_palette_changed':True,'invalid_color_count_and_alpha_refused':2}
outdir=Path('evidencias/player-ideias/pixel');outdir.mkdir(parents=True,exist_ok=True)
(outdir/'GIF-QA.json').write_text(json.dumps(report,indent=2),encoding='utf8')
print(json.dumps(report))
