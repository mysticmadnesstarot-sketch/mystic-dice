# Builds the Cloudflare Pages Functions (functions/api/*.js) so there is one source of truth.
# reading and voice come from netlify/functions/*.mjs; photo and emails are Cloudflare-only and live in tools/*.src.mjs.
# Edit those files, then run: python3 tools/cf.py
import re, os
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
os.makedirs(os.path.join(root, 'functions/api'), exist_ok=True)
# counters expire on their own; the email list is kept until deleted
SHIM = """const Netlify = { env: { get: (k) => ENV[k] } };
const getStore = ({ name }) => { if (!ENV.STORE) throw new Error('no store'); const P = name + ':'; return {
  get: (k) => ENV.STORE.get(P + k),
  set: (k, v) => ENV.STORE.put(P + k, v, (name === 'emails' || name === 'feedback') ? {} : { expirationTtl: 3456000 }),
  list: async (cursor) => { const r = await ENV.STORE.list({ prefix: P, cursor }); return { keys: r.keys.map((x) => x.name.slice(P.length)), cursor: r.list_complete ? null : r.cursor }; } }; };
"""
reading = open(os.path.join(root, 'netlify/functions/reading.mjs')).read()
guide = re.search(r"^const ARCANE_HEAD = (`[\s\S]*?`);", reading, flags=re.M).group(1) + " + " + re.search(r"^const GUIDE_TAIL = (`[\s\S]*?`);", reading, flags=re.M).group(1)
SOURCES = {'reading': 'netlify/functions/reading.mjs', 'voice': 'netlify/functions/voice.mjs',
           'photo': 'tools/photo.src.mjs', 'emails': 'tools/emails.src.mjs', 'track': 'tools/track.src.mjs', 'feedback': 'tools/feedback.src.mjs'}
for n, src in SOURCES.items():
    s = open(os.path.join(root, src)).read()
    s = re.sub(r"^import \{ getStore \} from '@netlify/blobs';\n", '', s, flags=re.M)
    s = re.sub(r"^export const config = .*\n?", '', s, flags=re.M)
    s = s.replace("/*GUIDE*/''", guide)
    assert s.count('export default ') == 1
    s = s.replace('export default ', 'return ')
    out = (f"// Generated from {src} by tools/cf.py. Edit that file, then rerun the script.\n"
           "function make(ENV) {\n" + SHIM + s.rstrip() + "\n}\n"
           "export const onRequest = (ctx) => make(ctx.env)(ctx.request, { ip: ctx.request.headers.get('CF-Connecting-IP') });\n")
    open(os.path.join(root, f'functions/api/{n}.js'), 'w').write(out)
print('ok')
