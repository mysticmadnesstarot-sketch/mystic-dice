"""Download the 48 Hofämterspiel scans from Wikimedia Commons. Resumable; run on a home connection.
Usage: python3 tools/decks/fetch_hofamterspiel.py /path/to/empty/folder
"""
import hashlib, json, pathlib, sys, time, urllib.error, urllib.parse, urllib.request

UA = {'User-Agent': 'DivinaryDeckImport/1.0 (https://divinary.app; hello@mysticmadnesstarot.com)'}
out = pathlib.Path(sys.argv[1]); out.mkdir(parents=True, exist_ok=True)
files = json.loads((pathlib.Path(__file__).parent / 'hofamterspiel-sources.json').read_text(encoding='utf-8'))
for f in files:
    name = f['title'][5:]; path = out / name
    if path.exists():
        continue
    n = name.replace(' ', '_'); h = hashlib.md5(n.encode()).hexdigest(); q = urllib.parse.quote(n)
    url = f'https://upload.wikimedia.org/wikipedia/commons/thumb/{h[0]}/{h[:2]}/{q}/500px-{q}'
    for attempt in range(8):
        try:
            path.write_bytes(urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=60).read())
            print('ok', name, flush=True); time.sleep(3); break
        except urllib.error.HTTPError as e:
            if e.code not in (429, 503):
                raise
            time.sleep(int(e.headers.get('retry-after') or 60) + 5)
print(sum((out / f['title'][5:]).exists() for f in files), 'of', len(files))
