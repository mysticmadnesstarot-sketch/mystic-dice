/**
 * Logical deck state machine & invariant engine.
 * Pure JS (no DOM or WebGL dependency) so it can be reused with any deck
 * manifest and unit-tested deterministically.
 *
 * Card zones:
 * - 'in-deck'    : primary stacked deck (bottom = index 0, top = last index)
 * - 'cut-pile'   : upper split packet during an active cut (bottom = index 0, top = last)
 * - 'fanned'     : cards currently spread in a fan arc (left = index 0, right = last)
 * - 'held'       : card currently dragged/held by pointer
 * - 'jumper-air' : card ejected during aggressive shuffle, mid-flight toward table
 * - 'on-table'   : cards placed/settled on the reading surface
 */

export const CARD_ZONES = Object.freeze({
  IN_DECK: 'in-deck',
  CUT_PILE: 'cut-pile',
  FANNED: 'fanned',
  HELD: 'held',
  JUMPER_AIR: 'jumper-air',
  ON_TABLE: 'on-table',
});

// When each card came out of its deck. Unlike tableOrder, which follows whichever card was touched last, this
// stays put while a card is moved or turned, and it can be compared across decks and after a reload.
let lastDraw = 0;
const nextDraw = () => (lastDraw = Math.max(lastDraw + 1, Date.now()));

export function defaultRandom() {
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    const buf = new Uint32Array(1);
    crypto.getRandomValues(buf);
    return buf[0] / 0x100000000;
  }
  return Math.random();
}

/**
 * Unbiased in-place Fisher–Yates shuffle.
 */
export function fisherYatesShuffle(items, rng = defaultRandom) {
  for (let i = items.length - 1; i > 0; i--) {
    const r = Math.min(0.999999999999, Math.max(0, rng()));
    const j = Math.floor(r * (i + 1));
    const tmp = items[i];
    items[i] = items[j];
    items[j] = tmp;
  }
  return items;
}

let topOrder = 1;

export class DeckModel {
  // While the crow is taking someone through a reading, only as many cards as that reading uses
  limit = 0;
  room() {
    return this.limit ? this.limit - this.tableIds.length - this.jumperAirIds.length - (this.heldCardId ? 1 : 0) : Infinity;
  }

  // One count for every deck on the table, so the card touched last lies on top of all of them
  _onTop() {
    topOrder = Math.max(topOrder, this.tableZCounter) + 1;
    return (this.tableZCounter = topOrder);
  }
  bringToTop(cardId) {
    const card = this.cardsById.get(cardId);
    if (card?.zone === CARD_ZONES.ON_TABLE) card.tableOrder = this._onTop();
  }

  // Weekly draw limits, when the page sets them up (table/paid-preview.js). Without them, nothing is limited.
  _closed(quiet = false) {
    if (this.room() < 1) { if (!quiet) this.onFull?.(this.limit); return true; }
    return globalThis.mmDraws?.closed(this.manifest, quiet) === true;
  }

  // A card reaching the table for the first time counts as one draw.
  _stamp(card) {
    if (card.drawnAt) return;
    card.drawnAt = nextDraw();
    globalThis.mmDraws?.spent(this.manifest);
  }

  constructor(deckManifest, { rng = defaultRandom } = {}) {
    if (!deckManifest || !Array.isArray(deckManifest.cards) || deckManifest.cards.length === 0) {
      throw new Error('DeckModel requires a deck manifest with a non-empty cards array.');
    }

    this.manifest = deckManifest;
    this.rng = rng;
    this.cardsById = new Map();
    this.initialOrder = [];

    for (const def of deckManifest.cards) {
      if (!def.id || this.cardsById.has(def.id)) {
        throw new Error(`Duplicate or missing card id: ${def.id}`);
      }
      this.cardsById.set(def.id, {
        ...def,
        zone: CARD_ZONES.IN_DECK,
        faceUp: false,
        reversed: false,
        tableRotation: 0,
        tableOrder: 0,
        jumperOrigin: false,
      });
      this.initialOrder.push(def.id);
    }

    this.deckIds = [...this.initialOrder];
    this.cutPileIds = [];
    this.fannedIds = [];
    this.tableIds = [];
    this.jumperAirIds = [];
    this.heldCardId = null;
    this.heldFromZone = null;

    this.shuffleActive = false;
    this.shuffleCount = 0;
    this.tableZCounter = 1;
    this.selectedCardId = null;

    this.assertInvariants();
  }

