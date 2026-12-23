"""PLAYER mobile lab: optional, explicit Android test on an already running emulator.
No SDK install, downloads, server, emulator launch, physical-device targeting or auto-update.
"""
import argparse
import hashlib
import json
from pathlib import Path
import re
import shutil
import subprocess
import zipfile

SCHEMA = "player.android.receipt/1"
SERIAL = re.compile(r"emulator-[0-9]{4,5}\Z")
PACKAGE = re.compile(r"[A-Za-z][A-Za-z0-9_]*(?:\.[A-Za-z][A-Za-z0-9_]*)+\Z")
COMPONENT = re.compile(r"[A-Za-z][A-Za-z0-9_.]*/[A-Za-z0-9_.$]+\Z")
MAX_APK = 128 * 1024 * 1024

def tool(name):
    path = shutil.which(name)
    if not path:
        raise ValueError(f"{name} não disponível no PATH; nenhum SDK será instalado.")
    return path

def call(argv, timeout=20):
    return subprocess.run(argv, shell=False, capture_output=True, text=True, encoding="utf-8", errors="replace", timeout=timeout, check=False)

def apk_info(path):
    path = Path(path).resolve(strict=True)
    if path.suffix.lower() != ".apk" or not path.is_file() or not 0 < path.stat().st_size <= MAX_APK:
        raise ValueError("Escolha um APK regular até 128 MiB.")
    h = hashlib.sha256()
    with path.open("rb") as fp:
        while chunk := fp.read(1 << 20):
            h.update(chunk)
    with zipfile.ZipFile(path) as z:
        infos = z.infolist()
        names = [i.filename for i in infos]
        if not 0 < len(names) <= 10000 or len(names) != len(set(names)) or "AndroidManifest.xml" not in names:
            raise ValueError("Estrutura APK incompatível.")
        if any(n.startswith("/") or "\\" in n or ".." in n.split("/") or i.flag_bits & 1 for n, i in zip(names, infos)):
            raise ValueError("ZIP com entrada insegura ou criptografada.")
    return path, h.hexdigest()

def current_device(adb, serial):
    if not SERIAL.fullmatch(serial):
        raise ValueError("Apenas serial emulator-NNNN, sem aparelhos físicos.")
    ls = call([adb, "devices", "-l"])
    if ls.returncode or not any(l.split()[:2] == [serial, "device"] for l in ls.stdout.splitlines()):
        raise ValueError("AVD alvo não está conectado e pronto.")
    prefix = [adb, "-s", serial]
    def get(*args):
        r = call(prefix+["shell", *args])
        if r.returncode:
            raise ValueError("Consulta ADB falhou.")
        return r.stdout.strip()[:200]
    if get("getprop", "ro.kernel.qemu") != "1":
        raise ValueError("O destino não confirma ser emulador.")
    return prefix, dict(sdk=get("getprop","ro.build.version.sdk"), size=get("wm","size"), density=get("wm","density"))

def verify_package(package):
    if not PACKAGE.fullmatch(package or ""):
        raise ValueError("Identificador de pacote inválido.")

def verify_installed(prefix, package):
    verify_package(package)
    r = call(prefix+["shell","pm","path",package])
    return r.returncode == 0 and any(s.startswith("package:") for s in r.stdout.splitlines())

