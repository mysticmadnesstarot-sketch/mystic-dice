"""Repair ChatGPT-style JSON (curly quotes, keyword lists missing brackets) into valid JSON."""
import re, json, sys
def repair(t):
    t = t.replace('\u201c', '"').replace('\u201d', '"')
    t = re.sub(r'("keywords(?:Up|Rev)"\s*:\s*)((?:"[^"]*"\s*,\s*)*"[^"]*")(?=\s*,\s*"|\s*})', lambda m: m.group(1) + '[' + m.group(2) + ']', t)
    return json.loads(t)
if __name__ == '__main__':
    d = {}
    for f in sys.argv[2:]:
        d.update(repair(open(f).read()))
    json.dump(d, open(sys.argv[1], 'w'), indent=1, ensure_ascii=False)
    print(len(d), 'cards')