  /** Plain data for saving the table. Cards in the hand, fan or cut count as back in the deck. */
  snapshot() {
    const deck = [...this.deckIds, ...this.cutPileIds, ...this.fannedIds, ...this.jumperAirIds, ...(this.heldCardId ? [this.heldCardId] : [])];
    return {
      deck,
      turned: deck.filter((id) => this.cardsById.get(id).reversed),
      table: this.tableIds.map((id) => {
        const c = this.cardsById.get(id);
        return [id, c.faceUp ? 1 : 0, c.reversed ? 1 : 0, c.tableRotation, c.tableOrder, c.jumperOrigin ? 1 : 0, c.drawnAt || 0];
      }),
    };
  }

  /** Returns false, changing nothing, unless the saved cards are exactly this deck's cards. */
  restore(snap) {
    if (!snap || !Array.isArray(snap.deck) || !Array.isArray(snap.table)) return false;
    const ids = [...snap.deck, ...snap.table.map((t) => t[0])];
    if (ids.length !== this.cardsById.size || new Set(ids).size !== ids.length || !ids.every((id) => this.cardsById.has(id))) return false;
    const turned = new Set(snap.turned || []);
    for (const id of snap.deck) {
      Object.assign(this.cardsById.get(id), { zone: CARD_ZONES.IN_DECK, faceUp: false, reversed: turned.has(id), tableRotation: 0, tableOrder: 0, drawnAt: 0, jumperOrigin: false });
    }
    for (const [id, faceUp, reversed, rotation, order, jumper, drawn] of snap.table) {
      Object.assign(this.cardsById.get(id), { zone: CARD_ZONES.ON_TABLE, faceUp: !!faceUp, reversed: !!reversed, tableRotation: Number(rotation) || 0, tableOrder: Number(order) || 0, drawnAt: Number(drawn) || nextDraw(), jumperOrigin: !!jumper });
    }
    this.deckIds = [...snap.deck];
    this.tableIds = snap.table.map((t) => t[0]);
    this.cutPileIds = [];
    this.fannedIds = [];
    this.jumperAirIds = [];
    this.heldCardId = null;
    this.heldFromZone = null;
    this.selectedCardId = null;
    this.tableZCounter = Math.max(1, ...snap.table.map((t) => Number(t[4]) || 0));
    this.assertInvariants();
    return true;
  }

  get totalCards() {
    return this.cardsById.size;
  }

  getCard(id) {
    return this.cardsById.get(id) || null;
  }

  get isCutOpen() {
    return this.cutPileIds.length > 0;
  }

  get isFanned() {
    return this.fannedIds.length > 0;
  }

  getRemainingDeckCount() {
    return this.deckIds.length + this.cutPileIds.length + this.fannedIds.length;
  }

  getSummary() {
    return {
      total: this.totalCards,
      inDeck: this.deckIds.length,
      cutPile: this.cutPileIds.length,
      fanned: this.fannedIds.length,
      held: this.heldCardId ? 1 : 0,
      jumperAir: this.jumperAirIds.length,
      onTable: this.tableIds.length,
      shuffleCount: this.shuffleCount,
      isCutOpen: this.isCutOpen,
      isFanned: this.isFanned,
    };
  }

  setShuffleActive(active) {
    this.shuffleActive = Boolean(active);
  }

