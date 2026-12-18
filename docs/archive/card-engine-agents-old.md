# Card engine development instructions

This is Mystic Madness Tarot Co.'s virtual tarot/oracle card engine. It now lives alongside the Mystic Dice product as a sibling: same site header, same reading ritual, same reading service. Read ROADMAP.md, HANDOFF.md and SPEC-onboarding-and-readings.md before changes. Preserve existing repository instructions.

Branches and deploys
- Develop on `test-preview` (the dev site). Pull before you start; add on top of what's there.
- Never force-push any branch.
- Never push or merge to `main` (live) unless Matthew explicitly says "push".
- The cards may share the dice site's header and navigation (the Tarot Cards tab). Don't otherwise change the dice app's behavior without Matthew's go-ahead.

Code
- Card code lives under public/cards-prototype/ (moving to public/cards/ per the spec); docs under card-engine/.
- Keep the card interaction engine reusable independently of any individual deck. Use existing project conventions, minimize dependencies, and document new ones.
- Our differentiator: digitize the physical ritual, not just the result. Design original interactions, not a replica of any existing app.

Readings
- Deep readings go through the shared `/api/reading` service (same as the dice), with the shared daily limit. Claude maintains that service; the card side sends requests per the spec.
- Nothing in the UI may say "AI" unless it came from `/api/reading`. Free card meanings are labeled "Meaning".
- No signup, checkout or affiliate links yet. Never write secrets or API keys to files or logs; keys live only in Cloudflare secrets.

Art
- No art without documented rights: original art, Mystic Madness's own decks, or verified public-domain scans of the original historical Rider–Waite–Smith deck. No modern recolorings/restorations or proprietary decks. Record provenance, license and source for every bundled image.

Handoff
- At the end of a work session (not after every commit): run appropriate tests and record exact results and outstanding issues in HANDOFF.md. If browser/device testing isn't possible, say so. The owner should be able to switch between Antigravity, ChatGPT and Claude without losing context.
