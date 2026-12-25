import { getCardMeaning, ELEMENT_DESCRIPTIONS } from '../data/rws-meanings.js?v=59';

/**
 * Traditional Rider-Waite-Smith (1910 *Pictorial Key*) card reading structure helper.
 *
 * Builds the structured `/api/reading` request payload (`set: 'cards'`) with left-to-right
 * thirds mapping, proximity/apart detection, reversed flags, and spread position labels.
 */

let externalProvider = null;

export function setExternalReadingProvider(providerFn) {
  externalProvider = typeof providerFn === 'function' ? providerFn : null;
}

const POSITION_LENSES = {
  Focus: 'at the center of your attention right now',
  Past: 'shaping the roots and momentum that brought you here',
  Present: 'defining the living energy right in front of you',
  Future: 'showing where current momentum naturally leads',
  Crown: 'as your conscious aspiration and highest vantage point',
  Foundation: 'beneath the surface as the unseen root supporting everything',
  Heart: 'at the very core of the matter',
  Crossing: 'crossing directly across the heart as the immediate challenge or catalyst',
  Root: 'deep underground as the foundational origin of this chapter',
  'Near Future': 'entering your horizon in the coming phase',
  Self: 'reflecting your own inner posture and presence',
  Environment: 'mirroring the people, timing, and external conditions around you',
  'Hopes & Fears': 'revealing what you quietly hope for—or worry might unfold',
  Outcome: 'as the culminating trajectory if you walk this path consciously',
};

const RANK_MULTIPLES_LORE = {
  1: 'Multiple Aces signal a rare surge of fresh beginnings and raw elemental potential.',
  2: 'Repeated Twos highlight balance, partnership, and a meaningful choice between paths.',
  3: 'Repeated Threes point to active growth, creative synthesis, and early fruit taking form.',
  4: 'Repeated Fours emphasize foundations, rest, and anchoring stability before moving onward.',
  5: 'Repeated Fives mark a season of testing and friction that sharpens resilience and honesty.',
  6: 'Repeated Sixes reflect harmony, exchange, and gentle transition toward steadier ground.',
  7: 'Repeated Sevens invite patience, reflection, and strategic discernment before pushing harder.',
  8: 'Repeated Eights show focused momentum, dedication, and rapid movement through craft.',
  9: 'Repeated Nines indicate near-completion—refining wisdom just before a chapter closes.',
  10: 'Repeated Tens herald major culmination, completion, and the closing of a full cycle.',
};

function lowercaseFirst(str) {
  if (!str) return '';
  return str.charAt(0).toLowerCase() + str.slice(1);
}

function summarizeCardPhrase(entry) {
  const meaning = entry.meaning;
  const kws = entry.reversed ? meaning.keywordsRev : meaning.keywordsUp;
  const orientTag = entry.reversed ? ' (Reversed)' : '';
  const leadKw = kws && kws.length >= 2 ? `${kws[0].toLowerCase()} and ${kws[1].toLowerCase()}` : '';
  return {
    title: `${entry.card.name}${orientTag}`,
    leadKw,
    text: entry.reversed ? meaning.reversed : meaning.upright,
    advice: meaning.advice,
    keywords: kws || [],
  };
}

function analyzePatterns(revealedEntries) {
  const elements = { Fire: 0, Water: 0, Air: 0, Earth: 0 };
  const rankCounts = new Map();
  let majorCount = 0;
  let courtCount = 0;
  let reversedCount = 0;
  const jumpers = [];

  for (const e of revealedEntries) {
    if (e.card.arcana === 'major') majorCount += 1;
    if (e.card.court) courtCount += 1;
    if (e.reversed) reversedCount += 1;
    if (e.jumperOrigin) jumpers.push(e);

    const el = e.meaning && e.meaning.element;
    if (el && el in elements) {
      elements[el] += 1;
    }
    if (e.card.arcana === 'minor' && e.card.rank >= 1 && e.card.rank <= 10) {
      rankCounts.set(e.card.rank, (rankCounts.get(e.card.rank) || 0) + 1);
    }
  }

  const sortedEls = Object.entries(elements).sort((a, b) => b[1] - a[1]);
  const dominantEl = sortedEls[0] && sortedEls[0][1] > 0 ? sortedEls[0][0] : null;
  const secondEl = sortedEls[1] && sortedEls[1][1] > 0 ? sortedEls[1][0] : null;
  const missingEls = sortedEls.filter(([, count]) => count === 0).map(([name]) => name);

  const repeatedRanks = [];
  for (const [rank, count] of rankCounts.entries()) {
    if (count >= 2 && RANK_MULTIPLES_LORE[rank]) {
      repeatedRanks.push({ rank, count, note: RANK_MULTIPLES_LORE[rank] });
    }
  }

  return {
    total: revealedEntries.length,
    elements,
    dominantEl,
    secondEl,
    missingEls,
    majorCount,
    courtCount,
    reversedCount,
    jumpers,
    repeatedRanks,
  };
}