  /**
   * Collapses any open cut pile or fan back into the main deck stack
   * without disturbing cards already on the table or in the air.
   */
  collapseAuxiliaryStacks() {
    if (this.cutPileIds.length > 0) {
      for (const id of this.cutPileIds) {
        const card = this.cardsById.get(id);
        card.zone = CARD_ZONES.IN_DECK;
        card.faceUp = false;
        this.deckIds.push(id);
      }
      this.cutPileIds = [];
    }

    if (this.fannedIds.length > 0) {
      for (const id of this.fannedIds) {
        const card = this.cardsById.get(id);
        card.zone = CARD_ZONES.IN_DECK;
        card.faceUp = false;
        this.deckIds.push(id);
      }
      this.fannedIds = [];
    }

    this.assertInvariants();
  }

  /**
   * Unbiased Fisher–Yates shuffle of the remaining deck.
   * Preserves cards currently on the table, held, or mid-air.
   */
  shuffleDeck({ allowReversals = true, reversalChance = 0.08 } = {}) {
    this.collapseAuxiliaryStacks();
    if (this.deckIds.length < 2) {
      return { shuffledCount: this.deckIds.length };
    }

    fisherYatesShuffle(this.deckIds, this.rng);
    if (allowReversals && !this.upright) { // upright: a first reading keeps every card the right way up
      // Subtle chance for a subset of cards to flip orientation during handling,
      // mimicking real tarot shuffling where reversals naturally occur.
      for (const id of this.deckIds) {
        const card = this.cardsById.get(id);
        if (this.rng() < reversalChance) {
          card.reversed = !card.reversed;
        }
      }
    }

    this.shuffleCount += 1;
    this.assertInvariants();
    return { shuffledCount: this.deckIds.length };
  }

  /**
   * Aggressive shuffle burst: performs an unbiased shuffle and evaluates a
   * bounded, intensity-dependent probability for 1..3 jumping cards.
   *
   * - Below intensity 0.42: 0% chance of jumpers (stays gentle).
   * - Above 0.42..1.0: bounded probability ramping from ~10% up to 48% max
   *   so jumpers feel organic and exciting rather than guaranteed every time.
   */
  aggressiveShuffleBurst(intensity = 0.85, { maxJumpers = 3 } = {}) {
    const clamped = Math.max(0, Math.min(1, Number(intensity) || 0));
    this.shuffleDeck({ allowReversals: true, reversalChance: 0.08 + 0.14 * clamped });

    const jumpers = [];
    if (clamped < 0.42 || this.deckIds.length === 0) {
      return { intensity: clamped, jumperIds: jumpers };
    }

    const normalized = (clamped - 0.42) / 0.58;
    const triggerChance = 0.1 + normalized * 0.38; // Bounded: [0.10, 0.48]

    if (this.rng() < triggerChance) {
      // Usually 1 jumper; occasional double or rare triple on peak intensity
      let count = 1;
      const multiRoll = this.rng();
      if (clamped > 0.72 && multiRoll < 0.24) count = 2;
      if (clamped > 0.88 && multiRoll < 0.07) count = 3;
      count = Math.max(0, Math.min(count, maxJumpers, this.deckIds.length, this.room(), this.openSlots?.() ?? Infinity));

      for (let k = 0; k < count; k++) {
        // Jumpers typically slip from the upper half or middle of the deck
        const minIdx = Math.floor(this.deckIds.length * 0.35);
        const span = Math.max(1, this.deckIds.length - minIdx);
        const pickIdx = minIdx + Math.floor(this.rng() * span);
        const [jumperId] = this.deckIds.splice(pickIdx, 1);
        const card = this.cardsById.get(jumperId);
        card.zone = CARD_ZONES.JUMPER_AIR;
        card.faceUp = this.rng() < 0.65; // Jumpers often land face-up, sometimes face-down
        card.jumperOrigin = true;
        this.jumperAirIds.push(jumperId);
        jumpers.push(jumperId);
      }
    }

    this.assertInvariants();
    return { intensity: clamped, jumperIds: jumpers };
  }

