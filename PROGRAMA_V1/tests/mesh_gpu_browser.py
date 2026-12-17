"""Real Chromium smoke test for the WebGL2 preview, using software ANGLE in CI."""
from pathlib import Path
import os
import re
import shutil
import subprocess
import tempfile

root = Path(__file__).resolve().parent
browser = os.environ.get("PLAYER_CHROME") or next(
    (p for name in ("google-chrome", "chromium", "chromium-browser", "chrome") if (p := shutil.which(name))),
    None,
)
if not browser:
    raise SystemExit("Chromium/Chrome not found; set PLAYER_CHROME")
with tempfile.TemporaryDirectory(prefix="player-r39-") as profile:
    cmd = [
        browser, "--headless=new", "--no-sandbox", "--disable-dev-shm-usage",
        "--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader",
        "--no-first-run", "--no-default-browser-check",
        "--user-data-dir=" + profile, "--dump-dom",
        (root / "mesh_gpu_smoke.html").as_uri(),
    ]
    run = subprocess.run(cmd, text=True, encoding="utf-8", errors="replace",
                         capture_output=True, timeout=90)
    match = re.search(r'<pre id="result">([^<]*)</pre>', run.stdout)
    status = match.group(1) if match else "missing result"
    print("R39 WebGL2 browser:", status)
    if run.returncode or not status.startswith("PASS:"):
        print(run.stderr[-4000:])
        raise SystemExit(1)