function buildSignals(patterns) {
  const signals = [];

  // 1. Arcana weight
  if (patterns.total === 1) {
    signals.push({
      label: patterns.majorCount === 1 ? 'Major Arcana' : 'Minor Arcana',
      text:
        patterns.majorCount === 1
          ? 'A Major Arcana draw elevates this moment into an archetypal turning point rather than passing noise.'
          : 'A Minor Arcana draw centers on everyday craft, choices, and practical agency within your hands.',
    });
  } else {
    const majorRatio = patterns.majorCount / patterns.total;
    if (majorRatio >= 0.45) {
      signals.push({
        label: `${patterns.majorCount} Major Arcana`,
        text: 'Strong Major Arcana presence signals a pivotal, fated chapter with deeper life themes unfolding beneath surface events.',
      });
    } else if (patterns.majorCount === 0) {
      signals.push({
        label: 'All Minor Arcana',
        text: 'With no Major Arcana present, the outcome is highly responsive to your daily choices, habits, and practical adjustments.',
      });
    } else {
      signals.push({
        label: `${patterns.majorCount} Major · ${patterns.total - patterns.majorCount} Minor`,
        text: 'A balanced mix of Major and Minor Arcana pairs larger life themes with clear, practical steps you can steer.',
      });
    }
  }

  // 2. Elemental balance
  if (patterns.dominantEl) {
    const domInfo = ELEMENT_DESCRIPTIONS[patterns.dominantEl];
    const missingNote =
      patterns.total >= 3 && patterns.missingEls.length > 0 && patterns.missingEls.length <= 2
        ? ` Notice the quiet absence of ${patterns.missingEls.join(' and ')}—inviting conscious attention there.`
        : '';
    signals.push({
      label: `${patterns.dominantEl} Dominant`,
      text: `${patterns.dominantEl} (${domInfo.suit}) leads the table, emphasizing ${domInfo.domain}.${missingNote}`,
    });
  }

  // 3. Jumpers
  if (patterns.jumpers.length > 0) {
    const names = patterns.jumpers.map((j) => j.card.name).join(', ');
    signals.push({
      label: patterns.jumpers.length === 1 ? '★ 1 Jumper' : `★ ${patterns.jumpers.length} Jumpers`,
      text: `${names} slipped out of the deck during shuffling—traditionally read as an emphatic message insisting on your attention.`,
    });
  }

  // 4. Reversals
  if (patterns.total >= 2 && patterns.reversedCount > 0) {
    const revRatio = patterns.reversedCount / patterns.total;
    signals.push({
      label: `${patterns.reversedCount} Reversed`,
      text:
        revRatio >= 0.5
          ? 'Many reversed cards turn the reading inward—pointing to internal work, delays, or blocked energy asking for gentle honesty before outward action.'
          : 'A measured touch of reversals highlights specific pockets of hesitation, inward reflection, or unfinished adjustments.',
    });
  }

  // 5. Court cards & traditional Waite number multiples
  if (patterns.courtCount >= 2) {
    signals.push({
      label: `${patterns.courtCount} Court Cards`,
      text: 'Multiple Court cards indicate that specific personalities, roles, or ways of showing up are central to how this unfolds.',
    });
  }
  for (const rep of patterns.repeatedRanks.slice(0, 2)) {
    signals.push({
      label: `${rep.count}× Rank ${rep.rank}`,
      text: rep.note,
    });
  }

  return signals;
}

