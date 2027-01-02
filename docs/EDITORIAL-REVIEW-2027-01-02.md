# Divinary editorial review — January 2, 2027

This development pass aligns the system, bird, AI interpretation and astrology voices; see [VOICE.md](VOICE.md). It deliberately leaves pricing, entitlements, branding tagline and production deployment unchanged.

Implemented: shared reading philosophy and care-only reply handling; daily AI allowance copy with the reset shown in the reader’s time zone; clear chart consent and privacy disclosures; membership and photo wording; journal storage feedback; daily astrology language. Android store-app purchase restrictions are preserved.

Validation: 30 of 32 automated Node test files passed. The deck-data and drawer-preview checks require artwork not present in the text-only staging environment. Reading tests use mocked provider responses.

Remaining: review the full historical deck corpus and original deck guides in their cultural context; review the Magician wording in both original editions (staged but not included in this commit); sample real provider readings across supported tools and settings; check the UI and ritual flows on actual devices. Internal coordination documents were not changed in the repository.

