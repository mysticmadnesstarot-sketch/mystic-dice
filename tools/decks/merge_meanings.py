"""Merge written meanings into a deck manifest.

    python3 tools/decks/merge_meanings.py <deck-id> meanings.json

meanings.json: {"<card id>": {"keywordsUp": [...], "keywordsRev": [...], "upright": "...",
                "reversed": "...", "context": "...", "advice": "..." (optional)}, ...}
Card ids must match the manifest (e.g. major-00-fool, cups-01-ace). Unknown ids are reported.
"""
import json, sys, os
deck, src = sys.argv[1], sys.argv[2]
p = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'public', 'cards', 'decks', deck, 'manifest.json')
m = json.load(open(p)); new = json.load(open(src))
ids = {c['id'] for c in m['cards']}
need = ('keywordsUp', 'keywordsRev', 'upright', 'reversed', 'context')
bad = [k for k in new if k not in ids]
for c in m['cards']:
    if c['id'] in new:
        e = new[c['id']]
        miss = [f for f in need if not e.get(f)]
        if miss: print('missing', c['id'], miss)
        c['meaning'] = {k: e[k] for k in ('keywordsUp', 'keywordsRev', 'upright', 'reversed', 'context', 'advice', 'element') if e.get(k)}
json.dump(m, open(p, 'w'), indent=1, ensure_ascii=False)
print(f'{deck}: merged {sum(1 for c in m["cards"] if "meaning" in c)}/{len(m["cards"])}; unknown ids: {bad}')
