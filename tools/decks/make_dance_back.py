#!/usr/bin/env python3
"""Renders the Dance of Death back from back-v2.svg: the earlier hourglass, skulls and bones,
re-inked in the prints' brown-black on their paper, rays held inside a ruled border."""
import asyncio, io, pathlib
from PIL import Image
from playwright.async_api import async_playwright

DECK = pathlib.Path(__file__).resolve().parents[2] / 'public/cards/decks/dance-of-death'

async def render(svg_path):
    async with async_playwright() as p:
        browser = await p.chromium.launch(executable_path='/usr/bin/google-chrome')
        page = await browser.new_page(viewport={'width': 980, 'height': 1372})
        await page.goto(svg_path.as_uri())
        shot = await page.screenshot()
        await browser.close()
    return Image.open(io.BytesIO(shot)).convert('RGB')


def main():
    asyncio.run(render(DECK / 'back-v2.svg')).resize((500, 700), Image.Resampling.LANCZOS).save(DECK / 'back-v2.webp', 'WEBP', quality=93)


if __name__ == '__main__':
    main()
