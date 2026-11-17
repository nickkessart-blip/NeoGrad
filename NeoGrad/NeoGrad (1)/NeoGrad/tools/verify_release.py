"""Verify an extracted complete game. Python 3 only."""
from pathlib import Path
import hashlib,json,sys
root=Path(__file__).resolve().parents[1]
data=json.loads((root/'RELEASE_MANIFEST.json').read_text(encoding='utf-8'));bad=[]
for r in data['files']:
    p=root/r['path']
    if not p.is_file() or p.stat().st_size!=r['size'] or hashlib.sha256(p.read_bytes()).hexdigest()!=r['sha256']:bad.append(r['path'])
if bad:print('Changed or missing files:',*bad,sep='\n');sys.exit(1)
print('Verified',len(data['files']),'files; version',data['version'])
