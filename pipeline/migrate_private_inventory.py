"""Copy and hash-check internal inventory files. Never deletes originals or rewrites history."""
import argparse, hashlib, json, shutil
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
PRIVATE_PATHS=['contracts_web.json','contracts_web_legacy_20261022.json','inventory_history.json','inventory_history_v3.json','pipeline/contracts_daily.json','pipeline/contracts_state.json.gz','pipeline/nationwide_daily.json','pipeline/snapshots','pipeline/v3_snapshots']

def sha(p): return hashlib.sha256(p.read_bytes()).hexdigest()
def migrate(destination):
    dest=Path(destination).resolve()
    if dest.is_relative_to(ROOT): raise ValueError('Backup destination must be outside public repository')
    mapping={'pipeline/nationwide_daily.json':'nationwide_daily.json', 'pipeline/contracts_daily.json':'legacy/contracts_daily.json','pipeline/contracts_state.json.gz':'legacy/contracts_state.json.gz', 'contracts_web.json':'web/contracts_web.json','contracts_web_legacy_20261022.json':'web/contracts_web_legacy_20261022.json','latest_stock.json':'backup/latest_stock_with_counts.json'}
    plan={}
    for rel in PRIVATE_PATHS+['latest_stock.json']:
        source=ROOT/rel
        files=sorted(source.rglob('*')) if source.is_dir() else [source]
        for p in files:
            if not p.is_file(): continue
            r=p.relative_to(ROOT).as_posix();target=dest/mapping.get(r,'backup/'+r)
            if target.exists() and sha(target)!=sha(p): raise ValueError('Conflicting backup: '+r)
            plan[r]=(p,target)
    for r,(p,target) in plan.items():
        target.parent.mkdir(parents=True,exist_ok=True)
        if not target.exists(): shutil.copy2(p,target)
        if sha(target)!=sha(p): raise ValueError('Backup verification failed: '+r)
    manifest={r:{'destination':str(t.relative_to(dest)), 'sha256':sha(p)} for r,(p,t) in plan.items()}
    (dest/'migration_manifest.json').write_text(json.dumps(manifest,indent=2),encoding='utf-8')
    return len(manifest)
if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('--private-dir',required=True);a=p.parse_args()
    print('Verified backup files:',migrate(a.private_dir))
