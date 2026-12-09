# Builds the Cloudflare Pages Functions (functions/api/*.js) from the Netlify ones,
# so there is one source of truth. Edit netlify/functions/*.mjs, then run: python3 tools/cf.py
import re, os
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
os.makedirs(os.path.join(root, 'functions/api'), exist_ok=True)
SHIM = """const Netlify = { env: { get: (k) => ENV[k] } };
const getStore = ({ name }) => { if (!ENV.STORE) throw new Error('no store'); return { get: (k) => ENV.STORE.get(name + ':' + k), set: (k, v) => ENV.STORE.put(name + ':' + k, v, { expirationTtl: 3456000 }) }; };
"""
for n in ['reading', 'voice']:
    s = open(os.path.join(root, f'netlify/functions/{n}.mjs')).read()
    s = re.sub(r"^import \{ getStore \} from '@netlify/blobs';\n", '', s, flags=re.M)
    s = re.sub(r"^export const config = .*\n?", '', s, flags=re.M)
    assert s.count('export default ') == 1
    s = s.replace('export default ', 'return ')
    out = (f"// Generated from netlify/functions/{n}.mjs by tools/cf.py. Edit that file, then rerun the script.\n"
           "function make(ENV) {\n" + SHIM + s.rstrip() + "\n}\n"
           "export const onRequest = (ctx) => make(ctx.env)(ctx.request, { ip: ctx.request.headers.get('CF-Connecting-IP') });\n")
    open(os.path.join(root, f'functions/api/{n}.js'), 'w').write(out)
print('ok')
