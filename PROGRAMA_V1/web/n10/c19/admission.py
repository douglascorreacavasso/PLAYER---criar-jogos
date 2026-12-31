"""Read-only source admission of CC0 texture assets, isolated CI. No install.
Photographic Poly Haven source; ambientCG Metal012 is an authored procedural PBR
material, not a photographic scan. Official source URLs, no live API at runtime."""
import argparse,hashlib,io,json,pathlib,urllib.request,urllib.parse,zipfile
from PIL import Image,ImageStat
OUT=pathlib.Path('evidencias/player-c19-source');OUT.mkdir(parents=True,exist_ok=True)
USER_AGENT='PLAYER C19 public CC0 development admission / Douglas Correa Cavasso'
def hashes(b):return {'size':len(b),'sha256':hashlib.sha256(b).hexdigest(),'md5':hashlib.md5(b).hexdigest()}
def fetch(url,cap,allowed):
    req=urllib.request.Request(url,headers={'User-Agent':USER_AGENT})
    with urllib.request.urlopen(req,timeout=100) as r:
        actual=urllib.parse.urlsplit(r.geturl())
        if actual.scheme!='https' or not any(actual.hostname==host or actual.hostname.endswith('.'+host) for host in allowed):raise RuntimeError('unexpected source redirect')
        b=r.read(cap+1)
    if not 0<len(b)<=cap:raise RuntimeError('source cap exceeded')
    return b
def mapinfo(b,name,res,kind):
    with Image.open(io.BytesIO(b)) as im:
        assert im.size==(res,res) and im.format=='JPEG'
        im.load()
        assert im.mode in ('L','RGB')
        if 'diff' in name or 'normal' in name or 'nor_gl' in name or 'arm' in name:assert im.mode=='RGB'
        sm=im.convert('RGB');sm.thumbnail((512,512));sm.save(OUT/(name+'.png'))
        return {'name':name,'resolution':res,'mode':im.mode,'kind':kind,**hashes(b),'source_preview_rgb_mean':ImageStat.Stat(sm).mean}
def paint():
    source='rusty_metal_02'; rows=[]
    for res in (2048,4096):
        suf=f'{res//1024}k'
        for channel in ('diff','nor_gl','arm'):
            filename=f'{source}_{channel}_{suf}.jpg'
            url=f'https://dl.polyhaven.org/file/ph-assets/Textures/jpg/{suf}/{source}/{filename}'
            b=fetch(url,20_000_000,['dl.polyhaven.org'])
            row=mapinfo(b,f'paint_{channel}_{suf}.jpg',res,'paint');row['url']=url;rows.append(row)
    return {'kind':'paint','source':'https://polyhaven.com/a/rusty_metal_02','license':'CC0','license_url':'https://polyhaven.com/license','files':rows}
def brush():
    source='Metal012';res=2048;url=f'https://ambientcg.com/get?file={source}_2K-JPG.zip'
    metadata_url='https://ambientcg.com/api/v2/full_json?id=Metal012&include=downloadData'
    meta=json.loads(fetch(metadata_url,4_000_000,['ambientcg.com']))
    def walk(value):
        if isinstance(value,dict):
            yield value
            for x in value.values():yield from walk(x)
        elif isinstance(value,list):
            for x in value:yield from walk(x)
    matches=[r for r in walk(meta) if r.get('fileName')=='Metal012_2K-JPG.zip' and isinstance(r.get('rawLink'),str)]
    if len(matches)!=1:raise RuntimeError('official metadata exact download not unique')
    raw=matches[0]['rawLink'];location=urllib.parse.urlsplit(raw)
    if location.scheme!='https' or location.username or location.password or not location.path.endswith('Metal012_2K-JPG.zip'):raise RuntimeError('invalid official source metadata')
    print('C19_OFFICIAL_CDN',location.hostname)
    b=fetch(raw,35_000_000,[location.hostname]);rows=[]
    with zipfile.ZipFile(io.BytesIO(b)) as z:
        for channel,suffix in [('diff','Color'),('normal','NormalGL'),('rough','Roughness'),('metal','Metalness')]:
            expected=f'{source}_2K-JPG_{suffix}.jpg'
            entries=[f for f in z.infolist() if f.filename==expected]
            if len(entries)!=1:raise RuntimeError(f'missing exact member {expected}; observed {[x.filename for x in z.infolist()]}')
            entry=entries[0]
            if not 0<entry.file_size<=14_000_000:raise RuntimeError('member cap')
            raw=z.read(entry);row=mapinfo(raw,f'brush_{channel}_2k.jpg',res,'brush');row['member']=expected;rows.append(row)
    return {'kind':'brush','source':'https://ambientcg.com/view?id=Metal012','license':'CC0','license_url':'https://ambientcg.com/index.php?page=licenses','method':'source-authored procedural PBR; not a scan','archive':{'url':raw,'origin_download_url':url,'metadata_url':metadata_url,**hashes(b)},'files':rows}
if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('--kind',choices=('paint','brush'),required=True);a=p.parse_args()
    proof=paint() if a.kind=='paint' else brush()
    print('C19_ADMISSION '+json.dumps(proof,sort_keys=True))
    (OUT/(a.kind+'.json')).write_text(json.dumps(proof,indent=2),encoding='utf-8')