function buildNarrativeSections(revealedEntries, spread, patterns, question) {
  const sections = [];
  const byLabel = new Map();
  for (const e of revealedEntries) {
    if (e.slotLabel) byLabel.set(e.slotLabel, e);
  }

  const questionPrefix = question
    ? `Holding your focus (“${question}”) against the traditional Rider-Waite-Smith lens: `
    : 'Read through the traditional Rider-Waite-Smith lens, ';

  // ---- SINGLE PULL ----
  if (revealedEntries.length === 1) {
    const p = summarizeCardPhrase(revealedEntries[0]);
    const elInfo = ELEMENT_DESCRIPTIONS[revealedEntries[0].meaning.element];
    sections.push({
      heading: 'Core Message',
      body: `${questionPrefix}${p.title} steps forward carrying the energy of ${p.leadKw}. ${p.text}`,
    });
    if (revealedEntries[0].meaning.imagery) {
      sections.push({
        heading: 'In the 1909 Symbolism',
        body: `${revealedEntries[0].meaning.imagery} Anchored in ${revealedEntries[0].meaning.element} (${elInfo ? elInfo.domain : 'traditional symbolism'}), this image asks you to notice what mirrors your present moment.`,
      });
    }
    return sections;
  }

  // ---- CELTIC CROSS ----
  if (spread && spread.id === 'celtic-cross' && byLabel.has('Heart')) {
    const heart = byLabel.get('Heart');
    const crossing = byLabel.get('Crossing');
    const root = byLabel.get('Root');
    const past = byLabel.get('Past');
    const crown = byLabel.get('Crown');
    const nearFuture = byLabel.get('Near Future');
    const self = byLabel.get('Self');
    const env = byLabel.get('Environment');
    const hopes = byLabel.get('Hopes & Fears');
    const outcome = byLabel.get('Outcome');

    const hP = summarizeCardPhrase(heart);
    let crossText = `${questionPrefix}at the center of the Cross sits ${hP.title} (${hP.leadKw}). ${hP.text}`;
    if (crossing) {
      const cP = summarizeCardPhrase(crossing);
      crossText += ` Crossing directly over it is ${cP.title}, introducing ${cP.leadKw} as the active catalyst you must navigate.`;
    }
    sections.push({ heading: 'The Heart & Crossing', body: crossText });

    const arcParts = [];
    if (root) {
      const rP = summarizeCardPhrase(root);
      arcParts.push(`Deep beneath the situation, ${rP.title} roots the reading in ${rP.leadKw}`);
    }
    if (past) {
      const paP = summarizeCardPhrase(past);
      arcParts.push(`recent momentum from ${paP.title} (${paP.leadKw}) is beginning to recede`);
    }
    if (crown) {
      const crP = summarizeCardPhrase(crown);
      arcParts.push(`your conscious aim reaches toward ${crP.title} (${crP.leadKw})`);
    }
    if (nearFuture) {
      const nfP = summarizeCardPhrase(nearFuture);
      arcParts.push(`just ahead on the horizon, ${nfP.title} brings ${nfP.leadKw}`);
    }
    if (arcParts.length > 0) {
      sections.push({
        heading: 'Roots, Passing & Rising Arc',
        body: `${arcParts.join('; ')}.`,
      });
    }

    const staffParts = [];
    if (self) {
      const sP = summarizeCardPhrase(self);
      staffParts.push(`You meet this chapter through ${sP.title} (${sP.leadKw})`);
    }
    if (env) {
      const eP = summarizeCardPhrase(env);
      staffParts.push(`while the surrounding environment reflects ${eP.title} (${eP.leadKw})`);
    }
    if (hopes) {
      const hfP = summarizeCardPhrase(hopes);
      staffParts.push(`with ${hfP.title} stirring beneath your hopes and fears`);
    }
    if (outcome) {
      const oP = summarizeCardPhrase(outcome);
      staffParts.push(`culminating in ${oP.title} as the Outcome: ${lowercaseFirst(oP.text)}`);
    }
    if (staffParts.length > 0) {
      sections.push({
        heading: 'The Staff & Culmination',
        body: `${staffParts.join(', ')}.`,
      });
    }
    return sections;
  }

  // ---- FIVE-CARD CROSS ----
  if (spread && spread.id === 'five-cross' && byLabel.has('Present')) {
    const present = byLabel.get('Present');
    const past = byLabel.get('Past');
    const future = byLabel.get('Future');
    const crown = byLabel.get('Crown');
    const foundation = byLabel.get('Foundation');

    const prP = summarizeCardPhrase(present);
    let horiz = `${questionPrefix}${prP.title} anchors the Present in ${prP.leadKw}. ${prP.text}`;
    if (past && future) {
      const paP = summarizeCardPhrase(past);
      const fP = summarizeCardPhrase(future);
      horiz += ` This bridges what grew out of ${paP.title} (${paP.leadKw}) toward ${fP.title} (${fP.leadKw}) ahead.`;
    }
    sections.push({ heading: 'Present & Timeline', body: horiz });

    if (foundation || crown) {
      const vert = [];
      if (foundation) {
        const fdP = summarizeCardPhrase(foundation);
        vert.push(`Below the surface, ${fdP.title} forms your unseen foundation (${fdP.leadKw})`);
      }
      if (crown) {
        const crP = summarizeCardPhrase(crown);
        vert.push(`overhead, ${crP.title} illuminates your highest aim (${crP.leadKw})`);
      }
      sections.push({
        heading: 'Foundation & Crown',
        body: `${vert.join('; ')}. Aligning inner roots with conscious intent unlocks the clearest path through the cross.`,
      });
    }
    return sections;
  }

  // ---- THREE-CARD SPREAD ----
  if (spread && spread.id === 'three-card' && revealedEntries.length >= 2) {
    const first = summarizeCardPhrase(revealedEntries[0]);
    const second = summarizeCardPhrase(revealedEntries[1]);
    const third = revealedEntries[2] ? summarizeCardPhrase(revealedEntries[2]) : null;

    let arc = `${questionPrefix}this spread traces a clear movement from ${first.title} (${first.leadKw}) into ${second.title} right now (${second.leadKw}).`;
    if (third) {
      arc += ` Carried forward consciously, that current opens directly into ${third.title}—bringing ${third.leadKw}.`;
    }
    sections.push({ heading: 'The Three-Card Arc', body: arc });

    sections.push({
      heading: 'How the Present Connects',
      body: `${second.text} ${third ? `Look toward ${third.title}: ${lowercaseFirst(third.text)}` : ''}`.trim(),
    });
    return sections;
  }

  // ---- FREE TABLE (OR PARTIAL SPREAD) ----
  const first = summarizeCardPhrase(revealedEntries[0]);
  const last = summarizeCardPhrase(revealedEntries[revealedEntries.length - 1]);
  const middle = revealedEntries.slice(1, -1).map((e) => summarizeCardPhrase(e));

  const domInfo = patterns.dominantEl ? ELEMENT_DESCRIPTIONS[patterns.dominantEl] : null;
  let opening = `${questionPrefix}the ${revealedEntries.length} cards laid across your velvet table weave a clear story led by ${
    domInfo ? `${patterns.dominantEl} (${domInfo.short.toLowerCase()})` : 'balanced elemental energies'
  }. The table opens with ${first.title} (${first.leadKw})`;
  if (middle.length > 0) {
    const midNames = middle.map((m) => m.title).join(', ');
    opening += `, moves through ${midNames}`;
  }
  opening += `, and resolves toward ${last.title} (${last.leadKw}).`;
  sections.push({ heading: 'Reading the Table', body: opening });

  sections.push({
    heading: 'Key Synthesis',
    body: `${first.text} As the layout closes on ${last.title}, the traditional message shifts toward ${last.leadKw}: ${lowercaseFirst(last.text)}`,
  });

  return sections;
}

