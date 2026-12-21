"""Validate the generated Pinterest feed without downloading sparse checkout art."""
import json
from pathlib import Path
import subprocess
from urllib.parse import urlsplit, parse_qs, unquote
from xml.etree import ElementTree as ET

ROOT = Path(__file__).resolve().parents[2]
PUBLIC = ROOT / 'public'
TRACKED = set(subprocess.check_output(['git', 'ls-files', '-z'], cwd=ROOT).decode().split('\0'))
approved = {}
for p in (PUBLIC / 'cards/decks').glob('*/manifest.json'):
    m = json.loads(p.read_text())
    if m.get('pinterest') is True:
        assert m['id'] not in ('jtow-pocket', 'jtow-2e', 'animal-arcana', 'celestial-tiles')
        for c in m['cards']:
            approved[f"divinary:historical:{m['id']}:{c['id']}"] = (m, c)

root = ET.parse(PUBLIC / 'pinterest.xml').getroot()
assert root.tag == 'rss' and root.get('version') == '2.0'
seen = set()
for item in root.findall('./channel/item'):
    guid = item.findtext('guid')
    assert guid in approved and guid not in seen, guid
    seen.add(guid)
    m, c = approved[guid]
    url = urlsplit(item.findtext('link'))
    assert url.scheme == 'https' and url.netloc == 'divinary.app'
    assert url.path.startswith(f"/library/tarot/{m['id']}/")
    assert parse_qs(url.query)['utm_source'] == ['pinterest']
    page = PUBLIC / url.path.lstrip('/') / 'index.html'
    assert page.is_file() or str(page.relative_to(ROOT)) in TRACKED, page
    images = item.findall('{http://search.yahoo.com/mrss/}content')
    assert len(images) == 1
    face = urlsplit(images[0].get('url'))
    assert face.scheme == 'https' and face.netloc == 'divinary.app'
    expected = f"/cards/decks/{m['id']}/{c['image']}"
    assert unquote(face.path) == expected
    asset = PUBLIC / expected.lstrip('/')
    assert asset.is_file() or str(asset.relative_to(ROOT)) in TRACKED, asset
    assert images[0].get('type') == 'image/webp'
    assert 0 < len(item.findtext('title')) <= 100
    assert 0 < len(item.findtext('description')) <= 500
    assert not item.findall('enclosure') and not item.findall('image')
assert seen == set(approved), set(approved) - seen
assert seen, 'Expected at least one approved card'
print(f'Validated {len(seen)} unique Pins, all pointing to approved historical front art and library pages.')
