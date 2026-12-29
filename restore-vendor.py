"""Restore pinned libraries from a checked-in Connected archive without network access."""
from hashlib import sha256
from pathlib import Path
import json
import zipfile

root = Path(__file__).resolve().parent
version = json.loads((root / 'manifest.json').read_text())['version_name']
pins = json.loads((root / 'pins.json').read_text())
with zipfile.ZipFile(root / 'dist' / f'DocLens-{version}.zip') as archive:
    verified = {}
    for name, expected in pins.items():
        if Path(name).name != name or archive.getinfo('vendor/' + name).file_size > 6_000_000:
            raise ValueError('Invalid vendor entry')
        data = archive.read('vendor/' + name)
        if sha256(data).hexdigest() != expected:
            raise ValueError('Checksum mismatch: ' + name)
        verified[name] = data
(root / 'vendor').mkdir(exist_ok=True)
for name, data in verified.items():
    (root / 'vendor' / name).write_bytes(data)
print('Restored', len(verified), 'verified library files')
