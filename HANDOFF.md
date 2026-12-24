# Handoff · Claude · 2026-12-23 (afternoon)

## Done (dev only: test-preview and ag/unified-table; main untouched)
- Drawer "Recent" page (public/table/recents.js), saved on device.
- Optional sign-in by emailed code or Continue with Google, recents follow the account (tools/account.src.mjs, public/table/account.js). Privacy page updated. Google app is in Testing: Publish it (Google Auth Platform > Audience) before outsiders can rely on it.
- Stats fix: drawer, openbox, homeask, homeadd events were being dropped.
- Drawer / deck access spec and review: docs/SPEC-drawer.md (review predates Recent and accounts).
- Google Play developer account fully verified; "Create app" is unlocked. No app created, no Android build yet.

- Daily featured deck (public/table/daily.js) + "Card of the Day" spread (also in the spread menu; picking it brings out today's deck). Hand picks go in PICKS. The day's card is saved and, once turned, named in the spread menu (no meaning there). Still open: the daily deck replaces the last deck on load. Checked headless; no phone QA.

- Drawer (Matthew 12-23, built to his mockup): tabs Today | Dice | Tarot | Oracle. Today: Daily pull (lit slot, black diamond back, soft aurora, "Draw your card"; after the pull card + name + line) beside Today's featured (deck slot, 3 fanned faces, name · year; one tap opens in hand, free spread); recents on the shelf below. "Unlocked today" from the mockup left out: nothing is locked. Guide rechecked headless 12-24 (flip/upright steps triggered in code; no phone QA).
- Hofämterspiel (48) is in on dev: scans came via Matthew's home connection, back made from its shields. Cloisters (52, Met CC0) is in too. Next: Visconti-Sforza (check facsimile source). Commons throttles the cloud IP; a home connection works.

## Next
0. 12-24 ~00:45: Matthew said push; main = dev. Sign-in is hidden on live (check at end of public/table/account.js). Drawer now: no shelf lines, tabs in the lip, tiles under Objects.
1. Android: android/ builds an unsigned bundle (app.divinary) via GitHub Actions onto the android-build branch. Next: upload key (repo is PUBLIC, never commit it), sign, then assetlinks.json on the live site. Not yet run on a phone.
2. Closed test: Matthew collects 15-20 Android testers (need 12+ opted in for 14 straight days).
3. Google sign-in works on dev (Matthew, 12-22). Email code still not verified end to end.
4. Verify divinary.app in Resend (show DNS records first; MAIL_FROM sets the sender).
5. Live push needs Matthew's OK; the privacy page must be live for the store listing.

## Open
- Daily limit: 10 cards a day (said in chat) or 10 a week per premium deck (spec)? Not answered.

## Watch out
- Email records are also in D1 (`emails:` / `preview-emails:` keys). Any expired-row cleanup must keep them. Not yet checked on the real dev site.
- Mixed decks are behind `?mix=1`, no phone QA (docs/SPEC-mixed-decks.md).

## Tested
tools/tests/*.mjs and deck-engine test pass; Recent and sign-in UI checked headless with a mocked API. No phone QA.
- 12-23 late: Haeckel 'Forms in Nature' (42) added; backs v3 for Courts/Cloisters/Haeckel, waiting on Matthew's look. Next deck: Visconti-Sforza (check scan source).
- 12-24: pushed live: lid preview slides right, brass tab indicator, true-scale featured/daily decks, spread pill fades in hand. Art download page removed (template: git show cfa1290:public/deck-fetch.html).
- 12-24 (night): added splendor-solis (22) and blake-job (22) on dev; backs await Matthew. Art zips in his upload; next: ghosts, roses, then Visconti/insects/birds/sky/Dore. Lenormand/Sibilla/Fuji/Edo/Fleurs/Bilibin/Atalanta too thin.
