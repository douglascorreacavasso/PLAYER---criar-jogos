"""Native Linha de Retorno canvas: same scene and camera, no action input required."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from PIL import Image, ImageChops, ImageStat, ImageFilter
import json
import os
root=Path(__file__).resolve().parents[2]
out=root/'evidencias'/'player-visual'
out.mkdir(parents=True,exist_ok=True)
with sync_playwright() as pw:
    browser=pw.chromium.launch(headless=True,args=['--enable-unsafe-swiftshader','--use-angle=swiftshader'])
    page=browser.new_page(viewport={'width':1320,'height':900},device_scale_factor=1)
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('console',lambda e:errors.append(e.text[:800]) if e.type=='error' else None)
    page.set_default_timeout(45000)
    page.goto((root/'PROGRAMA_V1/web/retorno.html').as_uri()+'#06.14/0')
    def stats(mode):
        page.wait_for_function("m=>{const el=document.querySelector('#view');return el.dataset.visual&&JSON.parse(el.dataset.visual).mode===m}",arg=mode)
        return page.locator('#view').evaluate("el=>JSON.parse(el.dataset.visual)")
    def select(mode):
        page.select_option('#visual-quality',mode)
        return stats(mode)
    def screenshot(name):
        page.locator('#view').screenshot(path=str(out/(name+'.png')))
    default=stats('balanced')
    assert default['shaderActive'] and 3<=default['roughnessMaps']<=4,default
    assert default['environment'] and default['probe']=='procedural-ldr',default
    assert 0.3<=default['focusDistance']<=32,default
    h=page.locator('#hud').inner_text()
    original=select('original')
    assert not original['environment'] and original['detailFloor']==1 and original['roughnessMaps']==0,original
    screenshot('galpao-original')
    previous=select('cinema-previous')
    assert previous['independentNormalMaps']==0 and previous['contactStrips']==0 and not previous['interiorProbe'],previous
    screenshot('galpao-cinema-anterior')
    cinema=select('cinema')
    assert cinema['environment'] and cinema['detailFloor']<1 and cinema['shaderActive'] and 3<=cinema['roughnessMaps']<=4,cinema
    assert cinema['independentNormalMaps']>=3 and cinema['contactStrips']>0 and cinema['hardware']>0 and cinema['interiorProbe'],cinema
    assert cinema['pixelRatio']==previous['pixelRatio']==1
    screenshot('galpao-cinema')
    p=Image.open(out/'galpao-cinema-anterior.png').convert('RGB');q=Image.open(out/'galpao-cinema.png').convert('RGB')
    assert p.size==q.size
    difference=ImageChops.difference(p,q);enhanced_fraction=sum(1 for px in difference.getdata() if max(px)>12)/(p.width*p.height)
    assert enhanced_fraction>.01,enhanced_fraction
    def preservation(before,after):
        before=before.convert('L');after=after.convert('L')
        ratio=ImageStat.Stat(after).mean[0]/max(1,ImageStat.Stat(before).mean[0])
        edge_ratio=ImageStat.Stat(after.filter(ImageFilter.FIND_EDGES)).mean[0]/max(1,ImageStat.Stat(before.filter(ImageFilter.FIND_EDGES)).mean[0])
        return {'luminance_ratio':ratio,'edge_ratio':edge_ratio}
    material_preservation=preservation(p,q)
    assert .85<material_preservation['luminance_ratio']<1.15,material_preservation
    assert material_preservation['edge_ratio']>.75,material_preservation
    for label,img in [('anterior',p),('novo',q)]:
        w,hpx=img.size
        # Pixel-exact crops from same camera, showing left wall and the concrete/metal floor.
        img.crop((int(.18*w),int(.32*hpx),int(.40*w),int(.75*hpx))).save(out/f'placa-{label}.png')
        img.crop((int(.39*w),int(.63*hpx),int(.53*w),int(.95*hpx))).save(out/f'piso-{label}.png')
    economy=select('economy')
    assert economy['pixelRatio']==1 and economy['anisotropy']<=2,economy
    assert economy['pixelRatio']==cinema['pixelRatio']==1,(economy,cinema)
    assert page.locator('#hud').inner_text()==h
    screenshot('galpao-economica')
    # Same scene; compare CSS screenshot size, resampling for different DPR only if necessary.
    a=Image.open(out/'galpao-original.png').convert('RGB')
    b=Image.open(out/'galpao-cinema.png').convert('RGB')
    assert a.size==b.size,(a.size,b.size)
    d=ImageChops.difference(a,b);changed=sum(1 for p in d.getdata() if max(p)>12)/(a.width*a.height)
    assert changed>.01,changed
    select('balanced')
    page.click('#start')
    rect=page.locator('#stage').bounding_box()
    page.mouse.move(rect['x']+rect['width']*.35,rect['y']+rect['height']*.5)
    page.mouse.down()
    page.mouse.move(rect['x']+rect['width']*.57,rect['y']+rect['height']*.5,steps=4)
    page.mouse.up()
    page.wait_for_function("()=>{const v=JSON.parse(document.querySelector('#view').dataset.visual);return v.architectureHit&&v.targetDistance<20&&v.focusDistance<31}",timeout=20000)
    turned=stats('balanced')
    page.keyboard.press('p')
    screenshot('galpao-foco-arquitetura')
    # Another theme, actual mobile viewport and a fresh environment, not mock renderer.
    page.close()
    page=browser.new_page(viewport={'width':390,'height':844},device_scale_factor=2)
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('console',lambda e:errors.append(e.text[:800]) if e.type=='error' else None)
    page.set_default_timeout(45000)
    page.goto((root/'PROGRAMA_V1/web/retorno.html').as_uri()+'#06.09/1')
    sun=stats('balanced')
    assert sun['environment'] and sun['shaderActive']
    assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
    screenshot('oeste-equilibrada')
    mobile_cinema=select('cinema')
    mobile_economy=select('economy')
    assert mobile_cinema['pixelRatio']>mobile_economy['pixelRatio']==1,(mobile_cinema,mobile_economy)
    page.close()
    page=browser.new_page(viewport={'width':1920,'height':1080},device_scale_factor=1.5)
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('console',lambda e:errors.append(e.text[:800]) if e.type=='error' else None)
    page.set_default_timeout(45000)
    page.goto((root/'PROGRAMA_V1/web/retorno.html').as_uri()+'#06.03/0')
    snow_previous=select('cinema-previous');screenshot('neve-anterior')
    snow=select('cinema');screenshot('neve-cinema')
    assert snow['independentNormalMaps']>=3 and not snow['interiorProbe'] and snow_previous['independentNormalMaps']==0
    assert snow['pixelRatio']==snow_previous['pixelRatio']==1.5
    a_snow=Image.open(out/'neve-anterior.png').convert('RGB');b_snow=Image.open(out/'neve-cinema.png').convert('RGB')
    assert a_snow.size==b_snow.size
    snow_fraction=sum(1 for px in ImageChops.difference(a_snow,b_snow).getdata() if max(px)>12)/(a_snow.width*a_snow.height)
    for label,img in [('anterior',a_snow),('novo',b_snow)]:
        w,hpx=img.size;img.crop((int(.29*w),int(.64*hpx),int(.54*w),int(.95*hpx))).save(out/f'neve-detalhe-{label}.png')
    assert snow_fraction>.008,snow_fraction
    snow_preservation=preservation(a_snow,b_snow)
    assert .85<snow_preservation['luminance_ratio']<1.15,snow_preservation
    assert snow_preservation['edge_ratio']>.75,snow_preservation
    assert not errors,errors
    report={'default':default,'original':original,'cinema':cinema,'economy':economy,'turned_camera':turned,'mobile':sun,'mobile_cinema':mobile_cinema,'mobile_economy':mobile_economy,'changed_pixel_fraction':changed,'previous_cinema':previous,'enhanced_vs_previous_fraction':enhanced_fraction,'snow_previous':snow_previous,'snow':snow,'snow_fraction':snow_fraction,'snow_size':a_snow.size,'material_preservation':material_preservation,'snow_preservation':snow_preservation,'same_hud_after_quality_change':True,'renderer':'Chromium SwiftShader; no physical GPU benchmark'}
    (out/'report.json').write_text(json.dumps(report,indent=2))
    print(json.dumps(report),flush=True)
    browser.close()
