"""Stage validated sales aggregates in the existing PRIVATE Sites checkout. Does not publish."""
import argparse,json,shutil
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
PROJECT='appgprj_6aee8e4974d4819183d002794ca2e540'
def sync(private_dir,site_dir):
    private_dir=Path(private_dir).resolve();site_dir=Path(site_dir).resolve()
    if private_dir.is_relative_to(ROOT) or site_dir.is_relative_to(ROOT): raise ValueError('Private data/site must be outside public repository')
    manifest=json.loads((site_dir/'.openai/hosting.json').read_text())
    if manifest['project_id']!=PROJECT: raise ValueError('Wrong private Site')
    target=site_dir/'server/inventory';target.mkdir(parents=True,exist_ok=True)
    for name in ['contracts_web.json','contracts_web_legacy_20261022.json']:
        source=private_dir/'web'/name;data=json.loads(source.read_text(encoding='utf-8'))
        if not data.get('daily') or not data.get('rows'): raise ValueError('Invalid sales aggregate')
        shutil.copy2(source,target/name)
    print('Private Site source staged. Verify owner-only policy, build, publish, and confirm data date before completing update.')
if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('--private-dir',required=True);p.add_argument('--site-dir',required=True);a=p.parse_args();sync(a.private_dir,a.site_dir)
