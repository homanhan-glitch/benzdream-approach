"""Stage a checked artifact in a new outside-repository folder. Never deploy."""
import argparse,subprocess,shutil
from pathlib import Path
from check_public_boundary import ROOT,violations
def package(root,destination):
    root=Path(root).resolve();destination=Path(destination).resolve()
    if destination.is_relative_to(root) or destination.exists():raise ValueError('Use a new directory outside repository')
    errors=violations(root)
    if errors:raise ValueError('\n'.join(errors))
    paths=subprocess.check_output(['git','ls-files','-z','--cached','--others','--exclude-standard'],cwd=root).decode().split('\0')
    destination.mkdir(parents=True)
    for rel in sorted(set(paths)):
        p=root/rel
        if not rel or not p.is_file() or rel.split('/')[0] in {'pipeline','docs','.github'} or rel.endswith(('.py','.md','.yml','.yaml')) or rel=='.gitignore':continue
        target=destination/rel;target.parent.mkdir(parents=True,exist_ok=True);shutil.copy2(p,target)
    errors=violations(destination)
    if errors:raise ValueError('\n'.join(errors))
    return destination
if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('--output',required=True);a=p.parse_args();print(package(ROOT,a.output))