  /**
   * Ejects 1 (or rarely 2 clinging) random jumper card(s) from the middle/upper
   * deck during continuous organic shuffling, preserving all invariants.
   */
  popOrganicJumpers(count = 1) {
    // Randomize card identities before selecting without another orientation roll.
    // The continuous shuffle already handles orientation changes.
    this.shuffleDeck({ allowReversals: false });
    const safeCount = this._closed(true) ? 0 : Math.max(0, Math.min(2, count, this.deckIds.length, this.room(), this.openSlots?.() ?? Infinity));
    const jumpers = [];
    for (let k = 0; k < safeCount; k++) {
      const minIdx = Math.floor(this.deckIds.length * 0.28);
      const span = Math.max(1, this.deckIds.length - minIdx);
      const pickIdx = minIdx + Math.floor(this.rng() * span);
      const [jumperId] = this.deckIds.splice(pickIdx, 1);
      const card = this.cardsById.get(jumperId);
      card.zone = CARD_ZONES.JUMPER_AIR;
      card.faceUp = this.rng() < 0.65;
      card.jumperOrigin = true;
      this.jumperAirIds.push(jumperId);
      jumpers.push(jumperId);
    }
    if (jumpers.length > 0) {
      this.assertInvariants();
    }
    return jumpers;
  }

  /**
   * Transitions a mid-air jumper to settled on the table.
   */
  settleJumper(cardId, { faceUp, tableRotation = 0 } = {}) {
    const idx = this.jumperAirIds.indexOf(cardId);
    if (idx === -1) return false;
    this.jumperAirIds.splice(idx, 1);

    const card = this.cardsById.get(cardId);
    card.zone = CARD_ZONES.ON_TABLE;
    if (typeof faceUp === 'boolean') card.faceUp = faceUp;
    card.tableRotation = tableRotation;
    card.tableOrder = this._onTop();
    this._stamp(card);
    this.tableIds.push(cardId);
    this.selectedCardId = cardId;

    this.assertInvariants();
    return true;
  }

  /**
   * Launches a single card cleanly from the top of the deck as a thrown/dealt
   * card (used when flicking or double-tapping the deck while In-Hand).
   */
  throwTopCard({ faceUp = false } = {}) {
    if (this._closed()) return null;
    if (this.isCutOpen) {
      this.completeCut({ swapOrder: true });
    }
    if (this.deckIds.length === 0) return null;

    const cardId = this.deckIds.pop();
    const card = this.cardsById.get(cardId);
    card.zone = CARD_ZONES.JUMPER_AIR;
    card.faceUp = faceUp;
    card.jumperOrigin = false;
    this.jumperAirIds.push(cardId);

    this.assertInvariants();
    return card;
  }

  /**
   * Cuts the remaining deck at an exact bottom-packet count `splitIndex`
   * (1 .. deckIds.length - 1). Top packet moves to `cutPileIds`.
   */
  cutDeckAtIndex(splitIndex) {
    if (this.isFanned) {
      this.collapseAuxiliaryStacks();
    }
    if (this.isCutOpen) {
      return this.completeCut();
    }
    if (this.deckIds.length < 2) {
      return { action: 'noop', bottomCount: this.deckIds.length, topCount: 0 };
    }

    const idx = Math.max(1, Math.min(this.deckIds.length - 1, Math.round(splitIndex)));
    const topPacket = this.deckIds.splice(idx);

    for (const id of topPacket) {
      const card = this.cardsById.get(id);
      card.zone = CARD_ZONES.CUT_PILE;
      card.faceUp = false;
    }
    this.cutPileIds = topPacket;

    this.assertInvariants();
    return {
      action: 'cut',
      bottomCount: this.deckIds.length,
      topCount: this.cutPileIds.length,
    };
  }

  /**
   * Cuts the remaining deck into two stacks at normalized fraction `fraction`
   * (e.g., 0.5 splits roughly in half). Top packet moves to `cutPileIds`.
   */
  cutDeck(fraction = 0.5) {
    if (this.isCutOpen) {
      return this.completeCut();
    }
    if (this.deckIds.length < 2) {
      return { action: 'noop', bottomCount: this.deckIds.length, topCount: 0 };
    }
    const clamped = Math.max(0.18, Math.min(0.82, fraction));
    const splitIndex = Math.round(this.deckIds.length * clamped);
    return this.cutDeckAtIndex(splitIndex);
  }

