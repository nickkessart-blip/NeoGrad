"""Package a complete source/media release, a full text bundle and SHA256 manifest."""
from pathlib import Path
import argparse,hashlib,json,re,zipfile
ROOT=Path(__file__).resolve().parents[1]
SKIP={'node_modules','__pycache__','.git','backup','output','dist'}

def digest(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def included(p):return p.is_file() and not any(x in SKIP for x in p.relative_to(ROOT).parts) and p.suffix not in {'.pyc','.zip'}

def main():
    parser=argparse.ArgumentParser();parser.add_argument('--output',type=Path,required=True);parser.add_argument('--baseline',type=Path);args=parser.parse_args()
    canon=ROOT/'docs/reference/GDD_v5.1_and_BIBLE_v6.1.txt'
    expected=(ROOT/'docs/reference/ORIGINAL_CANON_SHA256.txt').read_text().split()[0]
    if digest(canon)!=expected:raise SystemExit('Original GDD/Bible changed unexpectedly')
    if args.baseline:
        with zipfile.ZipFile(args.baseline) as z:
            original=z.read('NeoGrad/docs/reference/GDD_v5.1_and_BIBLE_v6.1.txt')
        if original!=canon.read_bytes():raise SystemExit('Baseline canon byte mismatch')
    files=sorted(p for p in ROOT.rglob('*') if included(p))
    text=[];texts=[]
    for p in files:
        rel=p.relative_to(ROOT).as_posix()
        if rel in {'patch.txt','RELEASE_MANIFEST.json'}:continue
        try:content=p.read_bytes().decode('utf-8')
        except UnicodeDecodeError:continue
        if '\x00' in content:continue
        if re.search(r'^===END===\s*$',content,re.M):raise SystemExit('Reserved block delimiter in '+rel)
        text.append('===FILE: '+rel+'===\n'+content+'\n===END===\n');texts.append(rel)
    (ROOT/'patch.txt').write_text('\n'.join(text),encoding='utf-8',newline='\n')
    files=sorted(p for p in ROOT.rglob('*') if included(p) and p.name!='RELEASE_MANIFEST.json')
    manifest={'game':'Riftblade: Zero','version':'3.0.0','date':'2026-10-29','baseline_zip_sha256':'ce1e12597a673ce673d749233dd2ef5f7b1631c62648fee8c1d7f07e86e82a5d','canon_sha256':expected,'text_bundle_files':texts,'files':[{'path':p.relative_to(ROOT).as_posix(),'size':p.stat().st_size,'sha256':digest(p)} for p in files]}
    mf=ROOT/'RELEASE_MANIFEST.json';mf.write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
    args.output.parent.mkdir(parents=True,exist_ok=True)
    with zipfile.ZipFile(args.output,'w',zipfile.ZIP_DEFLATED,compresslevel=6) as z:
        for p in [*files,mf]:z.write(p,'NeoGrad/'+p.relative_to(ROOT).as_posix())
    with zipfile.ZipFile(args.output) as z:
        assert z.testzip() is None
        for record in manifest['files']:
            raw=z.read('NeoGrad/'+record['path']);assert len(raw)==record['size'];assert hashlib.sha256(raw).hexdigest()==record['sha256']
    print(json.dumps({'path':str(args.output.resolve()),'bytes':args.output.stat().st_size,'files':len(files)+1,'text_files':len(texts),'sha256':digest(args.output),'canon_unchanged':True},ensure_ascii=False))
if __name__=='__main__':main()
