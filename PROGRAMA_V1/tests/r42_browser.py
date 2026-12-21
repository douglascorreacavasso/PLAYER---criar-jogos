"""Capture actual running R39 and R42 via Chromium; software ANGLE, not physical GPU."""
from pathlib import Path
import json, os, re, shutil, subprocess, tempfile, html
root=Path(__file__).resolve().parent
out=root/'r42_evidence'
out.mkdir(exist_ok=True)
browser=os.environ.get('PLAYER_CHROME') or next((p for name in ('google-chrome','chromium','chromium-browser','chrome') if (p:=shutil.which(name))),None)
if not browser: raise SystemExit('Chromium not found')
results=[]
for mode in ('contact','before','legacy','after','low'):
    with tempfile.TemporaryDirectory(prefix='player-r42-') as profile:
        base=[browser,'--headless=new','--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-first-run','--no-default-browser-check','--window-size=1000,800','--user-data-dir='+profile]
        url=(root.parent/'web/shadow-check.html').as_uri() if mode=='contact' else (root/'r42_reference.html').as_uri()+'?mode='+mode
        run=subprocess.run(base+['--dump-dom',url],capture_output=True,text=True,encoding='utf-8',errors='replace',timeout=180)
        match=re.search(r'<pre id="result">([^<]*)</pre>',run.stdout)
        status=html.unescape(match.group(1)) if match else 'missing result'
        print('R42 '+mode+': '+status,flush=True)
        if run.returncode or not status.startswith('PASS '): raise SystemExit(status+'\n'+run.stderr[-3000:])
        if mode=='contact': (out/'contact.json').write_text(status[5:],encoding='utf-8')
        else: results.append(json.loads(status[5:]))
        png=out/(mode+'.png')
        shot=subprocess.run(base+['--screenshot='+str(png),url],capture_output=True,timeout=180)
        if shot.returncode or not png.exists() or png.read_bytes()[:8]!=b'\x89PNG\r\n\x1a\n': raise SystemExit('Screenshot failed')
(out/'metrics.json').write_text(json.dumps({'method':'30 warmed synchronous renders + readPixels + gl.finish; software ANGLE; separate real screenshot invocation','results':results},indent=2),encoding='utf-8')
if len({r['crc32'] for r in results}) != len(results):raise SystemExit('Rendered pixels unexpectedly identical')
