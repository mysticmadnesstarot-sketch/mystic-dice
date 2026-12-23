Divinary | Tool Drawer & Deck Access

Objective

Evolve the existing wooden tool drawer into a scalable, intuitive system for accessing, discovering, and purchasing divination tools while preserving the existing visual identity and immersive tabletop experience.

The broader objective is to get Divinary to a point where it can grow organically without requiring constant development or manual intervention.

1. Drawer Navigation

Maintain the existing wooden drawer motif, but introduce two axes of navigation:

* Horizontal scrolling: Navigate between tool categories.
* Vertical scrolling: Browse the tools within the selected category.

The initial category arrangement, from left to right, should be:

Other Divination | Recent | Tarot | Oracle

Recent is the default category when opening the drawer. Other Divination is immediately to its left, while Tarot and Oracle are to its right.

Do not separate contemporary and historical tarot into individual navigation categories yet. The current catalog does not warrant that separation. Historical tarot should instead be represented through catalog metadata, allowing for future filtering and collections.

2. Recent Tools

Recent should act as a dynamically personalized toolbox rather than a manually curated collection.

* Automatically populate it with recently used tools.
* Order tools by recency.
* As new tools are used, older tools can fall out of the collection.
* Preserve the most recently used tool from each practiced divination system so that one type of tool cannot completely displace another.
* Do not create rigid, permanently reserved slots for individual tool types.
* Multiple dice boxes, tarot decks, or oracle decks can appear simultaneously.
* Do not force unfamiliar divination systems into a user’s Recents.
* Provide a curated selection of free tools for new users without usage history.

For example, if someone uses a dice box and subsequently uses 50 tarot decks, their most recently used dice box should remain accessible in Recents.

3. Daily Featured Tool

Reserve a dedicated position at the top of Recent for the daily featured deck or divination tool.

* Visually distinguish the featured tool from ordinary Recents.
* Clearly communicate its temporary availability using language such as “Unlocked for today.”
* Avoid countdown timers and unnecessary urgency.
* Include an opportunity to permanently purchase the featured tool.
* Consider purchase language such as “Keep this deck.”

The preferred implementation is an automated, globally shared daily rotation with an administrative override for promotions, new releases, and collaborations.

The current preference is for featured decks to be temporarily fully unlocked for the day, including multi-deck compatibility.

4. Weekly Premium Deck Trials

Every premium tarot or oracle deck should offer a recurring allowance of 10 free card draws per week, per deck.

Trial rules

* Allowances are independent for each premium deck.
* Users can explore every premium deck in the catalog every week.
* Allowances automatically replenish weekly.
* Trial decks can only be used individually.
* Trial decks cannot participate in grouped or multi-deck readings.
* Purchasing a deck removes its draw restriction and enables multi-deck compatibility.
* Shuffling, cutting, browsing cards, and rearranging previously drawn cards should not consume the allowance.
* Drawing a new card consumes one available draw.
* Exhausting the allowance should not erase or disrupt an existing spread.

The 10-card allowance was chosen because it accommodates an entire Celtic Cross reading while maintaining meaningful value in permanent ownership.

Make the allowance configurable rather than hard-coded.

Prefer user-facing language such as “10 free draws each week” rather than framing access as a traditional expiring free trial.

5. Access States

Support the following tool access states:

State	Usage	Multi-deck compatible
Free	Unlimited	Yes
Owned	Unlimited	Yes
Daily featured	Temporarily unlimited	Yes
Premium, allowance available	10 draws per week	No
Premium, allowance exhausted	Existing spread remains accessible	No

Access restrictions should be communicated clearly without making the drawer feel like a storefront filled with disruptive purchase prompts.

Ownership should feel like incorporating a tool into one’s personal practice rather than merely unlocking digital artwork.

6. Future Catalog and Library

The drawer should serve as both a personal toolbox and lightweight catalog for now.

Eventually, when the catalog becomes sufficiently large, introduce a dedicated library outside the reading experience where users can:

* Browse and search the full catalog.
* Discover independent artists.
* Explore historical collections.
* Filter by tool type, style, creator, and availability.
* Purchase virtual decks.
* Discover corresponding physical products.

Do not build the standalone library yet. Establish the underlying catalog and ownership architecture so it can be introduced later without restructuring the drawer.

7. Implementation Priorities

1. Review the existing drawer implementation and interaction model.
2. Implement horizontal category navigation and independent vertical scrolling.
3. Implement persistent, diversity-aware Recents.
4. Establish catalog metadata and access states.
5. Implement automated daily featured rotation.
6. Implement recurring weekly deck allowances and multi-deck restrictions.
7. Prepare ownership persistence and purchasing integration.
8. Add basic analytics to evaluate discovery, engagement, trial usage, and eventual conversion.

8. Outstanding Decisions

The following details remain open and should not be treated as finalized:

* Maximum number of tools displayed in Recents.
* Exact weekly reset day and timezone.
* Equivalent trial mechanics for dice and non-card divination tools.
* Detailed purchase flow and payment infrastructure.
* Featured rotation timezone and eligibility rules.
* Guest versus authenticated user persistence.
* Handling active readings when temporary access expires.

Use the existing application architecture where possible. Avoid unnecessary redesigns, preserve established gestures, and ensure that drawer navigation does not conflict with existing card and dice interactions.

Before implementing, review the current codebase and applicable project instructions, identify what can be reused, and flag any architectural considerations.

Guiding principle: The drawer is the user’s toolbox. The eventual library is where they expand it. Build the foundation now without prematurely building the entire marketplace.

---

## Claude review, 2026-12-22 (nothing built yet)

Reuse: drawer paging and swipe (public/table/drawer.js, planDrawerPages), tool catalog (public/table/tools.js: add category, access, source metadata), tap preview and drag to place, table persistence pattern in cards/app.js, mmTrack for analytics, D1/KV for a featured override.

Flags:
1. All current decks are free. AGENTS.md rule 5: never take that away. "Premium" can only mean decks released from now on, unless Matthew says otherwise.
2. Vertical scrolling clashes with drag-down-to-place and swipe-up-to-close. Proposal: press and hold to drag a tool out; close from the handle or bottom lip.
3. No accounts. Browser storage can be cleared, so purchases need a restore method (e.g. email code) before anything is sold.
4. A packaged Android app (and iOS later) has its own billing rules for digital goods. Check before choosing a payment provider.
5. Draw counting: Draw, drag out, flick from hand, fan pick and shuffle jumpers all lay new cards. Count in one place (DeckModel). Jumpers and redraw after Gather need a rule.
6. Client-side limits and public art files can be bypassed; decide if that is acceptable.
7. Multi-deck is still behind ?mix=1.
8. Tutorial, put-away page jump and drawer tests depend on the current page layout.
9. Tiles need a category (Oracle or Other Divination). Lenormand assumed Oracle.

Suggested order: priorities 1-4 with everything free, then 5. Hold 6-7 until new premium decks and the purchase method are decided.