  /**
   * Completes the cut by placing the bottom packet on top of the cut packet
   * (true tarot cut order inversion), or cancels if `swapOrder` is false.
   */
  completeCut({ swapOrder = true } = {}) {
    if (!this.isCutOpen) {
      return { action: 'noop', deckCount: this.deckIds.length };
    }

    const formerTop = this.cutPileIds;
    const formerBottom = this.deckIds;
    this.cutPileIds = [];

    this.deckIds = swapOrder
      ? [...formerTop, ...formerBottom]
      : [...formerBottom, ...formerTop];

    for (const id of this.deckIds) {
      const card = this.cardsById.get(id);
      card.zone = CARD_ZONES.IN_DECK;
      card.faceUp = false;
    }

    this.assertInvariants();
    return { action: swapOrder ? 'rejoined-swapped' : 'rejoined', deckCount: this.deckIds.length };
  }

  /**
   * Spreads the remaining deck into a selectable fan arc.
   */
  fanDeck() {
    if (this.isFanned) {
      return { action: 'already-fanned', count: this.fannedIds.length };
    }
    if (this.isCutOpen) {
      this.completeCut({ swapOrder: true });
    }
    if (this.deckIds.length === 0) {
      return { action: 'empty', count: 0 };
    }

    this.fannedIds = [...this.deckIds];
    this.deckIds = [];
    for (const id of this.fannedIds) {
      const card = this.cardsById.get(id);
      card.zone = CARD_ZONES.FANNED;
      card.faceUp = false;
    }

    this.assertInvariants();
    return { action: 'fanned', count: this.fannedIds.length };
  }

  /**
   * Closes an open fan back into a tidy stack without disturbing table cards.
   */
  unfanDeck() {
    if (!this.isFanned) {
      return { action: 'noop', count: this.deckIds.length };
    }
    this.collapseAuxiliaryStacks();
    return { action: 'stacked', count: this.deckIds.length };
  }

  /**
   * Draws the top card from the main deck (or cut pile if requested) onto the table.
   * Refuses while an active shuffle gesture is locked to prevent accidental draws.
   */
  drawTopCard({ fromCutPile = false, faceUp = false, force = false } = {}) {
    if (!force && (this.shuffleActive || this._closed())) {
      return null;
    }

    let sourceList = fromCutPile && this.cutPileIds.length > 0 ? this.cutPileIds : this.deckIds;
    if (sourceList.length === 0 && this.fannedIds.length > 0) {
      sourceList = this.fannedIds;
    }
    if (sourceList.length === 0 && this.cutPileIds.length > 0) {
      sourceList = this.cutPileIds;
    }
    if (sourceList.length === 0) {
      return null;
    }

    const cardId = sourceList.pop();
    const card = this.cardsById.get(cardId);
    card.zone = CARD_ZONES.ON_TABLE;
    card.faceUp = faceUp;
    card.tableOrder = this._onTop();
    card.tableRotation = card.reversed ? Math.PI : 0;
    card.jumperOrigin = false;
    this._stamp(card);
    this.tableIds.push(cardId);
    this.selectedCardId = cardId;

    this.assertInvariants();
    return card;
  }

  /**
   * Picks a specific card from an open fan onto the table (or into held state).
   */
  pickFromFan(cardId, { hold = false, faceUp = false } = {}) {
    if (this.shuffleActive || this._closed()) return null;
    const idx = this.fannedIds.indexOf(cardId);
    if (idx === -1) return null;

    this.fannedIds.splice(idx, 1);
    const card = this.cardsById.get(cardId);
    card.faceUp = faceUp;
    card.jumperOrigin = false;
    card.tableRotation = card.reversed ? Math.PI : 0;

    if (hold) {
      if (this.heldCardId) {
        this.releaseHeldToTable();
      }
      card.zone = CARD_ZONES.HELD;
      this.heldCardId = cardId;
      this.heldFromZone = CARD_ZONES.FANNED;
    } else {
      card.zone = CARD_ZONES.ON_TABLE;
      card.tableOrder = this._onTop();
      this._stamp(card);
    this.tableIds.push(cardId);
      this.selectedCardId = cardId;
    }

    this.assertInvariants();
    return card;
  }

