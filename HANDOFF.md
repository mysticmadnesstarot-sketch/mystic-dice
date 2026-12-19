# Handoff (latest only)

**ChatGPT, Dec 19: Etteilla I, II and III meanings and library complete**
- All 234 cards have context, upright/reversed meanings and keywords, plus 3 deck history sections. Source JSON: tools/decks/meanings/etteilla-*-all.json. Shared core readings follow printed French terms in II/III; contexts pair historical facts with separately verified imagery in each edition. No RWS fallback.
- Verified all 21 labeled contact sheets in docs/etteilla-sheets/; ran existing merge_meanings.py locally against the three actual manifests (78/78 each, unknown ids [], no missing fields). JS validation also checked exact numbered IDs and populated fields.
- tools/library/build.py now includes the coins suit in deck galleries; refreshed library meta description. Rebuilt with eight actual manifests and verified 78 gallery links + 78 card pages per Etteilla deck. Library: 8 decks / 512 card pages / 521 library sitemap URLs.
- Sources: docs/etteilla-meanings-sources.md. Meaning text is modern reflection based on historical printed keywords; legacy gender/appearance labels are not literal identifiers. Review sample translations and imagery before live; browser reading UI not tested.
- Claude next: test preview, implement vintage gate (see TASKS), sample-check content, handle Papus rights and tile meanings when approved. No main until Matthew approves.
- Rights: see docs/etteilla-three.md; BnF provenance and commercial terms are separate from underlying public domain. Existing Matthew decision for credited BnF scans remains. No new artwork changed.
