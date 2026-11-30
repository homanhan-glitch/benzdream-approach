"""Check the full filesystem, including untracked/ignored files and deploy artifacts."""
from pathlib import Path
import argparse,json,stat
from public_stock import validate_public_stock
from migrate_private_inventory import PRIVATE_PATHS
ROOT=Path(__file__).resolve().parents[1]
FORBIDDEN_KEYS={'commission','commission_id','vin','ucid','engine_number','sellable_total','source_sellable_total','display_excluded_total','contracts','sellable_now'}
def sensitive(value):
    if isinstance(value,dict):
        return any(str(k).lower() in FORBIDDEN_KEYS or sensitive(v) for k,v in value.items())
    return isinstance(value,list) and any(sensitive(v) for v in value)
def violations(root=ROOT):
    root=Path(root);errors=[]
    for rel in PRIVATE_PATHS:
        if (root/rel).exists():errors.append('Private inventory artifact present: '+rel)
    for rel in ['BenzDream_Inventory.html','BenzDream_Inventory_20260219.html','BenzDream_SalesReport_202603.html','BenzDream_Sales_Inventory.html']:
        path=root/rel
        if path.exists():
            text=path.read_text(encoding='utf-8')
            if len(text)>2048 or 'https://benzdream-operations.aware-gem-5199.chatgpt.site/inventory' not in text:
                errors.append('Internal sales page is not a private-site redirect: '+rel)
    try:validate_public_stock(json.loads((root/'latest_stock.json').read_text(encoding='utf-8')))
    except (OSError,ValueError,KeyError,TypeError,AttributeError):errors.append('Public inventory schema is not availability-only')
    def walk(directory):
        for p in directory.iterdir():
            rel=p.relative_to(root).as_posix()
            if p.is_symlink() or getattr(p.lstat(),'st_file_attributes',0)&getattr(stat,'FILE_ATTRIBUTE_REPARSE_POINT',0):
                errors.append('Linked path not allowed: '+rel);continue
            if p.is_dir():
                if p.name in {'.git','__pycache__','node_modules'}:continue
                if p.name in {'private','.cloudflare','.wrangler'}:errors.append('Private directory present: '+rel);continue
                walk(p);continue
            if p.suffix.lower() in {'.xlsx','.xls','.csv','.gz','.zip','.tar','.sqlite','.db'} or p.name.startswith('.env'):
                errors.append('Non-public artifact: '+rel)
            if p.suffix.lower()=='.json':
                if rel=='latest_stock.json':continue
                if rel.startswith('pipeline/') and rel!='pipeline/customer_stock_overrides.json':errors.append('Internal pipeline JSON: '+rel)
                if 'contracts_' in p.name or 'inventory_history' in p.name:errors.append('Internal inventory JSON: '+rel)
                try:
                    if sensitive(json.loads(p.read_text(encoding='utf-8-sig'))):errors.append('Sensitive data fields: '+rel)
                except (OSError,ValueError):errors.append('Unreadable JSON: '+rel)
    walk(root)
    return sorted(set(errors))
if __name__=='__main__':
    parser=argparse.ArgumentParser();parser.add_argument('--root',type=Path,default=ROOT);args=parser.parse_args()
    errors=violations(args.root)
    for e in errors:print(e)
    raise SystemExit(bool(errors))
