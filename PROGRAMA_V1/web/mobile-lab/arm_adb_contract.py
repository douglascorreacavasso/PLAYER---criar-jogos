"""PLAYER R8 planning-only contract for an explicitly authorized ARM host/device.
No discovery, socket, adb subprocess, install, launch or state change happens here.
"""
import re

ABIS={'arm64-v8a','armeabi-v7a','armeabi','x86','x86_64'}
SERIAL=re.compile(r'[A-Za-z0-9][A-Za-z0-9._-]{0,79}\Z')

def plan_arm_adb(*,authority,serial,port,requested_abi,min_sdk,observed=None):
    if authority not in ('owned-isolated-arm-host','authorized-explicit-device'):
        raise ValueError('explicit-arm-authority-required')
    if not isinstance(serial,str) or not SERIAL.fullmatch(serial):
        raise ValueError('explicit-device-serial-required-no-network-address')
    if type(port) is not int or not 1024<=port<=65535:
        raise ValueError('explicit-local-adb-port-required')
    if requested_abi not in ('arm64-v8a','armeabi-v7a') or type(min_sdk) is not int or not 1<=min_sdk<=100:
        raise ValueError('invalid-arm-request')
    # Local loopback only: a separately authorized tunnel or locally scoped ADB server.
    # The executable must be pinned/configured by actual backend; this contract does not run it.
    prefix=['adb','-H','127.0.0.1','-P',str(port),'-s',serial]
    names=('ro.product.cpu.abilist','ro.build.version.sdk','sys.boot_completed')
    cmds=[prefix+['get-state']]+[prefix+['shell','getprop',n] for n in names]
    out={'state':'read-only-probe-plan','serial':serial,'requested_abi':requested_abi,'minimum_api':min_sdk,
         'read_only_commands':cmds,'transport_executed':False,'may_install':False,
         'source':'unverified-operator-supplied-observations' if observed is not None else 'none'}
    if observed is None:return out
    if type(observed) is not dict or set(observed)!=set(names)|{'state'} or any(type(v) is not str or len(v)>256 for v in observed.values()):
        raise ValueError('invalid-observation-contract')
    raw=observed['ro.product.cpu.abilist']
    abis=raw.split(',')
    if not abis or any(a not in ABIS for a in abis) or len(abis)!=len(set(abis)):
        raise ValueError('invalid-device-abi-observation')
    api_text=observed['ro.build.version.sdk']
    if not re.fullmatch(r'[1-9][0-9]{0,2}',api_text):
        raise ValueError('invalid-device-api-observation')
    compatible=observed['state']=='device' and observed['sys.boot_completed']=='1' and requested_abi in abis and int(api_text)>=min_sdk
    out.update({'state':'observations-compatible-not-verified' if compatible else 'observations-incompatible',
                'advertised_abis':abis,'reported_api':int(api_text),'reported_boot':observed['sys.boot_completed']=='1'})
    return out
