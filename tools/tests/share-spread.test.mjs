// Run from repo root: node tools/tests/share-spread.test.mjs
import fs from 'node:fs';
import { rightsLimit, creditLine, wrapText, layoutCards } from '../../public/cards/share-spread.js';
import { SPREADS } from '../../public/cards/data/spreads.js';
const assert = (v, m) => { if (!v) throw Error(m); };

// Rights: only decks whose own notes hold sharing back lose their art
const root = new URL('../../public/cards/decks/', import.meta.url);
const limited = [];
for (const id of fs.readdirSync(root)) {
  const m = JSON.parse(fs.readFileSync(new URL(`${id}/manifest.json`, root)));
  if (rightsLimit(m)) limited.push(id);
  assert(creditLine(m), `${id} has a credit line`);
}
assert(limited.sort().join() === 'game-of-hope-1799,minchiate-baragioli', `limited decks: ${limited}`);
assert(rightsLimit({ artworkLicense: 'CC BY-NC 4.0, non-commercial' }), 'non-commercial scans stay out');
assert(creditLine({ creator: 'Engraved by Sidney Hall', about: { byline: 'London · 1824' } }) === 'Engraved by Sidney Hall · London · 1824', 'maker is added when the byline has none');

// Text
const measure = (t) => t.length * 10;
assert(wrapText('Lady Chiyo and the Broken Water Bucket', 180, 3, measure).length === 3, 'long names wrap');
const cut = wrapText('one two three four five six seven', 100, 2, measure);
assert(cut.length === 2 && cut[1].endsWith('…') && cut.every((l) => measure(l) <= 100), 'too-long text ends in an ellipsis and fits');

// Layout: everything inside, own shape kept, nothing on top of anything else but the crossing card
const area = { x: 56, y: 110, w: 968, h: 1020 }, caption = () => 70;
const spreadCards = (id, aspects) => SPREADS.find((s) => s.id === id).slots.map((slot, i) => ({ slot, aspect: aspects[i % aspects.length], side: id === 'celtic-cross' && slot.x > 2 }));
const cases = {
  one: [{ aspect: .58 }], three: spreadCards('three-card', [.58]), cross: spreadCards('five-cross', [.58, 1.48, 1]),
  celtic: spreadCards('celtic-cross', [.58]), 'celtic, wide': spreadCards('celtic-cross', [1.48]), 'celtic, mixed': spreadCards('celtic-cross', [.49, 1.48, 1]),
  'spread and extras': [...spreadCards('three-card', [.58]), { aspect: 1 }, { aspect: 1.48 }], free: Array.from({ length: 7 }, (_, i) => ({ aspect: [.5, 1, 1.48][i % 3] })), many: Array.from({ length: 78 }, () => ({ aspect: .58 })),
};
for (const [name, cards] of Object.entries(cases)) {
  const many = cards.length > 20;
  const out = layoutCards(cards, area, { capMin: many ? 0 : 182, caption: many ? () => 0 : caption, gap: many ? 14 : 24 });
  assert(out.length === cards.length, `${name}: every card is placed`);
  const boxes = out.map((p) => { const turned = Math.abs(Math.sin(p.card.slot?.rot || 0)) > .7; return { p, w: turned ? p.h : p.w, h: turned ? p.w : p.h }; });
  for (const { p, w, h } of boxes) {
    assert(Math.abs(p.w / p.h - p.card.aspect) < 1e-6, `${name}: keeps its shape`);
    assert(p.x - w / 2 >= area.x - 1 && p.x + w / 2 <= area.x + area.w + 1 && p.y - h / 2 >= area.y - 1 && p.y + h / 2 <= area.y + area.h + 1, `${name}: inside the picture`);
  }
  let crossings = 0;
  boxes.forEach((a, i) => boxes.slice(i + 1).forEach((b) => {
    if (Math.abs(a.p.x - b.p.x) < (a.w + b.w) / 2 - 1 && Math.abs(a.p.y - b.p.y) < (a.h + b.h) / 2 - 1) crossings++;
  }));
  assert(crossings === (name.startsWith('celtic') ? 1 : 0), `${name}: ${crossings} overlaps`);
}
console.log('share-spread ok');
