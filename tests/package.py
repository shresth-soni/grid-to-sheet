"""Build the upload ZIP deterministically without touching other projects."""
from pathlib import Path
import hashlib
import json
import sys
import zipfile

root=Path(__file__).resolve().parents[1]
ext=root/'extension'
manifest=json.loads((ext/'manifest.json').read_text(encoding='utf-8'))
assert manifest['manifest_version']==3
assert len(manifest['description'])<=132
assert set(manifest['permissions'])=={'storage','scripting','activeTab'}
assert not manifest.get('host_permissions')
for path in [*manifest['icons'].values(),manifest['background']['service_worker'],'index.html']:
    assert (ext/path).is_file(),path
dest=Path(sys.argv[1]) if len(sys.argv)>1 else root.parent
dest.mkdir(exist_ok=True,parents=True)
archive=dest/('grid-to-sheet-'+manifest['version']+'.zip')
with zipfile.ZipFile(archive,'w') as z:
    for path in sorted(ext.rglob('*')):
        if not path.is_file():continue
        assert path.suffix in {'.js','.mjs','.json','.html','.css','.png','.txt'}
        assert not path.is_symlink()
        name=path.relative_to(ext).as_posix()
        data=path.read_bytes()
        if path.suffix!='.png':data=data.replace(b'\r\n',b'\n')
        z.writestr(zipfile.ZipInfo(name,(2026,1,1,0,0,0)),data,compress_type=zipfile.ZIP_DEFLATED,compresslevel=9)
with zipfile.ZipFile(archive) as z:
    assert z.testzip() is None and 'manifest.json' in z.namelist()
print(archive,archive.stat().st_size,'bytes')
print('SHA256',hashlib.sha256(archive.read_bytes()).hexdigest())
