"""Bundle the newspaper's existing public files and its live score endpoint into one Worker."""
from base64 import b64encode
from hashlib import sha256
from pathlib import Path
import json
import mimetypes

def build_worker():
    root = Path(__file__).resolve().parents[1]
    dist = root / 'dist'
    output = dist / 'server'
    assets = {}
    for path in sorted(dist.rglob('*')):
        relative = path.relative_to(dist)
        if relative.parts[0] == 'server' or any(s.startswith('.') for s in relative.parts) or not path.is_file():
            continue
        data = path.read_bytes()
        mime = mimetypes.guess_type(path.name)[0] or 'application/octet-stream'
        if mime.startswith('text/') or mime in ('application/json','application/javascript'):
            mime += '; charset=utf-8'
        assets['/'+relative.as_posix()] = [mime, '"'+sha256(data).hexdigest()[:24]+'"', b64encode(data).decode('ascii')]
    code = (root/'server'/'matchday.mjs').read_text() + '\n' + (root/'server'/'scoreboard.mjs').read_text().replace("import {fetchMatchday} from './matchday.mjs';", '')
    entry = (root/'server'/'worker.mjs').read_text().replace("import {fetchScores,fetchLineups,fetchStandings} from './scoreboard.mjs';", '')
    code += '\n' + (root/'server'/'standings.mjs').read_text()
    entry = entry.replace("import {leagueStandings} from './standings.mjs';", '')
    output.mkdir(exist_ok=True)
    (output/'index.js').write_text('const assets='+json.dumps(assets,separators=(',',':'))+';\n'+code+entry)
    manifests = dist/'.openai'
    manifests.mkdir(exist_ok=True)
    (manifests/'hosting.json').write_bytes((root/'.openai'/'hosting.json').read_bytes())

if __name__ == '__main__':
    build_worker()
