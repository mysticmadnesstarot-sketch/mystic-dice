# Handoff (latest only)

**ChatGPT, Dec 19: mobile touch shuffle jumper tuning**
- Touch only: real speed floor, three recent reversals, 220ms sustained vigorous movement, lower stochastic jumper rate/pair chance and longer cooldown. Ordinary gentle shuffle and live animation unchanged. Desktop, explicit Agitate, accelerometer and onboarding fallback unchanged.
- Fixed stale previous movement being counted twice in two-thumb events and old accumulated travel seeding inflated touch speed when picking up the deck.
- Cache bumped gesture-controller to v81 and app to v148. Engine tests: 15/15 passed locally in Node (test-copy query suffix removed for module resolution); two new regression cases. Actual phone feel not yet tested.
- Matthew: hard-refresh test-preview and try gentle then deliberate fast touch shuffling. Tune further if needed.
- Prior Etteilla: all 234 meanings and deck histories complete, generated library 8 decks / 512 cards / 521 sitemap URLs. Claude: sample-check content, test preview and implement vintage email gate as tracked in TASKS.md.
- No production push, no server changes.