  /**
   * Picks up a card into the 'held' state for smooth dragging.
   */
  beginHoldCard(cardId) {
    if (this.shuffleActive) return null;
    const card = this.cardsById.get(cardId);
    if (!card) return null;

    if (this.heldCardId && this.heldCardId !== cardId) {
      this.releaseHeldToTable();
    }
    if (this.heldCardId === cardId) return card;

    const prevZone = card.zone;
    if ([CARD_ZONES.IN_DECK, CARD_ZONES.CUT_PILE, CARD_ZONES.FANNED].includes(prevZone) && this._closed()) return null;
    if (prevZone === CARD_ZONES.IN_DECK) {
      const idx = this.deckIds.indexOf(cardId);
      if (idx === -1) return null;
      this.deckIds.splice(idx, 1);
      card.tableRotation = card.reversed ? Math.PI : 0;
    } else if (prevZone === CARD_ZONES.CUT_PILE) {
      const idx = this.cutPileIds.indexOf(cardId);
      if (idx === -1) return null;
      this.cutPileIds.splice(idx, 1);
      card.tableRotation = card.reversed ? Math.PI : 0;
    } else if (prevZone === CARD_ZONES.FANNED) {
      const idx = this.fannedIds.indexOf(cardId);
      if (idx === -1) return null;
      this.fannedIds.splice(idx, 1);
      card.tableRotation = card.reversed ? Math.PI : 0;
    } else if (prevZone === CARD_ZONES.ON_TABLE) {
      const idx = this.tableIds.indexOf(cardId);
      if (idx === -1) return null;
      this.tableIds.splice(idx, 1);
    } else if (prevZone === CARD_ZONES.JUMPER_AIR) {
      const idx = this.jumperAirIds.indexOf(cardId);
      if (idx === -1) return null;
      this.jumperAirIds.splice(idx, 1);
    } else {
      return null;
    }

    card.zone = CARD_ZONES.HELD;
    card.heldFrom = prevZone;
    this.heldCardId = cardId;
    this.heldFromZone = prevZone;
    this.selectedCardId = cardId;

    this.assertInvariants();
    return card;
  }

  /**
   * Places the currently held card onto the table.
   */
  releaseHeldToTable({ tableRotation } = {}) {
    if (!this.heldCardId) return null;
    const cardId = this.heldCardId;
    this.heldCardId = null;
    this.heldFromZone = null;

    const card = this.cardsById.get(cardId);
    card.zone = CARD_ZONES.ON_TABLE;
    if (typeof tableRotation === 'number') {
      card.tableRotation = tableRotation;
    }
    card.tableOrder = this._onTop();
    this._stamp(card);
    this.tableIds.push(cardId);
    this.selectedCardId = cardId;

    this.assertInvariants();
    return card;
  }

  /**
   * Returns the currently held card (or a specific table card) back onto the deck.
   */
  returnCardToDeck(cardId = this.heldCardId) {
    if (!cardId) return false;
    const card = this.cardsById.get(cardId);
    if (!card) return false;

    if (this.heldCardId === cardId) {
      this.heldCardId = null;
      this.heldFromZone = null;
    } else if (card.zone === CARD_ZONES.ON_TABLE) {
      const idx = this.tableIds.indexOf(cardId);
      if (idx !== -1) this.tableIds.splice(idx, 1);
    } else if (card.zone === CARD_ZONES.JUMPER_AIR) {
      const idx = this.jumperAirIds.indexOf(cardId);
      if (idx !== -1) this.jumperAirIds.splice(idx, 1);
    } else {
      return false;
    }

    card.faceUp = false;
    card.jumperOrigin = false;
    card.drawnAt = 0;
    if (this.isFanned) {
      card.zone = CARD_ZONES.FANNED;
      this.fannedIds.push(cardId);
    } else {
      card.zone = CARD_ZONES.IN_DECK;
      this.deckIds.push(cardId);
    }

    if (this.selectedCardId === cardId) {
      this.selectedCardId = this.tableIds.length > 0 ? this.tableIds[this.tableIds.length - 1] : null;
    }

    this.assertInvariants();
    return true;
  }