def run_apk(args):
    verify_package(args.package)
    path, digest = apk_info(args.apk)
    if not args.confirm_apk_sha256 or not re.fullmatch(r"[0-9a-f]{64}",args.confirm_apk_sha256) or digest != args.confirm_apk_sha256:
        raise ValueError("Confirme SHA-256 exato do APK próprio/autorizado.")
    if not args.approve_emulator_install:
        raise ValueError("Instalação exige --approve-emulator-install explícito.")
    adb, apkanalyzer = tool("adb"), tool("apkanalyzer")
    # Application ID via ferramenta oficial. A leitura de manifesto não comprova assinatura.
    ident = call([apkanalyzer,"manifest","application-id",str(path)])
    if ident.returncode or ident.stdout.strip() != args.package:
        raise ValueError("ID informado não coincide com o manifesto.")
    prefix, metadata = current_device(adb,args.serial)
    # Não substituir app preexistente; verificar listagem completa antes de tentar.
    listings = call(prefix+["shell","pm","list","packages",args.package])
    if listings.returncode or verify_installed(prefix,args.package) or ("package:"+args.package) in listings.stdout.splitlines():
        raise ValueError("Pacote já instalado ou estado incerto; use AVD de teste sem esse app.")
    # Reconfirma bytes antes de instalar; sem -r, sem permissões automáticas.
    if apk_info(path)[1] != digest:
        raise ValueError("APK mudou após inspeção.")
    install = call(prefix+["install",str(path)],timeout=120)
    if install.returncode or "Success" not in install.stdout or not verify_installed(prefix,args.package):
        raise ValueError("Instalação ADB falhou ou não pôde ser verificada; confira o AVD, sem tentativa automática.")
    # A partir daqui, instalação é registrada como ação separada. Nenhum uninstall automático.
    r = call(prefix+["shell","cmd","package","resolve-activity","--brief","-a","android.intent.action.MAIN","-c","android.intent.category.LAUNCHER",args.package])
    component = r.stdout.strip().splitlines()[-1] if r.stdout.strip() else ""
    if r.returncode or not COMPONENT.fullmatch(component) or component.split("/")[0] != args.package:
        return dict(schema=SCHEMA,status="verified-installed",apk_sha256=digest,package=args.package,**metadata,notice="Instalado; atividade launch não resolvida.")
    start = call(prefix+["shell","am","start","-W","-n",component],timeout=60)
    return dict(schema=SCHEMA,status="started" if start.returncode==0 and "Status: ok" in start.stdout else "verified-installed",apk_sha256=digest,package=args.package,**metadata,notice="Resultado ADB; não prova jogabilidade, FPS ou compatibilidade plena.")

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    p=parser.add_subparsers(dest="command",required=True)
    p.add_parser("doctor",help="Somente procura ferramentas no PATH; não inicia ADB.")
    inspect=p.add_parser("inspect");inspect.add_argument("apk")
    check=p.add_parser("verify-installed");check.add_argument("--serial",required=True);check.add_argument("--package",required=True)
    run=p.add_parser("run",help="Instala e inicia somente um APK próprio em AVD autorizado.")
    for v in ["serial","package","apk","confirm-apk-sha256"]:
        run.add_argument("--"+v,required=True)
    run.add_argument("--approve-emulator-install",action="store_true")
    args=parser.parse_args()
    try:
        if args.command=="doctor":
            value=dict(schema=SCHEMA,status="unavailable" if not shutil.which("adb") else "blocked",available={x:bool(shutil.which(x)) for x in ("adb","emulator","apkanalyzer")},notice="Sondagem PATH; nenhum dispositivo ou APK iniciado.")
        elif args.command=="inspect":
            path,digest=apk_info(args.apk);value=dict(schema=SCHEMA,status="blocked",apk_sha256=digest,size=path.stat().st_size,notice="Estrutura ZIP indicativa; assinatura e execução desconhecidas.")
        elif args.command=="verify-installed":
            prefix,metadata=current_device(tool("adb"),args.serial);value=dict(schema=SCHEMA,status="verified-installed" if verify_installed(prefix,args.package) else "not-installed",package=args.package,**metadata)
        else:
            value=run_apk(args)
        code=0
    except (ValueError,OSError,zipfile.BadZipFile,subprocess.TimeoutExpired) as e:
        value=dict(schema=SCHEMA,status="blocked",notice=str(e));code=2
    print(json.dumps(value,ensure_ascii=False,indent=2));return code

if __name__=="__main__":
    raise SystemExit(main())