"""Stage three historical Etteilla archives and labeled sheets, never publish.
Run on a normal connection: python3 tools/decks/stage_etteilla.py --out /tmp/etteilla
Or put the three named ZIPs in a folder and use --zips DIR (no network).
Requires Pillow. Source IDs are provisional, not printed card numbers.
"""
import argparse
import hashlib
import io
import json
import re
import tempfile
import urllib.request
import zipfile
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont, ImageOps

SOURCE_PAGE = "https://benebellwen.com/etteilla/downloads/"
BASE = "https://benebellwen.com/wp-content/uploads/2025/08/"
DECKS = {
    "etteilla-i-1789": ("etteilla-i.zip", "Livre de Thot, c. 1789; Pierre-François Basan"),
    "etteilla-ii-1890": ("etteilla-ii.zip", "Livre de Thot; Simon-François Blocquel design, Pussey edition, 1890"),
    "etteilla-iii-1865": ("etteilla-iii-jeu-de-1870.zip", "Grand Jeu de l'Oracle des Dames, c. 1865-1870"),
}
MAX_ARCHIVE = 200 * 1024 * 1024
MAX_IMAGE = 20 * 1024 * 1024
EXTS = {".jpg", ".jpeg", ".png", ".webp"}

def natural(s):
    return [int(x) if x.isdigit() else x.casefold() for x in re.split(r"(\d+)", s)]

def download(path, url):
    if path.exists():
        return
    with tempfile.NamedTemporaryFile(dir=path.parent, delete=False) as f:
        tmp = Path(f.name)
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "MysticMadnessTarot historical deck staging"}), timeout=120) as reply:
                remaining = MAX_ARCHIVE
                while True:
                    chunk = reply.read(65536)
                    if not chunk:
                        break
                    remaining -= len(chunk)
                    if remaining < 0:
                        raise ValueError("Archive exceeds staging size limit")
                    f.write(chunk)
            f.close()
            if not zipfile.is_zipfile(tmp):
                raise ValueError("Download was not a ZIP")
            tmp.replace(path)
        finally:
            tmp.unlink(missing_ok=True)

def sheets(entries, output, deck_id):
    # 12 faces per sheet; preserve frame/title and show source IDs for verification.
    W, H = 340, 535
    font = ImageFont.load_default()
    for start in range(0, len(entries), 12):
        canvas = Image.new("RGB", (3*W, 4*H), "#f8f5ed")
        draw = ImageDraw.Draw(canvas)
        for index, entry in enumerate(entries[start:start+12]):
            cell_x, cell_y = index % 3 * W, index // 3 * H
            with Image.open(output / entry["preview"]) as im:
                thumb = ImageOps.contain(im.convert("RGB"), (W-18, H-52))
                canvas.paste(thumb, (cell_x+(W-thumb.width)//2, cell_y+5))
            draw.text((cell_x+8, cell_y+H-42), entry["sourceId"], fill="black", font=font)
            label = Path(entry["archiveMember"]).name
            draw.text((cell_x+8, cell_y+H-24), label[:46], fill="black", font=font)
        canvas.save(output / f"{deck_id}-sheet-{start//12+1:02d}.jpg", quality=94)

def stage(archive, output, deck_id, edition):
    output.mkdir(parents=True, exist_ok=True)
    previews = output / "previews"
    previews.mkdir(exist_ok=True)
    entries = []
    with zipfile.ZipFile(archive) as z:
        members = sorted((i for i in z.infolist() if not i.is_dir() and Path(i.filename).suffix.lower() in EXTS and not any(p.startswith(".") or p == "__MACOSX" for p in Path(i.filename).parts)), key=lambda i:natural(i.filename))
        if len(members) > 100 or len(members) < 78:
            raise ValueError(f"{deck_id}: unexpected image count {len(members)}; inspect archive manually")
        for n, member in enumerate(members, 1):
            if member.file_size > MAX_IMAGE:
                raise ValueError(f"Oversize image {member.filename}")
            data = z.read(member)
            source_id = f"source-{n:03d}"
            preview = f"previews/{source_id}.jpg"
            with Image.open(io.BytesIO(data)) as im:
                im = ImageOps.exif_transpose(im).convert("RGB")
                width, height = im.size
                im.thumbnail((900, 1350), Image.Resampling.LANCZOS)
                im.save(output / preview, quality=94)
            entries.append(dict(sourceId=source_id, archiveMember=member.filename, sha256=hashlib.sha256(data).hexdigest(), originalWidth=width, originalHeight=height, preview=preview, printedNumber=None))
    with archive.open("rb") as f:
        digest = hashlib.file_digest(f, "sha256").hexdigest()
    record = dict(deckId=deck_id, edition=edition, sourcePage=SOURCE_PAGE, archiveUrl=BASE+archive.name, archiveSha256=digest, rightsStatus="Historical artwork; provider offers commercial use. Verify underlying scan provenance before publication.", note="Provisional source IDs only. Inspect printed numbers and identify exactly 78 distinct front faces.", images=entries)
    (output/"source-index.json").write_text(json.dumps(record, indent=2, ensure_ascii=False)+"\n")
    sheets(entries, output, deck_id)
    print(f"{deck_id}: {len(entries)} image candidates; {len(list(output.glob('*-sheet-*.jpg')))} contact sheets; verify numbering before import.")

def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("--out", required=True, type=Path)
    p.add_argument("--zips", type=Path, help="Existing archives instead of downloading")
    p.add_argument("--deck", choices=DECKS, action="append")
    args=p.parse_args()
    root=args.out.resolve()
    public=(Path(__file__).resolve().parents[2]/"public").resolve()
    if root == public or public in root.parents:
        p.error("Stage outside public/")
    root.mkdir(parents=True, exist_ok=True)
    cache=args.zips.resolve() if args.zips else root/"archives"
    cache.mkdir(parents=True, exist_ok=True)
    for deck_id in args.deck or DECKS:
        filename, edition=DECKS[deck_id]
        archive=cache/filename
        if not args.zips:
            download(archive, BASE+filename)
        if not archive.exists():
            raise FileNotFoundError(archive)
        stage(archive, root/deck_id, deck_id, edition)

if __name__ == "__main__":
    main()