  flipCard(cardId = this.selectedCardId) {
    const card = this.cardsById.get(cardId);
    if (!card || (card.zone !== CARD_ZONES.ON_TABLE && card.zone !== CARD_ZONES.HELD)) {
      return null;
    }
    card.faceUp = !card.faceUp;
    this.selectedCardId = cardId;
    if (card.zone === CARD_ZONES.ON_TABLE) {
      card.tableOrder = this._onTop();
    }
    return card;
  }

  rotateCard(cardId = this.selectedCardId, deltaRadians = Math.PI / 6) {
    const card = this.cardsById.get(cardId);
    if (!card || (card.zone !== CARD_ZONES.ON_TABLE && card.zone !== CARD_ZONES.HELD)) {
      return null;
    }
    card.tableRotation = ((card.tableRotation + deltaRadians) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
    // Keep reversed flag synced with proximity to 180 degrees
    const norm = Math.abs(card.tableRotation - Math.PI);
    card.reversed = norm < Math.PI / 2;
    this.selectedCardId = cardId;
    return card;
  }

  /**
   * Gathers all cards from table, cut pile, fan, air, and hand back into
   * the main stacked deck while preserving current shuffled order.
   */
  gatherAllToDeck() {
    if (this.heldCardId) {
      this.returnCardToDeck(this.heldCardId);
    }
    for (const id of [...this.jumperAirIds]) {
      this.returnCardToDeck(id);
    }
    for (const id of [...this.tableIds]) {
      this.returnCardToDeck(id);
    }
    this.collapseAuxiliaryStacks();
    this.selectedCardId = null;
    this.assertInvariants();
    return this.deckIds.length;
  }

  /**
   * Full reset: reassembles all 78 cards upright in factory order.
   */
  resetDeck() {
    this.deckIds = [...this.initialOrder];
    this.cutPileIds = [];
    this.fannedIds = [];
    this.tableIds = [];
    this.jumperAirIds = [];
    this.heldCardId = null;
    this.heldFromZone = null;
    this.shuffleActive = false;
    this.shuffleCount = 0;
    this.selectedCardId = null;

    for (const id of this.initialOrder) {
      const card = this.cardsById.get(id);
      card.zone = CARD_ZONES.IN_DECK;
      card.faceUp = false;
      card.reversed = false;
      card.tableRotation = 0;
      card.tableOrder = 0;
      card.drawnAt = 0;
      card.jumperOrigin = false;
    }

    this.assertInvariants();
    return this.deckIds.length;
  }

  /**
   * Verifies strict conservation & uniqueness of every card across all zones.
   */
  assertInvariants() {
    const seen = new Set();
    const checkList = (ids, expectedZone) => {
      for (const id of ids) {
        if (!this.cardsById.has(id)) {
          throw new Error(`Unknown card id in ${expectedZone}: ${id}`);
        }
        if (seen.has(id)) {
          throw new Error(`Duplicate card detected across zones: ${id}`);
        }
        const card = this.cardsById.get(id);
        if (card.zone !== expectedZone) {
          throw new Error(`Card ${id} zone mismatch: expected ${expectedZone}, got ${card.zone}`);
        }
        seen.add(id);
      }
    };

    checkList(this.deckIds, CARD_ZONES.IN_DECK);
    checkList(this.cutPileIds, CARD_ZONES.CUT_PILE);
    checkList(this.fannedIds, CARD_ZONES.FANNED);
    checkList(this.jumperAirIds, CARD_ZONES.JUMPER_AIR);
    checkList(this.tableIds, CARD_ZONES.ON_TABLE);

    if (this.heldCardId !== null) {
      checkList([this.heldCardId], CARD_ZONES.HELD);
    }

    if (seen.size !== this.cardsById.size) {
      throw new Error(
        `Card conservation violated: tracked ${seen.size} cards, expected ${this.cardsById.size}`
      );
    }
  }
}
