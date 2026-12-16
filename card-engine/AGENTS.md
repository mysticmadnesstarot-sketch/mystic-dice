# Card engine development instructions

This is Mystic Madness Tarot Co.'s experimental virtual tarot/oracle card engine, separate from the existing Mystic Dice product. Develop exclusively on branch `card-engine`. Never push or merge into main or test-preview, deploy to production, change the live dice app's navigation, or expose credentials. Work under public/cards-prototype/ for the isolated static browser prototype and card-engine/ for documentation. Read ROADMAP.md and HANDOFF.md before changes. Preserve existing repository instructions.

Our differentiator: digitize the physical ritual, not just the result. Design original interactions, not a replica of any existing app. Keep the card interaction engine reusable independently of any individual deck. Use the existing project conventions where applicable, minimize dependencies, and document new ones.

Prototype without AI, paid APIs, signup, checkout, affiliate links, or backend work. Local testing first. No art without documented rights: use original temporary placeholder art initially, or verified public-domain scans of the original historical Rider–Waite–Smith deck; do not use modern recolorings/restorations or proprietary decks. Record asset provenance, license and source for every bundled image.

At each completed milestone: run appropriate tests, record exact results and outstanding issues in HANDOFF.md, commit the milestone on card-engine and push only that branch. Never force push. Do not write secrets to files or logs. If browser/device testing isn't possible, say so. The owner should be able to switch between Antigravity, ChatGPT, and Claude without losing context.
