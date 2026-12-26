#!/usr/bin/env python3
"""Renders the Sascha Schneider back from back-v4.svg: the original four-winged drawing, re-toned
to the grey-green, cream and black of Schneider's printed covers."""
import asyncio, io, pathlib
from PIL import Image
from playwright.async_api import async_playwright

DECK = pathlib.Path(__file__).resolve().parents[2] / 'public/cards/decks/sascha-schneider'


async def render(svg_path):
    async with async_playwright() as p:
        browser = await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        page = await browser.new_page(viewport={'width': 500, 'height': 800}, device_scale_factor=2)
        await page.goto(svg_path.as_uri())
        shot = await page.screenshot()
        await browser.close()
    return Image.open(io.BytesIO(shot)).convert('RGB')


def main():
    asyncio.run(render(DECK / 'back-v4.svg')).resize((500, 800), Image.Resampling.LANCZOS).save(DECK / 'back-v4.webp', 'WEBP', quality=93)


if __name__ == '__main__':
    main()
