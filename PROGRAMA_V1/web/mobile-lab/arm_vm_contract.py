"""Planning-only gate for future owned Android ARM64 system VM. Never launches QEMU."""
import re

REQUIRED_IMAGES={'kernel','bootloader','ramdisk','system','vendor','verified_boot','userdata_template','device_model'}
REQUIRED_GUEST={'display','input','audio','adb','graphics','storage','boot_chain'}
CUTFISH_HOST={'vhost_vsock','network_backend','host_package'}
SHA=re.compile(r'[0-9a-f]{64}\Z')

def plan_arm_vm(*,backend,authority,host,artifacts,guest,budget):
    if authority!='owned-isolated-vm':raise ValueError('explicit VM authority required')
    if backend not in ('cuttlefish-qemu','own-aosp-virt'):raise ValueError('unsupported backend')
    if set(host)!={'qemu_system','vhost_vsock','network_backend','host_package','free_ram_mib','free_disk_mib'}:
        raise ValueError('invalid host observation fields')
    flags=('qemu_system','vhost_vsock','network_backend','host_package')
    if any(type(host[k]) is not bool for k in flags):raise ValueError('host flags must be booleans')
    if any(type(host[k]) is not int or host[k]<0 for k in ('free_ram_mib','free_disk_mib')):raise ValueError('invalid host resources')
    if set(budget)!={'ram_mib','disk_mib','vcpus','boot_timeout_s','network_mode','persistent_base'}:
        raise ValueError('invalid budget')
    if not all(type(budget[k]) is int for k in ('ram_mib','disk_mib','vcpus','boot_timeout_s')):
        raise ValueError('invalid budget units')
    if not 2048<=budget['ram_mib']<=6144 or not 4096<=budget['disk_mib']<=32768 or not 1<=budget['vcpus']<=4 or not 30<=budget['boot_timeout_s']<=600:
        raise ValueError('budget outside experimental range')
    if budget['network_mode']!='isolated-local-adb-only' or budget['persistent_base'] is not False:raise ValueError('session isolation required')
    if type(artifacts) is not dict or set(artifacts)-REQUIRED_IMAGES:raise ValueError('invalid artifact roles')
    missing_artifacts=sorted(REQUIRED_IMAGES-set(artifacts))
    for role,a in artifacts.items():
        if type(a) is not dict or set(a)!={'sha256','source','board','abi','build_id'}:raise ValueError('invalid artifact record')
        if type(a['sha256']) is not str or not SHA.fullmatch(a['sha256']):raise ValueError('invalid artifact SHA')
        if a['source'] not in ('official-aosp','owned-aosp-build') or a['board']!='virt' or a['abi']!='arm64-v8a':raise ValueError('artifact origin/board/ABI mismatch')
        if type(a['build_id']) is not str or not re.fullmatch(r'[A-Za-z0-9._-]{1,80}',a['build_id']):raise ValueError('invalid build ID')
    if len({a['build_id'] for a in artifacts.values()})>1:raise ValueError('mixed artifact build IDs')
    if type(guest) is not dict or set(guest)-REQUIRED_GUEST or any(type(v) is not bool for v in guest.values()):
        raise ValueError('invalid guest capability flags')
    missing_guest=sorted(k for k in REQUIRED_GUEST if guest.get(k) is not True)
    missing_host=[]
    if not host['qemu_system']:missing_host.append('qemu_system')
    if backend=='cuttlefish-qemu':
        missing_host.extend(sorted(k for k in CUTFISH_HOST if not host[k]))
    if host['free_ram_mib']<budget['ram_mib']+1024:missing_host.append('ram_budget_plus_host_reserve')
    if host['free_disk_mib']<budget['disk_mib']:missing_host.append('disk_budget')
    ready=not(missing_artifacts or missing_guest or missing_host)
    return {'state':'plan-ready-for-reviewed-boot-not-verified' if ready else 'blocked-planning',
            'backend':backend,'missing_artifacts':missing_artifacts,'missing_guest_evidence':missing_guest,
            'missing_host':missing_host,'observations_are_asserted_not_native':True,'boot_executed':False,
            'adb_executed':False,'apk_install_allowed':False,'authorization':'separate-reviewed-boot-required'}
