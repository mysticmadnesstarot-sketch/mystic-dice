#!/usr/bin/env python3
"""Sascha Schneider back-v5: the four-winged layout from back-v4.svg, with its drawn feathers
replaced by the painted wing from Am Stillen Ocean (card ss-26)."""
import asyncio, base64, io, math, pathlib
from PIL import Image, ImageDraw, ImageEnhance, ImageFilter
from playwright.async_api import async_playwright

DECK = pathlib.Path(__file__).resolve().parents[2] / 'public/cards/decks/sascha-schneider'
# traced round the near wing, on the card shown at 1000 x 1600
TRACE = [(404, 826), (422, 790), (446, 722), (466, 654), (502, 598), (560, 558), (642, 528), (722, 498), (802, 472),
         (882, 458), (950, 450), (988, 452), (1000, 462), (996, 508), (968, 534), (942, 560), (904, 590),
         (858, 604), (818, 618), (782, 646), (742, 660), (700, 672), (662, 700), (622, 740), (598, 772),
         (558, 782), (520, 792), (482, 820), (446, 836)]
ROOT, TIP = (440, 790), (990, 478)


def wing():
    art = Image.open(DECK / 'cards/ss-26.webp').convert('RGB').resize((1000, 1600), Image.Resampling.LANCZOS)
    mask = Image.new('L', (4000, 6400))
    ImageDraw.Draw(mask).polygon([(x * 4, y * 4) for x, y in TRACE], fill=255)
    art = art.filter(ImageFilter.UnsharpMask(radius=4, percent=130, threshold=2))  # bring up the feather strokes
    art = ImageEnhance.Brightness(ImageEnhance.Contrast(art).enhance(1.22)).enhance(.93)
    art.putalpha(mask.resize(art.size, Image.Resampling.LANCZOS).filter(ImageFilter.GaussianBlur(.7)))
    buf = io.BytesIO()
    art.crop((396, 440, 1004, 844)).save(buf, 'PNG')
    return 'data:image/png;base64,' + base64.b64encode(buf.getvalue()).decode()


def compose(svg):
    art = wing()
    dx, dy = TIP[0] - ROOT[0], TIP[1] - ROOT[1]
    source = math.degrees(math.atan2(dy, dx))
    scale = 272 / math.hypot(dx, dy)
    # laid along its own axis, then broadened a little so the feathers read at card size
    one = (f'<g transform="translate(262,386) rotate(-40) scale({scale:.4f},{scale * 1.45:.4f}) rotate({-source:.2f}) '
           f'translate({-ROOT[0]},{-ROOT[1]})"><image x="396" y="440" width="608" height="404" href="{art}"/></g>')
    pair = f'<g id="pair">{one}<g transform="matrix(-1,0,0,1,500,0)">{one}</g></g>'
    wings = pair + f'<g transform="rotate(180 250 400)">{pair.replace(" id=" + chr(34) + "pair" + chr(34), "")}</g>'
    # everything between the glow and the centre disc is the drawn wings
    glow = 'fill="url(#glow)"/>'
    start = svg.index(glow) + len(glow)
    end = svg.index('<circle cx="250" cy="400"', start)
    return svg[:start] + wings + svg[end:]


async def render(svg):
    async with async_playwright() as p:
        browser = await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        page = await browser.new_page(viewport={'width': 500, 'height': 800}, device_scale_factor=2)
        await page.set_content('<style>body{margin:0}svg{display:block}</style>' + svg)
        await page.wait_for_load_state('load')
        shot = await page.screenshot()
        await browser.close()
    return Image.open(io.BytesIO(shot)).convert('RGB')


def main():
    svg = compose((DECK / 'back-v4.svg').read_text())
    asyncio.run(render(svg)).resize((500, 800), Image.Resampling.LANCZOS).save(DECK / 'back-v5.webp', 'WEBP', quality=93)


if __name__ == '__main__':
    main()
