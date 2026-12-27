"""Prepare the two end-user downloads from a local macOS build."""
import hashlib
import json
from pathlib import Path
import re
import shutil
import subprocess
import tempfile
from zipfile import ZipFile, ZIP_DEFLATED

ROOT = Path(__file__).resolve().parents[1]
PACKS = {'characters.bin','hsk.bin','lexicon.bin','ink.bin','sql.wasm'}
ASSETS = PACKS | {'icon.svg','icon-192.png','icon-512.png','landscape.jpg','practice.jpg','manifest.webmanifest','notices.txt'}
PAGES = ASSETS | {'index.html','sw.js','.nojekyll'}

def validate_pages(directory):
    index = (directory/'index.html').read_text()
    files = set(re.findall(r'\./((?:app|style)\.[a-f0-9]{12}\.(?:css|js))',index))
    if len(files) != 2 or {p.name for p in directory.iterdir()} != PAGES | files:
        raise ValueError('Unexpected or missing public files')
    manifest = json.loads((directory/'manifest.webmanifest').read_text())
    if not (manifest['scope'] == manifest['start_url'] == './' and manifest['display']=='standalone'):
        raise ValueError('Manifest is incompatible with GitHub project subpaths')
    worker = (directory/'sw.js').read_text()
    for path in directory.iterdir():
        if path.is_symlink() or not path.is_file():
            raise ValueError('Only regular release files are allowed')
        if path.name in {'.nojekyll','sw.js'}:
            continue
        if path.name not in worker or not path.stat().st_size:
            raise ValueError(f'Missing offline asset {path.name}')
        if path.name in ASSETS - {'manifest.webmanifest'} and path.read_bytes() != (ROOT/'public'/path.name).read_bytes():
            raise ValueError(f'Outdated web asset {path.name}')

def package():
    validate_pages(ROOT/'docs')
    output = ROOT/'release'
    output.mkdir(exist_ok=True)
    mac = ROOT/'apple/build/Hanzi-Mac.zip'
    html = ROOT/'Hanzi.html'
    with tempfile.TemporaryDirectory() as work:
        subprocess.run(['ditto','-x','-k',mac,work],check=True)
        app = Path(work)/'Hanzi.app'
        subprocess.run(['codesign','--verify','--deep','--strict',app],check=True)
        subprocess.run(['lipo',app/'Contents/MacOS/Hanzi','-verify_arch','arm64','x86_64'],check=True)
        if (app/'Contents/Resources/Hanzi.html').read_bytes() != html.read_bytes():
            raise ValueError('Mac app contains a different study build')
        allowed={'Info.plist','Resources/Hanzi.html','Resources/Hanzi.icns','MacOS/Hanzi','_CodeSignature/CodeResources'}
        if {str(p.relative_to(app/'Contents')) for p in app.rglob('*') if p.is_file()} != allowed:
            raise ValueError('Unexpected Mac bundle contents')
    shutil.copyfile(mac,output/mac.name)
    with ZipFile(output/'Hanzi-Offline.zip','w',ZIP_DEFLATED,compresslevel=6) as z:
        z.write(html,'Hanzi.html')
        z.write(ROOT/'public/notices.txt','Credits.txt')
    sums=[]
    for name in ['Hanzi-Mac.zip','Hanzi-Offline.zip']:
        path = output/name
        with ZipFile(path) as z:
            if z.testzip() is not None:
                raise ValueError(f'Damaged archive {name}')
        sums.append(hashlib.sha256(path.read_bytes()).hexdigest()+'  '+name)
    (output/'SHA256SUMS.txt').write_text('\n'.join(sums)+'\n')
    print('Verified both Mac architectures, web assets and download archives.')

if __name__ == '__main__':
    package()