function buildClosingGuidance(revealedEntries, spread, patterns) {
  // Choose the most decisive card for closing counsel: Outcome -> Future -> Focus -> last card
  let anchor = revealedEntries[revealedEntries.length - 1];
  if (spread && spread.slots && spread.slots.length > 0) {
    const priority = ['Outcome', 'Future', 'Focus', 'Present', 'Heart'];
    for (const label of priority) {
      const found = revealedEntries.find((e) => e.slotLabel === label);
      if (found) {
        anchor = found;
        break;
      }
    }
  }
  const primaryAdvice = anchor && anchor.meaning ? anchor.meaning.advice : '';
  const missingTip =
    patterns.total >= 3 && patterns.missingEls.length === 1
      ? ` Because ${patterns.missingEls[0]} is absent from the spread, bring a deliberate touch of ${ELEMENT_DESCRIPTIONS[patterns.missingEls[0]].domain} to round out your approach.`
      : '';
  return `${primaryAdvice}${missingTip}`.trim();
}

/**
 * Generates a structured Rider-Waite-Smith reading for the current table or spread.
 */
export async function generateTarotReading({ entries = [], spread = null, question = '' } = {}) {
  const cleanQuestion = String(question || '').trim();
  const enriched = entries.map((e, i) => ({
    ...e,
    orderIndex: i,
    meaning: getCardMeaning(e.card),
  }));

  const revealed = enriched.filter((e) => e.faceUp && e.meaning);
  const hiddenCount = enriched.length - revealed.length;

  const spreadName =
    spread && spread.slots && spread.slots.length > 0 ? spread.name : 'Free Table Reading';
  const totalSlots = spread && spread.slots ? spread.slots.length : 0;
  const isFullSpread = totalSlots > 0 && enriched.length >= totalSlots;

  if (revealed.length === 0) {
    return {
      source: 'rws-traditional',
      spreadName,
      isFullSpread,
      question: cleanQuestion,
      totalCards: enriched.length,
      revealedCount: 0,
      hiddenCount,
      headline:
        enriched.length === 0
          ? 'No cards on the table yet'
          : `${enriched.length} ${enriched.length === 1 ? 'card rests' : 'cards rest'} face-down`,
      sections: [],
      signals: [],
      guidance: '',
      cardNotes: [],
    };
  }

  // Optional future external AI provider hook
  if (externalProvider) {
    try {
      const custom = await externalProvider({
        entries: revealed,
        spread,
        question: cleanQuestion,
        hiddenCount,
      });
      if (custom) return custom;
    } catch (err) {
      console.warn('External reading provider failed; falling back to local RWS synthesis:', err);
    }
  }

  const patterns = analyzePatterns(revealed);
  const signals = buildSignals(patterns);
  const sections = buildNarrativeSections(revealed, spread, patterns, cleanQuestion);
  const guidance = buildClosingGuidance(revealed, spread, patterns);

  const cardNotes = revealed.map((e, idx) => {
    const p = summarizeCardPhrase(e);
    const posLabel = e.slotLabel || (revealed.length === 1 ? 'Drawn Card' : `Card ${idx + 1}`);
    const lens = e.slotLabel && POSITION_LENSES[e.slotLabel] ? POSITION_LENSES[e.slotLabel] : null;
    return {
      cardId: e.card.id,
      name: e.card.name,
      shortLabel: e.card.shortLabel,
      arcana: e.card.arcana,
      element: e.meaning.element,
      position: posLabel,
      reversed: e.reversed,
      jumperOrigin: Boolean(e.jumperOrigin),
      keywords: p.keywords,
      summary: lens
        ? `Appearing ${lens}, ${p.title} emphasizes ${p.leadKw}. ${p.text}`
        : p.text,
      advice: p.advice,
    };
  });

  const leadEl = patterns.dominantEl ? `${patterns.dominantEl}-led ` : '';
  const headline =
    revealed.length === 1
      ? `${revealed[0].card.name}${revealed[0].reversed ? ' · Reversed' : ' · Upright'}`
      : `${leadEl}${spreadName} (${revealed.length} ${revealed.length === 1 ? 'card' : 'cards'})`;

  return {
    source: 'rws-traditional',
    spreadName,
    isFullSpread,
    question: cleanQuestion,
    totalCards: enriched.length,
    revealedCount: revealed.length,
    hiddenCount,
    headline,
    sections,
    signals,
    guidance,
    cardNotes,
  };
}

