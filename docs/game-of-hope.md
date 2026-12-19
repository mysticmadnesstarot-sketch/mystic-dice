# The Game of Hope (c. 1799)
- Designer: Johann Kaspar Hechtel. This is a historical Lenormand precursor, not a tarot deck.
- Source: https://commons.wikimedia.org/wiki/File:Das_Spiel_der_Hofnung_(The_Game_of_Hope).png (3900 × 4900 sheet, marked public domain).
- Collection credit: British Museum, 1896,0501.495. Historical design is public domain; confirm any separate museum digitization reuse conditions before production. Commons rights status is documented per card. No separate museum permission has been obtained.
- All 36 fronts are straight crops of the original sheet, in printed number order, compressed to WebP; no invented or altered artwork. The patterned reverse is an original MMTC period-inspired design (olive and muted red floral lozenges on aged paper), not an original scan. The source generator is tools/decks/game_of_hope_back.py.
- The dimensions are an approximate visual match for the engine, not verified measurements of the artifact.
- Original reflective meanings in tools/decks/meanings/game-of-hope-1799-all.json. Lenormand typically reads combinations, not reversals; reversed prompts are optional modern additions.
- Rebuild: python3 tools/decks/build_game_of_hope.py /path/to/original.png (Pillow), then python3 tools/library/build.py.
