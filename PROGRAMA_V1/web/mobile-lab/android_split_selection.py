"""Conservative planning of signed, explicit feature ABI splits (no installation)."""
from android_bundle_audit import ABIS

def alternatives(parts):
    by={p['split']:p for p in parts}
    groups={}
    for p in parts:
        target=p.get('config_for_split')
        if not target or not by.get(target,{}).get('is_feature'):continue
        if p.get('is_feature') or p.get('has_code') is not False or len(p['abis'])!=1:continue
        abi=p['abis'][0]
        if p['split']!=target+'.config.'+abi.replace('-','_'):continue
        groups.setdefault(target,{}).setdefault(abi,[]).append(p['split'])
    if not groups:return {'state':'no-explicit-feature-abi-group','proposals':[]}
    proposals=[]
    for abi in ABIS:
        if any(len(group.get(abi,[]))!=1 for group in groups.values()):continue
        excluded={part for group in groups.values() for a,items in group.items() if a!=abi for part in items}
        chosen=set(by)-excluded
        if any(by[s]['abis'] and abi not in by[s]['abis'] for s in chosen):continue
        if any(not set(by[s]['dependencies']).issubset(chosen) for s in chosen):continue
        proposals.append({'abi':abi,'include':sorted(chosen),'exclude':sorted(excluded),
                          'state':'candidate-needs-device-and-module-validation'})
    return {'state':'proposal-only' if proposals else 'no-consistent-explicit-selection',
            'proposals':proposals,'limits':'Explicit named feature ABI groups only. No inference of base, density, locale, asset or dynamic delivery completeness; never uses install-multiple.'}
