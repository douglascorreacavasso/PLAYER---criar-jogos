"""Local quality gate, no install or external services needed for core tests."""
from pathlib import Path
import subprocess
import sys

ROOT=Path(__file__).resolve().parent
commands=[
    [sys.executable,str(ROOT/'project_store_test.py')],
    [sys.executable,str(ROOT/'http_store_test.py')],
    [sys.executable,str(ROOT/'test_game_profiles_http.py')],
    [sys.executable,str(ROOT/'desktop_r45_test.py')],
    [sys.executable,str(ROOT/'update_r45_test.py')],
    [sys.executable,str(ROOT/'cain_r24_http_test.py')],
    [sys.executable,str(ROOT/'feedback_http_test.py')],
    [sys.executable,str(ROOT/'visual_material_http_test.py')],
    ['node',str(ROOT/'cain_r24_puzzle.test.cjs')],
    ['node',str(ROOT/'run_tests.js')],
]
failed=[]
for cmd in commands:
    print('>>>',*cmd,flush=True)
    try:
        result=subprocess.run(cmd,cwd=ROOT.parent,timeout=600)
        if result.returncode:failed.append((cmd,result.returncode))
    except (OSError,subprocess.TimeoutExpired) as exc:
        failed.append((cmd,str(exc)))
print('Quality gate:', 'FAILED '+str(failed) if failed else 'PASS')
sys.exit(bool(failed))
