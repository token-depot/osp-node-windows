"""Pinned Windows inputs and build helpers."""
import hashlib
import json
from pathlib import Path

REPO = Path(__file__).resolve().parents[1]
SRC = REPO / 'setup'
PINS = json.loads((REPO / 'release/upstream.json').read_text())
INDEX = 'kcc20-indexer-0.2.2'
NODE = 'node-v24.24.0-'
RUNTIMES = {
    'win-x64': ('zip', '97cde0e6f2bfc44422cdb37ea507ca06f257b8bd70852ee532d44684e46561fc',
                'node.exe', '48d1892809ac34d21aed7b21b3fbf6d6a4273b34a6637215e02f2d8fcefcb38e'),
}
def verify(data, expected):
    if hashlib.sha256(data).hexdigest() != expected:
        raise ValueError('Digest mismatch: ' + expected)
    return data

def write(path, data, mode=0o644):
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open('xb') as f:
        f.write(data.encode() if isinstance(data, str) else data)
    path.chmod(mode)

def seal(root):
    pins = {p.relative_to(root).as_posix():hashlib.sha256(p.read_bytes()).hexdigest()
            for p in sorted(root.rglob('*')) if p.is_file()}
    write(root/'integrity.json', json.dumps(pins,indent=2)+'\n')