export const READING_FRAMES = [
  ['Past', 'Present', 'Future'],
  ['Field', 'Advice', 'Outcome'],
  ['Mind', 'Body', 'Spirit'],
  ['General'],
];
export const GENERAL_READING_FRAME = 3;

const NEAR_CARD_DIST = 2.55;
const APART_CARD_DIST = 3.6;

// entry.deckName is set only when cards from more than one deck are on the table
function cardName(entry) {
  return entry.deckName ? `${entry.card.name} [${entry.deckName}]` : entry.card.name;
}

function formatCardPlain(entry) {
  return `${cardName(entry)}${entry.reversed ? ' (reversed)' : ''}`;
}

function formatCardLineName(entry) {
  return `${cardName(entry)} (${entry.reversed ? 'reversed' : 'upright'})`;
}

/**
 * Builds the `/api/reading` POST payload for cards (`set: 'cards'`), matching
 * `SPEC-onboarding-and-readings.md` Part 2:
 * - Free table: left-to-right thirds mapped to the chosen lens columns (`frame`),
 *   noting nearby cards and cards standing apart.
 * - Active traditional spread: position names replace thirds & lens columns.
 */
export function buildCardReadingRequest({
  entries = [],
  spread = null,
  frameIndex = GENERAL_READING_FRAME,
  question = '',
  deckId = 'rws-1909',
  pass = '',
} = {}) {
  const revealed = entries.filter((e) => e && e.card && e.faceUp);
  const cleanQ = String(question || '').trim().slice(0, 200);
  const deck = !deckId || deckId === 'rws-1909' ? 'rws' : String(deckId).slice(0, 40);
  const isSpread = Boolean(
    spread && spread.id && spread.id !== 'free' && Array.isArray(spread.slots) && spread.slots.length > 0
  );

  // Pairwise spatial proximity (cards close together read together; distant card noted as "apart")
  const proximity = new Map();
  for (let i = 0; i < revealed.length; i++) {
    const a = revealed[i];
    const ax = Number.isFinite(a.x) ? a.x : 0;
    const ay = Number.isFinite(a.y) ? a.y : 0;
    const nearNames = [];
    let minDist = Infinity;
    for (let j = 0; j < revealed.length; j++) {
      if (i === j) continue;
      const b = revealed[j];
      const bx = Number.isFinite(b.x) ? b.x : 0;
      const by = Number.isFinite(b.y) ? b.y : 0;
      const d = Math.hypot(ax - bx, ay - by);
      if (d < minDist) minDist = d;
      if (d < NEAR_CARD_DIST) {
        nearNames.push(cardName(b));
      }
    }
    proximity.set(a, {
      nearNames,
      apart: revealed.length >= 2 && minDist >= APART_CARD_DIST,
    });
  }

  let frame;
  let sections = [];
  let lines = [];

  if (isSpread) {
    const ordered = [...revealed].sort((a, b) => {
      const sa = Number.isInteger(a.slotIndex) && a.slotIndex >= 0 ? a.slotIndex : 999;
      const sb = Number.isInteger(b.slotIndex) && b.slotIndex >= 0 ? b.slotIndex : 999;
      if (sa !== sb) return sa - sb;
      return (a.x || 0) - (b.x || 0);
    });

    frame = spread.slots.map((s) => s.label);
    sections = ordered.map((e, idx) => ({
      id: `c${idx}`,
      title: e.slotLabel || 'Beside the spread',
      plain: formatCardPlain(e),
    }));

    lines = ordered.map((e, idx) => {
      const pos = e.slotLabel || 'beside the spread';
      const jump = e.jumperOrigin ? ', jumper' : '';
      return `- ${formatCardLineName(e)} — position: ${pos}${jump}`;
    });
  } else if (frameIndex === GENERAL_READING_FRAME || !READING_FRAMES[frameIndex]) {
    frame = [...READING_FRAMES[GENERAL_READING_FRAME]];
    const ordered = revealed.map((e, i) => [e, e.card.drawnAt || i]).sort((a, b) => a[1] - b[1]).map(([e]) => e);
    sections = ordered.length ? [{
      id: 'c0',
      title: 'General',
      plain: ordered.map(formatCardPlain).join(', '),
    }] : [];
    lines = ordered.map(e => {
      const prox = proximity.get(e);
      const note = prox.nearNames.length ? `, near ${prox.nearNames.join(' and ')}` : prox.apart ? ', apart' : '';
      const jump = e.jumperOrigin ? ', jumper' : '';
      return `- ${formatCardLineName(e)}${note}${jump}`;
    });
  } else {
    frame = [...READING_FRAMES[frameIndex]];
    // Cards aren't dice: a card's place in the lens comes from when it was drawn, not from where it was put down.
    const ordered = revealed.map((e, i) => [e, e.card.drawnAt || i])
      .sort((a, b) => a[1] - b[1]).map(([e]) => e);
    const n = ordered.length;
    const cols = [[], [], []];
    for (const [i, e] of ordered.entries()) {
      // One card speaks to the middle of the lens; more than three share the positions evenly, in order.
      const col = n === 1 ? 1 : n <= 3 ? i : Math.floor(i * 3 / n);
      cols[col].push(e);

      const prox = proximity.get(e) || { nearNames: [], apart: false };
      const proxNote = prox.nearNames.length
        ? `, near ${prox.nearNames.join(' and ')}`
        : prox.apart
          ? ', apart'
          : '';
      const jump = e.jumperOrigin ? ', jumper' : '';
      lines.push(`${i + 1}. ${formatCardLineName(e)} — ${frame[col]}${proxNote}${jump}`);
    }

    sections = cols
      .map((colEntries, colIdx) =>
        colEntries.length
          ? {
              id: `c${colIdx}`,
              title: frame[colIdx],
              plain: colEntries.map(formatCardPlain).join(', '),
            }
          : null
      )
      .filter(Boolean);
  }

  // Oracle decks are not tarot: send each card's own meaning, so the reader never measures them against tarot
  const own = revealed.some((e) => e.card.arcana !== 'major' && e.card.arcana !== 'minor');
  const clip = (t, n) => {
    const full = String(t || '').replace(/\s+/g, ' ').trim();
    if (full.length <= n) return full;
    // end on a whole sentence where there is one, else on a whole word
    const cut = full.slice(0, n), stop = cut.lastIndexOf('. ');
    return stop > n * 0.4 ? cut.slice(0, stop + 1) : `${cut.slice(0, cut.lastIndexOf(' '))}…`;
  };
  const notes = own
    ? revealed.map((e) => {
        const m = e.card.meaning || {};
        const said = clip((e.reversed ? m.reversed : m.upright) || m.upright, 200);
        const about = clip(m.context, revealed.length > 5 ? 160 : 320);
        return said || about ? `- ${cardName(e)}: ${[about, said].filter(Boolean).join(' Meaning here: ')}` : '';
      }).filter(Boolean)
    : [];

  const header = isSpread
    ? `Cards drawn (${spread.name} spread):`
    : frame.length === 1
      ? 'Cards on the table in the order they were drawn (general reading; no assigned positions):'
      : 'Cards in the order they were drawn, with the position each one speaks to:';
  const mixed = revealed.some((e) => e.deckName)
    ? 'These cards come from more than one deck; each is tagged with its deck in [brackets]. This replaces the single-deck note above: read each card in its own deck\'s tradition, name the deck when it matters, and weave them into one message.\n'
    : '';
  const castText = mixed + (lines.length ? `${header}\n${lines.join('\n')}` : header) + (notes.length ? `\n\nWhat each card is, from its own deck:\n${notes.join('\n')}` : '');

  const payload = {
    set: 'cards',
    deck,
    q: cleanQ,
    frame,
    castText,
    sections,
  };
  if (own) {
    payload.own = true;
    payload.deckName = clip(revealed[0].manifest?.name, 60);
  }
  if (pass) payload.pass = String(pass).slice(0, 254);

  return {
    payload,
    isSpread,
    title: isSpread ? spread.name : frame.join(' · '),
    revealedCount: revealed.length,
  };
}
