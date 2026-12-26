#!/usr/bin/env python3
"""Reversible Night Parade back: Sekien's Akashita, "Red Tongue" (card np-48), face large in two medallions.
His ink is untouched; the red tongue, moons, ground and frame are MMTC colour."""
import pathlib
from PIL import Image, ImageChops, ImageDraw, ImageFilter

DECK = pathlib.Path(__file__).resolve().parents[2] / 'public/cards/decks/night-parade'
NIGHT, IVORY, RED = (22, 30, 58), (240, 228, 200), (190, 52, 40)
D = 596  # medallion diameter on the 1000x1360 working card


def main():
    art = Image.open(DECK / 'cards/np-48.webp').convert('RGB')
    tongue = Image.new('L', art.size)
    ImageDraw.Draw(tongue).polygon([(341.0, 201.5), (354.0, 195.0), (369.0, 191.2), (378.0, 195.0), (387.0, 205.0), (397.0, 213.0), (405.0, 210.5), (413.0, 200.0), (415.0, 185.0), (411.0, 176.0), (415.5, 171.8), (423.5, 173.2), (430.5, 181.5), (433.5, 193.0), (430.5, 202.8), (423.0, 212.5), (415.0, 220.0), (406.5, 222.2), (399.0, 224.0), (395.0, 221.5), (391.5, 227.5), (379.0, 227.2), (373.0, 219.5), (365.0, 209.0), (353.0, 207.2), (344.0, 205.0)], fill=255)
    art = Image.composite(ImageChops.multiply(art, Image.new('RGB', art.size, (226, 70, 52))), art, tongue.filter(ImageFilter.GaussianBlur(1)))
    face = art.crop((320, 92, 480, 252)).resize((D, D), Image.Resampling.LANCZOS)
    face = face.filter(ImageFilter.UnsharpMask(2, 90, 2))

    big = Image.new('L', (D * 3, D * 3)); ImageDraw.Draw(big).ellipse((0, 0, D * 3 - 1, D * 3 - 1), fill=255)
    mask = big.resize((D, D), Image.Resampling.LANCZOS)
    card = Image.new('RGB', (1000, 1360), NIGHT)
    d = ImageDraw.Draw(card)
    half = Image.new('RGB', card.size, NIGHT)
    x, y = (1000 - D) // 2, 76
    ImageDraw.Draw(half).ellipse((x - 16, y - 16, x + D + 15, y + D + 15), fill=RED)
    half.paste(face, (x, y), mask)
    card.paste(half.crop((0, 0, 1000, 680)), (0, 0))
    card.paste(half.crop((0, 0, 1000, 680)).rotate(180), (0, 680))
    d.rectangle((0, 0, 999, 1359), outline=NIGHT, width=30)
    d.rectangle((30, 30, 969, 1329), outline=IVORY, width=7)
    card.resize((500, 680), Image.Resampling.LANCZOS).save(DECK / 'back-v3.webp', 'WEBP', quality=92)


if __name__ == '__main__':
    main()
