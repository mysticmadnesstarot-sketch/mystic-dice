# Import three Etteilla traditions — Dec 19, 2026

Matthew approved all three traditions, starting with one representative edition each (234 fronts total). No extra variants for this round.

- **Etteilla I** — `etteilla-i-1789`: Livre de Thot, c. 1789, Pierre-François Basan. https://benebellwen.com/wp-content/uploads/2025/08/etteilla-i.zip
- **Etteilla II** — `etteilla-ii-1890`: Bloquel/Blocquel design, Pussey letterpress 1890 (tradition dated 1838–1890), 78 × 127 mm. https://benebellwen.com/wp-content/uploads/2025/08/etteilla-ii.zip
- **Etteilla III** — `etteilla-iii-1865`: Grand Jeu de l'Oracle des Dames, Regamey / Delarue, c. 1865–1870 (provider dates c. 1865; filename says 1870), 64 × 128 mm. https://benebellwen.com/wp-content/uploads/2025/08/etteilla-iii-jeu-de-1870.zip

All three direct ZIP URLs confirmed through the actual links on https://benebellwen.com/etteilla/downloads/ (the web viewer cannot download ZIPs). The provider expressly permits personal AND commercial reuse of these historical downloads and disclaims copyright over them. Credit Benebell Wen, original artist/publisher, and original holding institution. This is not permission for her modern Spirit Keeper artwork. Underlying art is nineteenth century or earlier; verify scan provenance and any institution-specific commercial use terms. The BnF's stated commercial terms are a separate issue from copyright. Do not assume the provider can waive someone else's restrictions. III's image set is explicitly lower-resolution; don't substitute the separate majors-only version or mix editions silently.

## Stage (Claude has the local checkout)
From repo root on a normal connection with Python 3.11+ and Pillow:
```sh
python3 tools/decks/stage_etteilla.py --out /tmp/etteilla
```
Or download the three archives manually to a folder, preserve exact archive names, and add `--zips /path/to/archives`. Use `--deck etteilla-i-1789` and so on to limit storage/work to one at a time. Staging outputs temporary source-index.json files with archive/member hashes, original dimensions, full-frame previews and 12-image labeled contact sheets. IDs source-001 etc. are **not** printed numbers. Confirm 78 front faces per archive, map every printed number 1–78 exactly once (excluding backs, covers, duplicates and guide images), and record mapping before assigning final app card IDs. No images are committed by this script or written to public/. For each deck use a verified original back if present or a clearly attributed MMTC-original back.

Import into existing engine only after verification. Inspect Claude's current Grand Etteilla implementation first and reuse its IDs/conventions where possible; do not duplicate an existing edition. Etteilla numbering is not RWS. Never silently assign RWS fallbacks; use deck-specific meanings and cards' original words/number labels. Prepare 3 sets of labeled sheets with final exact card IDs for ChatGPT. Meanings can share historical Etteilla number/suit interpretation **where demonstrably identical**, but deck-specific imagery/history must remain distinct. No invented artwork details. Once all 234 are mapped with appropriate rights/meanings, register decks, rebuild the SEO library, test counts, images, historical names, reversals, drawer and readings. No main unless Matthew says push.

## Status
Dec 19, Claude: done. Staged from Matthew's downloads, 3 x 78 verified, decks built (tools/decks/build_etteilla.py), sheets in docs/etteilla-sheets/. Meanings pending (ChatGPT). See HANDOFF.md.

Earlier: Source links confirmed. Staging script syntax parsed locally, but Pillow is absent from this connector-side workspace and archives cannot be fetched with the web viewer; no image-processing integration test or actual conversion has run here. Claude to run locally and report counts, provenance, and any missing assets.
