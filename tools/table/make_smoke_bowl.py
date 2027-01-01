"""The censer's picture for the drawer, rendered from the same model that stands on the table.
    python3 tools/table/make_smoke_bowl.py
"""
import base64, functools, http.server, io, os, pathlib, threading
from PIL import Image

PUBLIC = pathlib.Path(__file__).resolve().parents[2] / 'public'
OUT = PUBLIC / 'table/events/smoke-bowl.webp'

PAGE = """async () => {
  const { createCenserProp } = await import('/cards/render/censer-prop.js');
  const canvas = document.createElement('canvas'); canvas.width = canvas.height = 800;
  const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: false, preserveDrawingBuffer: true, antialias: true });
  const sub = (a, b) => a.map((v, i) => v - b[i]), unit = (a) => a.map((v) => v / Math.hypot(...a));
  const cross = (a, b) => [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]];
  const eye = [0, -6.4, 6.6], look = [0, 0.2, 1.0];
  const z = unit(sub(eye, look)), x = unit(cross([0, 0, 1], z)), y = cross(z, x), dot = (a) => a.reduce((s, v, i) => s + v * eye[i], 0);
  const f = 1 / Math.tan(0.19), near = 1, far = 40, A = (far + near) / (near - far), B = 2 * far * near / (near - far);
  const view = [[...x, -dot(x)], [...y, -dot(y)], [...z, -dot(z)], [0, 0, 0, 1]];
  const proj = [[f, 0, 0, 0], [0, f, 0, 0], [0, 0, A, B], [0, 0, -1, 0]];
  const vp = new Float32Array(16);
  for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) vp[c * 4 + r] = proj[r].reduce((s, v, k) => s + v * view[k][c], 0);
  const quad = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, quad);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-.65,-.65, .65,-.65, .65,.65, -.65,-.65, .65,.65, -.65,.65]), gl.STATIC_DRAW);
  const blank = gl.createProgram();
  const prop = createCenserProp({ gl, viewProj: vp, eyePos: new Float32Array(eye), lookTarget: look, shadowVbo: quad, cardProg: null });
  gl.viewport(0, 0, 800, 800); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  gl.enable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
  prop.drawBody({ x: 0, y: 0 }, 3.2); prop.drawSmoke({ x: 0, y: 0 }, 3.2);
  return canvas.toDataURL('image/png');
}"""


def main():
    from playwright.sync_api import sync_playwright
    handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=str(PUBLIC))
    handler.log_message = lambda *a: None
    server = http.server.ThreadingHTTPServer(('127.0.0.1', 0), handler)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    with sync_playwright() as p:
        kw = {'executable_path': os.environ['CHROMIUM']} if os.environ.get('CHROMIUM') else {}
        browser = p.chromium.launch(args=['--use-gl=swiftshader', '--enable-unsafe-swiftshader'], **kw)
        page = browser.new_page()
        page.goto(f'http://127.0.0.1:{server.server_port}/table/events/')
        data = page.evaluate(PAGE)
        browser.close()
    server.shutdown()
    im = Image.open(io.BytesIO(base64.b64decode(data.split(',', 1)[1]))).convert('RGBA')
    # framed on the bowl, with just the foot of the smoke above it
    l, t, r, b = im.getchannel('A').point(lambda v: 255 if v > 220 else 0).getbbox()
    im = im.crop((l - 4, t - (b - t) * 2 // 5, r + 4, b + 4))
    side = max(im.size)
    square = Image.new('RGBA', (side, side))
    square.paste(im, ((side - im.width) // 2, (side - im.height) // 2))
    square.resize((400, 400), Image.LANCZOS).save(OUT, 'WEBP', quality=92)


if __name__ == '__main__':
    main()
