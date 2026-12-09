# Mystic Divination Dice

A digital casting box for the Mystic Divination Dice by Mystic Madness Tarot Co.

Press and hold in the box to gather the dice, swirl to wind them up, and let go to cast. The reading follows the casting box guide: center circle, groupings, left/center/right, upper and lower.

Static site: `index.html`, `assets.js` (dice art and emblem), icons and `manifest.webmanifest` for Add to Home Screen. No build step.

## Layout
- `public/` is the site Netlify serves. `netlify/functions/reading.mjs` writes readings.
- The reading guide and meaning library live only in the function, never in `public/`.
- AI readings: `ANTHROPIC_API_KEY` in Netlify. Daily AI readings per visitor: `AI_READINGS_PER_DAY` (default 3). Past that, or if the AI is unavailable, the library writes the reading.
