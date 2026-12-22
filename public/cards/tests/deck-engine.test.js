import { DeckGestureController } from '../input/gesture-controller.js';
import { createPlaceholderTarotDeck } from '../data/deck-tarot-78.js';
import { getCardMeaning } from '../data/rws-meanings.js';
import { getSpreadById } from '../data/spreads.js';
import { DeckModel, CARD_ZONES, fisherYatesShuffle } from '../engine/deck-model.js';
import { DeckPhysicsSim } from '../engine/physics-sim.js';
import { buildCardReadingRequest } from '../engine/tarot-reader.js';

function assert(cond, msg) {
  if (!cond) throw new Error(msg || 'Assertion failed');
}

function makeSeededRng(seed = 123456789) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(1664525, s) + 1013904223) >>> 0;
    return s / 0x100000000;
  };
}

export function runDeckEngineTests() {
  const results = [];
  const test = (name, fn) => {
    try {
      fn();
      results.push({ name, passed: true });
    } catch (err) {
      results.push({ name, passed: false, error: err.message });
    }
  };

  test('78-card placeholder deck has 78 stable unique IDs (22 Major + 56 Minor)', () => {
    const manifest = createPlaceholderTarotDeck();
    assert(manifest.cards.length === 78, `Expected 78 cards, got ${manifest.cards.length}`);
    const ids = new Set(manifest.cards.map((c) => c.id));
    assert(ids.size === 78, `Expected 78 unique IDs, got ${ids.size}`);
    const majors = manifest.cards.filter((c) => c.arcana === 'major');
    const minors = manifest.cards.filter((c) => c.arcana === 'minor');
    assert(majors.length === 22, `Expected 22 Major Arcana, got ${majors.length}`);
    assert(minors.length === 56, `Expected 56 Minor Arcana, got ${minors.length}`);
  });

  test('Fisher-Yates shuffle preserves uniqueness and is unbiased across positions', () => {
    const rng = makeSeededRng(42);
    const n = 10;
    const trials = 3000;
    const counts = Array.from({ length: n }, () => Array(n).fill(0));
    for (let t = 0; t < trials; t++) {
      const arr = Array.from({ length: n }, (_, i) => i);
      fisherYatesShuffle(arr, rng);
      const unique = new Set(arr);
      assert(unique.size === n, 'Shuffle lost or duplicated element');
      for (let pos = 0; pos < n; pos++) {
        counts[arr[pos]][pos] += 1;
      }
    }
    const expected = trials / n; // 300
    for (let val = 0; val < n; val++) {
      for (let pos = 0; pos < n; pos++) {
        const diff = Math.abs(counts[val][pos] - expected);
        assert(diff < 75, `Biased distribution at val=${val}, pos=${pos}: ${counts[val][pos]} vs ${expected}`);
      }
    }
  });

  test('Shuffle blocks accidental draws while shuffleActive is locked', () => {
    const model = new DeckModel(createPlaceholderTarotDeck(), { rng: makeSeededRng(7) });
    model.setShuffleActive(true);
    const drawn = model.drawTopCard();
    assert(drawn === null, 'Expected drawTopCard to be blocked during active shuffle');
    assert(model.deckIds.length === 78, 'Deck should remain at 78 cards');
    model.setShuffleActive(false);
    const okDraw = model.drawTopCard();
    assert(okDraw !== null && okDraw.zone === CARD_ZONES.ON_TABLE, 'Draw should succeed after shuffle lock ends');
    assert(model.deckIds.length === 77 && model.tableIds.length === 1, 'Expected 77 in deck, 1 on table');
  });

  test('Cut and completeCut preserve 78 unique cards and invert packet order', () => {
    const model = new DeckModel(createPlaceholderTarotDeck(), { rng: makeSeededRng(99) });
    const origBottom = model.deckIds[0];
    const origTop = model.deckIds[77];
    const cutRes = model.cutDeck(0.5);
    assert(cutRes.action === 'cut', 'Expected cut action');
    assert(cutRes.bottomCount + cutRes.topCount === 78, 'Cut packets must sum to 78');
    assert(model.isCutOpen, 'Expected cut to be open');

    const rejoinRes = model.completeCut({ swapOrder: true });
    assert(rejoinRes.action === 'rejoined-swapped', 'Expected swapped rejoin');
    assert(!model.isCutOpen && model.deckIds.length === 78, 'Expected 78 cards back in single stack');
    assert(model.deckIds[0] !== origBottom && model.deckIds[77] !== origTop, 'Cut should change bottom/top cards');
  });

  test('Fan, pick from fan, stack remaining, and combine with shuffle preserves table cards', () => {
    const model = new DeckModel(createPlaceholderTarotDeck(), { rng: makeSeededRng(101) });
    model.fanDeck();
    assert(model.isFanned && model.fannedIds.length === 78, 'Expected 78 fanned cards');

    const picked1 = model.pickFromFan(model.fannedIds[20], { faceUp: true });
    const picked2 = model.pickFromFan(model.fannedIds[50], { faceUp: false });
    assert(picked1 && picked2, 'Expected two cards picked from fan');
    assert(model.fannedIds.length === 76 && model.tableIds.length === 2, 'Expected 76 fanned, 2 on table');

    model.unfanDeck();
    assert(!model.isFanned && model.deckIds.length === 76, 'Unfanning should stack remaining 76 cards');

    model.shuffleDeck();
    assert(model.deckIds.length === 76 && model.tableIds.length === 2, 'Shuffling remaining deck must keep table cards intact');
    assert(model.tableIds.includes(picked1.id) && model.tableIds.includes(picked2.id), 'Table cards must stay unchanged');
  });

  test('Gentle shuffles change orientation less often; organic jumpers preserve it', () => {
    const manifest = createPlaceholderTarotDeck();
    const gentle = new DeckModel(manifest, { rng: () => 0.1 });
    gentle.shuffleDeck();
    assert([...gentle.cardsById.values()].every(c => !c.reversed), '0.10 must not reverse on a gentle shuffle');
    const low = new DeckModel(manifest, { rng: () => 0.07 });
    low.shuffleDeck();
    assert([...low.cardsById.values()].every(c => c.reversed), '0.07 must reverse on gentle shuffle');
    const orderBefore = [...low.deckIds];
    const before = new Map([...low.cardsById].map(([id, c]) => [id, c.reversed]));
    // Include both orientations so incorrect resetting or flipping is detected.
    low.getCard(orderBefore[0]).reversed = false;
    before.set(orderBefore[0], false);
    const ids = low.popOrganicJumpers(2);
    assert(ids.length === 2 && low.jumperAirIds.length === 2, 'Two jumpers still supported');
    assert([...low.cardsById].every(([id, c]) => c.reversed === before.get(id)), 'Organic ejection must never change a card orientation');
    assert(low.deckIds.some((id, i) => id !== orderBefore.filter(x => !ids.includes(x))[i]), 'Card identities still shuffled before selection');
    const aggressive = new DeckModel(manifest, { rng: () => 0.19 });
    aggressive.aggressiveShuffleBurst(1);
    assert([...aggressive.cardsById.values()].every(c => c.reversed), 'Peak aggressive shuffle retains stronger orientation mixing');
  });

  test('Aggressive shuffle jumpers are bounded, intensity-gated, non-guaranteed, and never duplicate', () => {
    // Low intensity -> never pops jumpers
    const gentleModel = new DeckModel(createPlaceholderTarotDeck(), { rng: makeSeededRng(555) });
    for (let i = 0; i < 40; i++) {
      const res = gentleModel.aggressiveShuffleBurst(0.3);
      assert(res.jumperIds.length === 0, 'Low intensity should not produce jumpers');
    }

    // High intensity -> bounded probability (not 0%, not 100%, <= maxJumpers per burst)
    const rng = makeSeededRng(2026);
    let hits = 0;
    let misses = 0;
    let totalJumpers = 0;
    for (let i = 0; i < 100; i++) {
      const m = new DeckModel(createPlaceholderTarotDeck(), { rng });
      const res = m.aggressiveShuffleBurst(0.9, { maxJumpers: 3 });
      assert(res.jumperIds.length <= 3, `Exceeded maxJumpers cap: ${res.jumperIds.length}`);
      if (res.jumperIds.length > 0) {
        hits += 1;
        totalJumpers += res.jumperIds.length;
        for (const jId of res.jumperIds) {
          assert(m.settleJumper(jId), 'Jumper should settle cleanly onto table');
        }
        assert(m.deckIds.length + m.tableIds.length === 78, 'Card conservation violated after jumper settle');
      } else {
        misses += 1;
      }
    }
    assert(hits > 10 && misses > 20, `Expected non-guaranteed bounded jumpers, got hits=${hits}, misses=${misses}`);
    assert(totalJumpers >= hits, 'Sanity check on total jumpers');
  });

  test('Gather and Reset restore exact 78-card stack cleanly from mixed states', () => {
    const model = new DeckModel(createPlaceholderTarotDeck(), { rng: makeSeededRng(888) });
    model.shuffleDeck();
    const d1 = model.drawTopCard({ faceUp: true });
    model.cutDeck(0.4);
    const d2 = model.drawTopCard({ fromCutPile: true });
    model.beginHoldCard(d1.id);
    model.flipCard(d2.id);
    model.rotateCard(d2.id, Math.PI / 2);

    const gathered = model.gatherAllToDeck();
    assert(gathered === 78 && model.tableIds.length === 0 && !model.isCutOpen && model.heldCardId === null, 'Gather must collect all 78 cards');

    const resetCount = model.resetDeck();
    assert(resetCount === 78, 'Reset must restore 78 cards');
    assert(model.deckIds[0] === 'major-00-fool', 'Reset should restore factory order');
    assert(model.cardsById.get(d1.id).faceUp === false, 'Reset should turn all cards face-down');
  });

  test('cutDeckAtIndex splits at exact custom grab depth and throwTopCard moves card cleanly to air then table', () => {
    const model = new DeckModel(createPlaceholderTarotDeck(), { rng: makeSeededRng(303) });
    const cut = model.cutDeckAtIndex(22);
    assert(cut.action === 'cut' && cut.bottomCount === 22 && cut.topCount === 56, `Expected 22/56 split, got ${cut.bottomCount}/${cut.topCount}`);
    model.completeCut({ swapOrder: true });
    assert(model.deckIds.length === 78, 'Rejoined deck must stay 78 cards');

    const thrown = model.throwTopCard({ faceUp: false });
    assert(thrown && thrown.zone === CARD_ZONES.JUMPER_AIR && !thrown.jumperOrigin, 'Thrown card should enter JUMPER_AIR with jumperOrigin=false');
    assert(model.settleJumper(thrown.id), 'Thrown card should settle onto table');
    assert(model.deckIds.length === 77 && model.tableIds.length === 1, 'Expected 77 in deck and 1 on table after throw');
  });

  test('Engine is deck-agnostic and works with a custom 12-card oracle manifest', () => {
    const oracleManifest = {
      id: 'test-oracle-12',
      name: 'Test Oracle',
      cards: Array.from({ length: 12 }, (_, i) => ({
        id: `oracle-${i + 1}`,
        name: `Oracle Card ${i + 1}`,
        arcana: 'oracle',
      })),
    };
    const model = new DeckModel(oracleManifest, { rng: makeSeededRng(12) });
    model.shuffleDeck();
    model.fanDeck();
    model.pickFromFan(model.fannedIds[3], { faceUp: true });
    model.unfanDeck();
    assert(model.totalCards === 12 && model.deckIds.length === 11 && model.tableIds.length === 1, 'Oracle deck invariants failed');
  });

  test('All 78 Rider-Waite-Smith tarot cards have complete traditional meanings', () => {
    const deck = createPlaceholderTarotDeck();
    for (const card of deck.cards) {
      const m = getCardMeaning(card);
      assert(m, `Missing RWS meaning for ${card.id}`);
      assert(m.element && ['Fire', 'Water', 'Air', 'Earth'].includes(m.element), `Invalid element for ${card.id}`);
      assert(Array.isArray(m.keywordsUp) && m.keywordsUp.length >= 3, `Missing upright keywords for ${card.id}`);
      assert(Array.isArray(m.keywordsRev) && m.keywordsRev.length >= 3, `Missing reversed keywords for ${card.id}`);
      assert(typeof m.upright === 'string' && m.upright.length > 40, `Missing upright text for ${card.id}`);
      assert(typeof m.reversed === 'string' && m.reversed.length > 40, `Missing reversed text for ${card.id}`);
      assert(typeof m.imagery === 'string' && m.imagery.length > 20, `Missing 1909 imagery note for ${card.id}`);
      assert(typeof m.advice === 'string' && m.advice.length > 20, `Missing advice for ${card.id}`);
    }
  });

  test('buildCardReadingRequest maps free-table cards left to right in thirds with proximity and reversed notes', () => {
    const deck = createPlaceholderTarotDeck();
    const fool = deck.cards.find((c) => c.id === 'major-00-fool');
    const tower = deck.cards.find((c) => c.id === 'major-16-tower');
    const star = deck.cards.find((c) => c.id === 'major-17-star');

    const res = buildCardReadingRequest({
      entries: [
        { card: star, x: 4.5, y: 0, faceUp: true, reversed: false, slotIndex: -1, slotLabel: null },
        { card: fool, x: -3.0, y: 0, faceUp: true, reversed: false, slotIndex: -1, slotLabel: null },
        { card: tower, x: -1.4, y: 0.2, faceUp: true, reversed: true, slotIndex: -1, slotLabel: null },
      ],
      spread: getSpreadById('free'),
      frameIndex: 0,
      question: 'What is shifting?',
      deckId: 'rws-1909',
    });

    assert(res.payload.set === 'cards', `Expected set=cards, got ${res.payload.set}`);
    assert(res.payload.deck === 'rws', `Expected deck=rws, got ${res.payload.deck}`);
    assert(res.payload.q === 'What is shifting?', 'Question mismatch');
    assert(res.payload.frame.join('|') === 'Past|Present|Future', 'Lens frame mismatch');
    assert(res.payload.sections.length === 2, `Expected 2 populated thirds, got ${res.payload.sections.length}`);
    assert(res.payload.sections[0].id === 'c0' && res.payload.sections[0].plain.includes('The Tower (reversed)'), 'Left third should contain Fool and Tower (reversed)');
    assert(res.payload.sections[1].id === 'c2' && res.payload.sections[1].plain === 'The Star', 'Right third should contain The Star');
    assert(res.payload.castText.includes('near The Tower'), 'Expected proximity note for Fool near Tower');
    assert(res.payload.castText.includes('apart'), 'Expected apart note for distant Star card');
  });

  test('buildCardReadingRequest uses spread position names instead of thirds when a spread is active', () => {
    const deck = createPlaceholderTarotDeck();
    const c1 = deck.cards[0];
    const c2 = deck.cards[1];
    const c3 = deck.cards[2];
    const spread = getSpreadById('three-card');

    const res = buildCardReadingRequest({
      entries: [
        { card: c1, x: -2, y: 0, faceUp: true, reversed: false, slotIndex: 0, slotLabel: 'Past' },
        { card: c2, x: 0, y: 0, faceUp: true, reversed: true, slotIndex: 1, slotLabel: 'Present' },
        { card: c3, x: 2, y: 0, faceUp: true, reversed: false, slotIndex: 2, slotLabel: 'Future' },
      ],
      spread,
      frameIndex: 2,
      question: '',
      deckId: 'rws-1909',
    });

    assert(res.isSpread === true, 'Expected active spread flag');
    assert(res.title === 'Three-Card', `Expected Three-Card title, got ${res.title}`);
    assert(res.payload.sections.length === 3, 'Expected 3 spread sections');
    assert(res.payload.sections[1].title === 'Present' && res.payload.sections[1].plain.includes('(reversed)'), 'Expected Present reversed card');
    assert(res.payload.castText.includes('position: Present'), 'Expected spread position name in castText');
    assert(!res.payload.castText.includes('middle third'), 'Spread castText should use position names, not thirds');
  });

  test('Fan arc hit-mapping tracks monotonically left to right even while a card is lifted', () => {
    const model = new DeckModel(createPlaceholderTarotDeck(), { rng: makeSeededRng(77) });
    const sim = new DeckPhysicsSim(model);
    sim.updateViewportBounds({ halfW: 3.1, halfH: 4.8, isPortrait: true });
    model.fanDeck();
    sim.setHoveredFanIndex(38); // simulate lifted center card

    const count = model.fannedIds.length;
    let prevIdx = -1;
    for (let step = 0; step <= 10; step++) {
      const targetIdx = Math.round((step / 10) * (count - 1));
      const base = sim.getBaseFanCardPose(targetIdx, count);
      const mapped = sim.getFanIndexAtWorldPoint(base.x, base.y, { clampToRange: true });
      assert(Math.abs(mapped - targetIdx) <= 1, `Expected mapped index near ${targetIdx}, got ${mapped}`);
      assert(mapped >= prevIdx, `Expected monotonic left-to-right tracking, went from ${prevIdx} to ${mapped}`);
      prevIdx = mapped;
    }
  });

  test('Touch shuffle resists ordinary wobble and requires sustained vigorous reversals', () => {
    const ctrl = Object.create(DeckGestureController.prototype);
    const touch = { touchShuffle: true, reversals: 3, lastBurstTs: 1, lastCheckTs: 1000 };
    assert(ctrl._computeJumperLooseness(touch, 0.32, 4, 0.9) === 0, 'Slow wobble must stay calm');
    assert(ctrl._computeJumperLooseness(touch, 1, 2, 0.9) === 0, 'Two reversals must not launch a touch jumper');
    const strong = ctrl._computeJumperLooseness(touch, 1, 4, 0.8);
    assert(strong > 0.7, 'Deliberate vigorous touch shuffle must still loosen');
    assert(ctrl._computeJumperLooseness({}, 0.65, 2, 0.35) > 0.08, 'Desktop response unchanged');
    let jumps = 0;
    ctrl.actions = { gentleShuffle() {}, organicJumper(count) { jumps += count; } };
    ctrl.sim = { triggerNearSlipPeek() {} };
    const saved = Math.random;
    try {
      Math.random = () => 0; // force any eligible event
      ctrl._maybeTriggerSpeedScaledShuffle(touch, 1, 4, 0.8, 1010);
      ctrl._maybeTriggerSpeedScaledShuffle(touch, 1, 4, 0.8, 1120);
      assert(jumps === 0, 'Brief vigorous motion must not launch');
      ctrl._maybeTriggerSpeedScaledShuffle(touch, 1, 4, 0.8, 1235);
      assert(jumps > 0, 'Sustained vigorous motion must remain eligible');
      const first = jumps;
      ctrl._maybeTriggerSpeedScaledShuffle(touch, 1, 4, 0.8, 1350);
      assert(jumps === first, 'Touch cooldown prevents a rapid second jumper');
      ctrl._maybeTriggerSpeedScaledShuffle(touch, 0.15, 4, 0.9, 1470);
      assert(touch.jumperReadySince == null, 'Calm shuffle resets the sustained gate');
    } finally { Math.random = saved; }
  });

  test('Two-thumb shuffle counts only the finger moved by each pointer event', () => {
    const ctrl = Object.create(DeckGestureController.prototype);
    ctrl.activePointers = new Map([[1, { x: 0, y: 10, lastY: 10 }], [2, { x: 20, y: 20, lastY: 5 }]]);
    ctrl.multi = { mode: 'two-hand-shuffle', lastDist: 23, lastAngle: 0,
      lastMidX: 10, lastMidY: 15, travelPx: 0, lastDirY: 0, reversals: 0, recentReversals: [] };
    ctrl.twoFingerMovedPx = 0;
    let sample = -1;
    ctrl._recordRollingMotion = (_tracker, dist) => {
      sample = dist;
      return {windowSpeed: 0, revCount: 0, messiness: 0};
    };
    ctrl._onPointerMove({ pointerId: 1, pointerType: 'touch', clientX: 0, clientY: 14, preventDefault() {} });
    assert(Math.abs(sample - 4 * 0.65) < 0.001, 'Stationary second finger must not contribute old movement');
  });

  test('Realistic mobile pointer traces shuffle at 60/120Hz without accidental jumpers', () => {
    function simulate(hz, amplitude, halfPeriod, twoThumbs = false) {
      const ctrl = Object.create(DeckGestureController.prototype);
      let now = 1000, jumps = 0, live = 0, gentle = 0;
      const tracker = { kind: 'inhand-deck', mode: 'two-hand-shuffle', startX: 40,
        startY: 100, lastX: 40, lastY: 100, startTs: now, lastTs: now,
        lastDirX: 0, lastDirY: 0, axisX: 0, axisY: 1,
        travelPx: 0, reversals: 0, recentReversals: [], recentSamples: [],
        lastBurstTs: now, lastCheckTs: now, lastDist: 100, lastMidX: 90, lastMidY: 100 };
      ctrl.activePointers = new Map([[1, { x: 40, y: 100 }]]);
      if (twoThumbs) ctrl.activePointers.set(2, { x: 140, y: 100 });
      ctrl.primaryId = 1;
      ctrl.gesture = twoThumbs ? null : tracker;
      ctrl.multi = twoThumbs ? tracker : null;
      ctrl.twoFingerMovedPx = 0;
      ctrl.canvas = { style: {} };
      ctrl.model = { setShuffleActive() {} };
      ctrl.sim = { setLiveScrub() { live++; }, triggerNearSlipPeek() {} };
      ctrl.actions = { gentleShuffle() { gentle++; }, organicJumper(n) { jumps += n; } };
      const oldNow = performance.now;
      const oldRandom = Math.random;
      try {
        Object.defineProperty(performance, 'now', { configurable: true, value: () => now });
        Math.random = () => 0;
        for (let frame = 1; frame <= hz * 2; frame++) {
          const t = frame * 1000 / hz;
          now = 1000 + t;
          const phase = (t / halfPeriod) % 2;
          const y = amplitude * (phase <= 1 ? phase : 2 - phase);
          ctrl._onPointerMove({ pointerId: 1, pointerType: 'touch',
            clientX: 40, clientY: 100 + y, preventDefault() {} });
          if (twoThumbs) ctrl._onPointerMove({ pointerId: 2, pointerType: 'touch',
            clientX: 140, clientY: 100 - y, preventDefault() {} });
        }
      } finally {
        Object.defineProperty(performance, 'now', { configurable: true, value: oldNow });
        Math.random = oldRandom;
      }
      return { jumps, gentle, live, reversals: tracker.reversals };
    }
    for (const hz of [60, 120]) {
      const slow = simulate(hz, 36, 180);
      assert(slow.live > 0 && slow.gentle > 0 && slow.jumps === 0, 'Slow strokes should mix but never shed cards');
      const fast = simulate(hz, 80, 100);
      assert(fast.reversals >= 10 && fast.jumps > 0, 'Vigorous short strokes must trigger jumpers at ' + hz + 'Hz');
      const two = simulate(hz, 64, 100, true);
      assert(two.reversals >= 10 && two.jumps > 0, 'Two-thumb shuffling must trigger jumpers at ' + hz + 'Hz');
      const slowTwo = simulate(hz, 36, 180, true);
      assert(slowTwo.live > 0 && slowTwo.jumps === 0, 'Slow two-thumb strokes must remain calm');
    }
  });

  test('First touch stroke controls shuffle direction before reversal or release', () => {
    const ctrl = Object.create(DeckGestureController.prototype);
    const now = performance.now();
    const tracker = { kind:'inhand-deck', startX:50, startY:100, lastX:50, lastY:100,
      startTs:now, lastTs:now, travelPx:0, reversals:0, lastDirX:0, lastDirY:0,
      axisX:0, axisY:1, recentSamples:[], recentReversals:[], lastBurstTs:now, lastCheckTs:now };
    ctrl.gesture=tracker;
    ctrl.primaryId=1;
    ctrl.activePointers=new Map([[1,{x:50,y:100}]]);
    ctrl.canvas={style:{}};
    ctrl.model={setShuffleActive(){}};
    let live=null;
    ctrl.sim={setLiveScrub(...args){live=args},triggerNearSlipPeek(){}};
    ctrl.actions={gentleShuffle(){},organicJumper(){}};
    const move=(x,y)=>ctrl._onPointerMove({pointerId:1,pointerType:'touch',clientX:x,clientY:y,preventDefault(){}});
    move(50,104);
    assert(!live, 'Jitter does not start shuffling');
    move(50,110);
    assert(live && live[0]===0 && live[2]<0 && live[3]===0 && live[4]===1,'Vertical swipe drives vertical live motion immediately');
    move(65,110);
    assert(live[0]>0 && live[2]===0 && live[3]===1 && live[4]===0,'Direction follows the same finger as it turns sideways');
    move(65,98);
    assert(live[0]===0 && live[2]>0 && live[3]===0 && live[4]===1,'Direction returns to vertical without lifting');
  });

  test('Tiny touch jitter does not register real reversals', () => {
    const ctrl = Object.create(DeckGestureController.prototype);
    const tracker = { reversals: 0, recentReversals: [] };
    ctrl._recordTouchReversal(tracker, tracker, 0, 16, 1000);
    for (let i = 0; i < 80; i++) {
      ctrl._recordTouchReversal(tracker, tracker, 0, i % 2 ? 3 : -3, 1010 + i * 10);
    }
    assert(tracker.reversals === 0, 'Sub-threshold jitter must be ignored');
  });

  test('Table card taps request inspection even during the tutorial; only sideways flicks flip', () => {
    function release(dx, dy, elapsed, guideTurn) {
      const ctrl = Object.create(DeckGestureController.prototype);
      const calls = [];
      ctrl._clearHoldCutTimer = () => {};
      ctrl.activePointers = new Map([[1, {}]]);
      ctrl.primaryId = 1;
      ctrl.canvas = { style: {} };
      ctrl.gesture = { kind: 'table-card', cardId: 'card', startX: 100, startY: 100,
        startTs: performance.now() - elapsed, travelPx: Math.hypot(dx, dy), dragging: false };
      ctrl.model = { getCard: () => ({ faceUp: false }) };
      ctrl.sim = { bodies: new Map() };
      ctrl.actions = {
        // If the old shortcut reappears, this would incorrectly turn a tutorial tap into a flip.
        isForgivingTurnStep: () => guideTurn,
        inspectCard: id => calls.push(['inspect', id]),
        flipCard: (id, sign) => calls.push(['flip', id, sign]),
        rotateCard: id => calls.push(['rotate', id]),
      };
      ctrl._onPointerUp({ pointerId: 1, clientX: 100 + dx, clientY: 100 + dy });
      return calls;
    }
    for (const guide of [false, true]) {
      assert(release(1, 1, 75, guide)[0]?.[0] === 'inspect', 'Tap never flips, including in tutorial');
      assert(release(80, 2, 100, guide)[0]?.join(',') === 'flip,card,1', 'Right swipe flips');
      assert(release(-80, 2, 100, guide)[0]?.join(',') === 'flip,card,-1', 'Left swipe flips');
      assert(release(2, 80, 100, guide)[0]?.[0] === 'rotate', 'Vertical swipe reverses instead of flipping');
    }
  });

  const passed = results.filter((r) => r.passed).length;
  return { total: results.length, passed, failed: results.length - passed, results };
}
