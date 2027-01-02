import { openBookSpot } from './render/books-prop.js?v=116';
import '../table/reading-copy.js?v=1';
import * as reader from '../table/reader.js?v=98';
import { createDemo } from './demo.js?v=107';
import { loadDeckManifest, DECK_CATALOG } from './data/deck-registry.js?v=470';
import { createPlaceholderTarotDeck } from './data/deck-tarot-78.js?v=59';
import { getSpreadById } from './data/spreads.js?v=210';
import { MONTHS, opensOn, nightNow, loadNights, saveNights, twelveStatus, twelveNudge, twelveStory } from '../table/twelve.js?v=152';
import { showEventIntro, heardIntro } from '../table/event-intro.js?v=57';
import { getCardMeaning } from './data/rws-meanings.js?v=59';
import { renderDeckShop } from './data/shop.js?v=66';
import { DeckModel, CARD_ZONES } from './engine/deck-model.js?v=279';
import { DeckPhysicsSim, setCardSize, CARD_W, CARD_H, CARD_T } from './engine/physics-sim.js?v=312';
import { READING_FRAMES, GENERAL_READING_FRAME, buildCardReadingRequest } from './engine/tarot-reader.js?v=66';
import { WebGLDeckRenderer } from './render/webgl-renderer.js?v=365';
import { createRuneCast } from '../table/runes.js?v=27';
import { BAGS, isBag } from '../table/bags.js';
import { DeckGestureController } from './input/gesture-controller.js?v=324';
import { MotionShakeController } from './input/motion-sensor.js?v=59';
import { CardAudioEngine } from './audio/card-audio.js?v=63';
import { initAccount } from '../table/account.js?v=50';
import { initMembership } from '../table/membership.js?v=7';
import { TableDrawerController } from '../table/drawer.js?v=693';
import { isFavorite, toggleFavorite } from '../table/favorites.js?v=2';
import { recordRecent } from '../table/recents.js?v=119';
import { featuredDeck, pulledToday, markPulled, dayCard, saveDayCard } from '../table/daily.js?v=121';
import { TABLE_TOOLS } from '../table/tools.js?v=577';
import { refreshDiceBox } from '../table/wood.js?v=250';
import { addChart, initChartRow } from '../sky/chart-reading.js?v=6';
import { TableMats } from './render/table-mats.js?v=361';
import { initShareSpread } from './share-spread.js?v=344';
import { initJournal } from '../journal/journal.js?v=316';
import { initJournalSync } from '../journal/sync.js?v=2';
import { setSkyMoment, resetSkyMoment } from '../sky/sky-date.js?v=215';
import { createCrowProp } from './render/crow-prop.js?v=307';
import { LIMITS } from '../table/sitting.js?v=223';
import { initWick } from '../table/wick.js?v=320';
import { initMakeRoom } from '../table/make-room.js?v=4';
import { initMoonRitual } from '../ritual/moon.js?v=8';
import { initHomeScreenAsk } from '../table/home-screen.js?v=95';
import { getToolById, getToolWorldSize, findOpenTableSpot, getDefaultTableTools } from '../table/tools.js?v=577';

function escapeHtml(str) {
  return String(str == null ? '' : str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

async function initTarotCards() {
  const stageEl = document.getElementById('stage');
  const canvas = document.getElementById('deck-canvas');
  const fallbackEl = document.getElementById('webgl-fallback');
  const deckSelect = document.getElementById('deck-select');
  const spreadCounterEl = document.getElementById('spread-counter');
  const btnRead = document.getElementById('btn-read');
  const fabSlotRead = document.getElementById('fab-slot-read');
  const intensityFill = document.getElementById('intensity-fill');
  const shuffleCueEl = document.getElementById('shuffle-cue');
  const auroraFrameEl = document.getElementById('aurora-frame');
  const toastEl = document.getElementById('toast-hint');

  const fabCluster = document.getElementById('fab-cluster');
  const btnActiveSpread = document.getElementById('btn-active-spread');
  const activeSpreadNameEl = document.getElementById('active-spread-name');
  const btnFabActions = document.getElementById('btn-fab-actions');
  const traySpreads = document.getElementById('tray-spreads');
  const spreadButtons = Array.from(traySpreads.querySelectorAll('[data-spread]'));
  const nightsBtn = traySpreads.querySelector('[data-spread="twelve-nights"]');
  if (nightsBtn) nightsBtn.hidden = !nightNow();
  const trayActions = document.getElementById('tray-actions');
  const trayGather = document.getElementById('tray-gather');

  let activeSpreadId = 'free';

  const btnHand = document.getElementById('btn-hand');
  const labelHand = document.getElementById('label-hand');
  const btnBridge = document.getElementById('btn-bridge');
  const btnAgitate = document.getElementById('btn-agitate');
  const btnCut = document.getElementById('btn-cut');
  const labelCut = document.getElementById('label-cut');
  const btnFan = document.getElementById('btn-fan');
  const labelFan = document.getElementById('label-fan');
  const btnDraw = document.getElementById('btn-draw');
  const btnGather = document.getElementById('btn-gather');
  const labelFabGather = document.getElementById('label-fab-gather');
  const btnReset = document.getElementById('btn-reset');
  const btnGatherAll = document.getElementById('btn-gather-all');
  let restingSettleUntil = 0; // resting decks are only stepped while their cards fly home
  // The sweep: how high the decks are being held, and how far a flick has carried them off
  const sweep = { want: 0, up: 0, away: 0, dir: null, then: null };
  const btnSettings = document.getElementById('btn-settings');
  const btnSettingsClose = document.getElementById('btn-settings-close');
  const settingsPopover = document.getElementById('settings-popover');
  const btnSound = document.getElementById('btn-sound');
  const btnMotion = document.getElementById('btn-motion');
  const btnReducedMotion = document.getElementById('btn-reduced-motion');
  const btnHelp = document.getElementById('btn-help');
  const btnHelpClose = document.getElementById('btn-help-close');
  const helpPopover = document.getElementById('gesture-help');

  // Share sends the deck that's out, so whoever opens the link finds it on their table
  const sbShare = document.getElementById('sbShare');
  if (sbShare) {
    sbShare.hidden = false;
    sbShare.setAttribute('aria-label', 'Share this deck');
    sbShare.addEventListener('click', async () => {
      const tool = deckOnTable && ALLOWED_DECK_IDS.has(activeDeckId) ? getToolById(activeDeckId) : null;
      const url = `${location.origin}/${tool ? `?deck=${encodeURIComponent(activeDeckId)}` : ''}`;
      const text = tool ? `Read with me using the ${tool.label} deck on Divinary.` : 'Read tarot with me on Divinary.';
      if (navigator.share) {
        navigator.share({ title: 'Divinary', text, url }).catch(() => {});
        return;
      }
      try {
        await navigator.clipboard.writeText(url);
        showOneTimeTip(`share${Date.now()}`, tool ? 'Link to this deck copied.' : 'Link copied.', 2600);
      } catch (_) { window.prompt('Copy this link', url); }
    });
  }

  // Part 1: Short 5-step guided first pull (start -> shuffle -> draw -> turn -> meaning -> done)
  const gestureCoach = document.getElementById('gesture-coach');
  const coachAnchor = document.getElementById('coach-anchor');
  const coachScenes = Array.from(gestureCoach.querySelectorAll('.coach-scene'));
  const onboardLine1 = document.getElementById('onboard-line-1');
  const onboardLine2 = document.getElementById('onboard-line-2');

  // Tactile Peeking Meaning Card (free, no AI, no limit)
  const meaningScrimEl = document.getElementById('meaning-scrim');
  const meaningSheetEl = document.getElementById('meaning-sheet');
  const meaningHandleEl = document.getElementById('meaning-handle');
  const meaningBodyEl = document.getElementById('meaning-body');
  const meaningTitleEl = document.getElementById('meaning-title');
  const meaningOrientTagEl = document.getElementById('meaning-orient-tag');
  const meaningPosTagEl = document.getElementById('meaning-pos-tag');
  const meaningKeywordsEl = document.getElementById('meaning-keywords');
  const meaningTextEl = document.getElementById('meaning-text');
  const meaningAdviceEl = document.getElementById('meaning-advice');
  const meaningSubtitleEl = document.getElementById('meaning-subtitle');
  const meaningGuideNoteEl = document.getElementById('meaning-guide-note');

  let meaningState = 'hidden'; // 'hidden' | 'peek' | 'expanded'
  let activeMeaningCardId = null;
  let meaningStandalone = false;

  // Part 2: Shared Reading Drawer (matching Mystic Dice markup & /api/reading)
  const readingBackdrop = document.getElementById('reading-backdrop');
  const btnReadingClose = document.getElementById('btn-reading-close');
  const readingDrawerTitle = document.getElementById('reading-drawer-title');
  const readingLensEl = document.getElementById('reading-lens');
  const qIn = document.getElementById('q');
  const qClr = document.getElementById('qclr');
  const qMic = document.getElementById('qmic');
  const lensSel = document.getElementById('lensSel');
  const readingTitleEl = document.getElementById('readingTitle');
  const readingBudgetEl = document.getElementById('readingBudget');
  const readBtn = document.getElementById('readBtn');
  const readingFacedownBanner = document.getElementById('reading-facedown-banner');
  const readingFacedownText = document.getElementById('reading-facedown-text');
  const btnRevealAll = document.getElementById('btn-reveal-all');
  const storyEl = document.getElementById('story');
  const voiceBarEl = storyEl.querySelector('.voicebar');
  const voiceBtn = document.getElementById('voice');
  const loaderEl = document.getElementById('loader');
  const ldTxtEl = document.getElementById('ldTxt');
  const meaningSummaryBox = document.getElementById('meaning');
  const mOutEl = document.getElementById('mOut');
  const mErrEl = document.getElementById('mErr');
  const storyBodyEl = document.getElementById('storyBody');
  const ownerResetEl = document.getElementById('ownerReset');
  const ownerNoticeEl = document.getElementById('ownerNotice');

  // ---------- Part 1: Short Ritual Guide & One-Time Tips State ----------
  const GUIDE_KEY = 'mm_tarot_guide_v7';
  const TIPS_KEY = 'mm_tarot_tips_v1';

  // The walkthrough is the app's own voice: it teaches the moves, each one by doing it, and then the crow comes in
  // for the readings (docs/VOICE.md). start (a first visit, before anything is said) -> arrange-deck -> shuffle ->
  // setdown (only if the deck is in hand) -> draw -> turn -> meaning -> setcard -> gather -> done
  const desktopHoverMedia = window.matchMedia('(hover: hover) and (pointer: fine)');
  let desktopInput = desktopHoverMedia.matches;
  let tableDrawer = null;
  let guideStep = 'start';
  let guideCardId = null; // the card it teaches with
  let guideShuffles = 0;  // the shuffle count when that step began
  let guideDeckMoveStart = null;
  try {
    if (window.localStorage.getItem(GUIDE_KEY) === 'done') {
      guideStep = 'done';
    }
  } catch {
    // ignore private-mode storage errors
  }

  let tipsSeen = {
    secondCard: false,
    thirdCard: false,
    firstPickUp: false,
    manyCards: false,
    jumper: false,
    holdDeck: false,
  };
  try {
    const rawTips = window.localStorage.getItem(TIPS_KEY);
    if (rawTips) {
      const parsed = JSON.parse(rawTips);
      if (parsed && typeof parsed === 'object') {
        for (const k of Object.keys(tipsSeen)) {
          tipsSeen[k] = Boolean(parsed[k]);
        }
      }
    }
  } catch {
    // ignore storage errors
  }

  let shuffleAdvanceTimer = null;
  let meaningOpenTimer = null;
  let pointerDownOnCanvas = false;

  function saveGuideDone() {
    try {
      window.localStorage.setItem(GUIDE_KEY, 'done');
    } catch {
      // ignore
    }
  }

  // The first time a card flies out of a shuffle, say what it is
  function explainJumperOnce() {
    if (tipsSeen.jumper || guideStep !== 'done' || crowTalking()) return;
    tipsSeen.jumper = true;
    saveTips();
    setTimeout(() => showToast('A card jumped out: that\u2019s a jumper. It\u2019s asking to be read, so turn it over.', 5200), 700);
  }

  function saveTips() {
    try {
      window.localStorage.setItem(TIPS_KEY, JSON.stringify(tipsSeen));
    } catch {
      // ignore
    }
  }

  function clearGuideTimers() {
    if (shuffleAdvanceTimer) {
      clearTimeout(shuffleAdvanceTimer);
      shuffleAdvanceTimer = null;
    }
    if (meaningOpenTimer) {
      clearTimeout(meaningOpenTimer);
      meaningOpenTimer = null;
    }
  }

  function isGuideActive() {
    return guideStep !== 'done';
  }
  // While he is talking them through a reading, the table's own pop-up tips keep quiet
  function crowTalking() {
    return firstSit || Boolean(wick?.sitting);
  }

  // Shuffling is done when they have, and then stopped for a moment
  const guideShuffled = () => model.shuffleCount !== guideShuffles;
  function scheduleAdvanceAfterShuffle(delayMs = 1000) {
    if (guideStep !== 'shuffle') return;
    if (shuffleAdvanceTimer) clearTimeout(shuffleAdvanceTimer);
    shuffleAdvanceTimer = setTimeout(() => {
      shuffleAdvanceTimer = null;
      if (guideStep !== 'shuffle' || !guideShuffled()) return;
      if (pointerDownOnCanvas || sim.shuffleAnim.liveScrubEnergy > 0.1) { scheduleAdvanceAfterShuffle(600); return; }
      guideTo(sim.isInHand ? 'setdown' : 'draw');
    }, delayMs);
  }

  function notifyCardDrawnForGuide(card) {
    if (window.mmTrack) window.mmTrack('draw', activeDeckId);
    recordRecent(activeDeckId, TABLE_TOOLS);
    if (dailyId && activeDeckId === dailyId && activeSpreadId !== 'twelve-nights') { if (window.mmTrack) window.mmTrack('daily', dailyId); finishDaily(true); }
    if (guideStep === 'draw' && card) {
      guideCardId = card.id;
      guideTo('turn');
    }
  }

  function guideTo(step) {
    clearGuideTimers();
    guideStep = step;
    if (step === 'shuffle') guideShuffles = model.shuffleCount;
    updateOnboardingUi();
    updateHud();
  }

  // Steps that move on when the table changes (set down, card set back down, cards gathered)
  function guideWatch() {
    if (guideStep === 'shuffle' && guideShuffled() && !shuffleAdvanceTimer) scheduleAdvanceAfterShuffle(1200);
    else if (guideStep === 'setdown' && !sim.isInHand) guideTo('draw');
    else if (guideStep === 'setcard' && !sim.isInspectingCard) guideTo('gather');
    else if (guideStep === 'gather' && !cardsOnTable() && !shuffleAdvanceTimer) shuffleAdvanceTimer = setTimeout(finishGuide, 1000);
  }

  /** Shows how the table works, from the top. Used on a first visit, and again whenever someone asks for it. */
  // The walkthrough plays itself (demo.js): the table shows each move until they tap Next
  let demo = null;
  function startGuide() {
    const bag = getToolById(activeDeckId)?.kind === 'bag';
    if (!deckOnTable || bag) placeTool(bag ? 'rws-1909' : activeDeckId || 'rws-1909');
    if (tableDrawer?.isOpen) tableDrawer.close();
    if (sim.isInspectingCard) sim.setInspectedCard(null);
    if (sim.isInHand) actions.setViewMode('table');
    if (cardsOnTable()) actions.gatherAll();
    if (activeSpreadId !== 'free') actions.selectSpread('free');
    clearGuideTimers();
    guideStep = 'demo';
    updateOnboardingUi();
    updateHud();
    demo ||= createDemo({
      actions, deck: () => model, table: () => sim, renderer, stage: stageEl,
      drawer: () => tableDrawer, home: () => centerSpot(activeDeckId), ready: () => deckOnTable && !deckLoading && model.getRemainingDeckCount() > 1, // a fanned deck counts
      settle: () => updateHud(), done: () => finishGuide(),
    });
    demo.start();
  }

  /** The end of it, or "Skip" at any point. On a first visit the crow comes in next. */
  function finishGuide() {
    if (guideStep === 'done') return;
    clearGuideTimers();
    demo?.stop();
    guideStep = 'done';
    guideCardId = null;
    model.upright = false;
    if (sim.isInspectingCard) sim.setInspectedCard(null);
    if (sim.isInHand) actions.setViewMode('table');
    if (cardsOnTable()) actions.gatherAll();
    if (!firstSit) saveGuideDone();
    updateOnboardingUi();
    updateHud();
    if (firstSit) setTimeout(() => { if (firstSit) wick?.sit('welcome'); }, 1100);
  }

  function notifyCardTurnedFaceUpForGuide(card) {
    if (guideStep !== 'turn' || !card || !card.faceUp) return;
    guideTo('meaning');
  }

  let openTray = null; // 'spreads' | 'actions' | 'gather' | null

  function clearTrayHover(trayEl) {
    if (!trayEl) return;
    trayEl.querySelectorAll('.tray-item.is-hovered').forEach((el) => el.classList.remove('is-hovered'));
  }

  function setOpenTray(which) {
    openTray = which;
    const spreadsOpen = which === 'spreads';
    const actionsOpen = which === 'actions';
    const gatherOpen = which === 'gather';
    traySpreads.hidden = !spreadsOpen;
    trayActions.hidden = !actionsOpen;
    trayGather.hidden = !gatherOpen;
    btnDraw.classList.toggle('is-open', spreadsOpen);
    btnDraw.setAttribute('aria-expanded', String(spreadsOpen));
    btnFabActions.classList.toggle('is-open', actionsOpen);
    btnFabActions.setAttribute('aria-expanded', String(actionsOpen));
    btnGather.classList.toggle('is-open', gatherOpen);
    if (!spreadsOpen) clearTrayHover(traySpreads);
    if (!actionsOpen) clearTrayHover(trayActions);
    if (!gatherOpen) clearTrayHover(trayGather);
    if (which) hideToast();
    updateOnboardingUi();
  }

  // Launch mode: one tool on the table at a time. Taking one out puts the current one back.
  // Flip to false when mixed decks are built; all the multi-tool code stays in.
  // Mixed decks are on: up to three decks, each keeps its own cards. ?mix=0 turns them off.
  const MIXED = new URLSearchParams(window.location.search).get('mix') !== '0';
  const ONE_TOOL = !MIXED;
  let refreshDrawerCta = () => {}; // set once the drawer exists
  const MAX_DECKS = 3;
  const parked = new Map(); // deckId -> { manifest, model, sim } for decks resting on the cloth
  const TABLE_STATE_KEY = 'mm_table_state_v1';
  const DECK_STORAGE_KEY = 'mm_tarot_deck_v1';
  const ALLOWED_DECK_IDS = new Set(DECK_CATALOG.filter((d) => !d.hiddenInDrawer).map((d) => d.id));
  let requestedDeckId = 'rws-1909'; // a first visit starts on a deck that is never limited
  let deckOnTable = true;
  try {
    const qpDeck = new URLSearchParams(window.location.search).get('deck');
    const rawTableState = window.localStorage.getItem(TABLE_STATE_KEY);
    const savedDeck = window.localStorage.getItem(DECK_STORAGE_KEY);
    if (qpDeck && ALLOWED_DECK_IDS.has(qpDeck)) {
      requestedDeckId = qpDeck;
      deckOnTable = true;
    } else if (rawTableState) {
      const parsed = JSON.parse(rawTableState);
      if (parsed && parsed.deckId === null) {
        deckOnTable = false;
        if (savedDeck && ALLOWED_DECK_IDS.has(savedDeck)) requestedDeckId = savedDeck;
      } else if (parsed && ALLOWED_DECK_IDS.has(parsed.deckId)) {
        requestedDeckId = parsed.deckId;
        deckOnTable = true;
      }
    } else if (savedDeck && ALLOWED_DECK_IDS.has(savedDeck)) {
      requestedDeckId = savedDeck;
    }
    // First-time guide starts on our Pocket deck; preserve explicit links and returning users' empty tables.
    if (ONE_TOOL && !(qpDeck && ALLOWED_DECK_IDS.has(qpDeck))) {
      const qpSet = new URLSearchParams(window.location.search).get('set');
      let tools = null;
      try { tools = JSON.parse(window.localStorage.getItem('mm_table_tools_v1') || 'null'); } catch (_) {}
      const firstGuide = guideStep === 'start' && !rawTableState && !savedDeck && !tools && !qpSet;
      if (!firstGuide && (['arcane', 'tarot', 'zodiac'].includes(qpSet) || !tools || tools.live === null)) deckOnTable = false;
    }
  } catch (_) {}

  // Today's deck waits on the table until its first pull. First visits get the guide instead,
  // and links that ask for a particular tool win.
  let dailyId = null, dailyEl = null;
  try {
    const q = new URLSearchParams(window.location.search);
    if (ONE_TOOL && guideStep === 'done' && !pulledToday() && !['deck', 'set', 'box'].some((k) => q.has(k))) {
      const id = featuredDeck(TABLE_TOOLS);
      if (id && ALLOWED_DECK_IDS.has(id)) { dailyId = requestedDeckId = id; deckOnTable = true; }
    }
  } catch (_) {}
  // A first visit: the opening words, the walkthrough (startGuide), then the crow (public/table/sitting.js).
  let firstSit = guideStep === 'start';
  if (firstSit) guideStep = 'done';
  let wick = null;
  const boxesOut = () => [
    ...tableTools.filter((t) => getToolById(t.id)?.kind === 'dice-box').map((t) => ({ x: t.x, y: t.y, ...getToolWorldSize(getToolById(t.id)) })),
    ...[window.__MM_ASTROLABE__?.spot, window.__MM_VOLVELLE__?.spot].filter(Boolean).map((p) => ({ x: p.x, y: p.y, w: 1.35, h: 1.35 })),
  ];
  let openDice = null; // opens a dice box that is out on the table
  // Set while the day's card is still to be pulled, so it follows whichever deck is chosen.
  let dayWanted = false;
  // The card keeps its slot once drawn; skipping the day takes the spread away with the banner.
  function finishDaily(drawn) {
    if (!dailyId) return;
    if (!drawn && activeSpreadId === 'daily') actions.selectSpread('free');
    dailyId = null;
    markPulled();
    if (dailyEl) dailyEl.remove();
  }
  function showDaily() {
    const tool = dailyId && getToolById(dailyId);
    if (!tool) return;
    dailyEl = document.createElement('div');
    dailyEl.className = 'daily-pill';
    dailyEl.setAttribute('role', 'status');
    const text = document.createElement('span');
    const name = document.createElement('strong');
    name.textContent = tool.label;
    name.textContent = `Today’s featured deck: ${tool.label}`;
    text.append('Draw your card of the day', name);
    const close = document.createElement('button');
    close.type = 'button';
    close.setAttribute('aria-label', 'Skip today’s card');
    close.textContent = '×';
    close.addEventListener('click', () => { dayWanted = false; finishDaily(); });
    dailyEl.append(text, close);
    (document.querySelector('main.stage') || document.body).appendChild(dailyEl);
    dayWanted = true;
    actions.selectSpread('daily');
  }

  function saveTableState(nextDeckId) {
    try {
      window.localStorage.setItem(TABLE_STATE_KEY, JSON.stringify({ deckId: nextDeckId || null }));
      if (nextDeckId && ALLOWED_DECK_IDS.has(nextDeckId)) {
        window.localStorage.setItem(DECK_STORAGE_KEY, nextDeckId);
      }
    } catch (_) {}
  }

  let deckManifest;
  let activeDeckId = requestedDeckId;
  try {
    deckManifest = await loadDeckManifest(activeDeckId);
    if (deckSelect) deckSelect.value = activeDeckId;
  } catch (err) {
    console.warn('Falling back to placeholder deck:', err);
    activeDeckId = 'placeholder';
    if (deckSelect) deckSelect.value = 'placeholder';
    deckManifest = { ...createPlaceholderTarotDeck(), backImageUrl: null, edgeRgb: [0.87, 0.79, 0.61] };
  }


  // Reading loader: a flat fan dance. Seven of the deck's backs flow from shape to shape like a card flourish:
  // a fan that breathes, a spinning wheel, a chain looping figure eights, a rolling wave, a wide spread, and back.
  (() => {
    const ld = document.getElementById('ldCards');
    if (!ld) return;
    while (ld.children.length < 7) ld.appendChild(document.createElement('i'));
    const cards = [...ld.querySelectorAll('i')];
    const N = cards.length;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const CW = 24;
    const CH = CW / 0.583;
    ld.style.perspective = '320px';
    cards.forEach((el) => {
      el.style.backfaceVisibility = 'visible';
      el.style.width = CW + 'px';
      el.style.marginLeft = -CW / 2 + 'px';
      el.style.bottom = 'auto';
      el.style.top = '50%';
      el.style.marginTop = -CH / 2 + 'px';
      el.style.transformOrigin = '50% 50%';
    });
    const D = Math.PI / 180;
    const u = (k) => (k / (N - 1)) * 2 - 1; // -1..1 across the cards
    const swim = (T, k, n = N) => Math.sin(T * 2.6 - k * (Math.PI * 2 / n)); // a beat that travels through the cards
    const shapes = [
      // a fan that breathes open and closed
      (k, T) => { const a = u(k) * (38 + 14 * Math.sin(T * 2.4)), R = 34; return { x: R * Math.sin(a * D), y: R - R * Math.cos(a * D) - 6, r: a }; },
      // a full wheel that turns
      (k, T) => { const a = (k / N) * 360 + T * 70, R = 22; return { x: R * Math.sin(a * D), y: -R * Math.cos(a * D), r: a }; },
      // kaleidoscope: cards radiate from the centre and the whole pattern turns in perfect unison, folding in and out
      (k, T) => { const a = (k / N) * 360 + T * 55, R = 14 + 6 * Math.sin(T * 2.6); return { x: R * Math.sin(a * D), y: -R * Math.cos(a * D), r: a + 180 + 30 * Math.sin(T * 2.6) }; },
      // butterfly: two mirrored fans flapping together
      (k, T) => { const side = k < N / 2 ? -1 : 1, j = side < 0 ? k : N - 1 - k, flap = 0.6 + 0.4 * Math.sin(T * 3.4); const a = side * (24 + j * 20) * flap; return { x: side * 8 + Math.sin(a * D) * 34, y: 30 - Math.cos(a * D) * 34, r: a }; },
      // house of cards: the cards turn sideways in 3D and lean in pairs, one lies flat across them, one more pair on top
      (k, T) => {
        const lean = 18, turn = 62, hgt = CH * Math.cos(lean * D), base = 28, sway = Math.sin(T * 1.8) * 1;
        const P = [
          [-17, base, lean, turn, 0], [-7, base, -lean, -turn, 0], [7, base, lean, turn, 0], [17, base, -lean, -turn, 0],
          [0, base - hgt / 2 - 2, 90, 0, 62],
          [-5, base - hgt - 4, lean, turn, 0], [5, base - hgt - 4, -lean, -turn, 0],
        ][k % 7];
        return { x: P[0] + sway, y: P[1], r: P[2], ry: P[3], rx: P[4] };
      },
      // the lift: the group gathers in a tight fan and one card rises high above them, turns, and settles
      (k, T) => { if (k === N - 1) { const ph = (T % 2.2) / 2.2, h = Math.sin(Math.min(1, ph / 0.8) * Math.PI); return { x: 0, y: -h * 30 - 4, r: h > 0 ? Math.min(1, ph / 0.8) * 360 : 0 }; } const a = u(k) * 16, R = 30; return { x: R * Math.sin(a * D), y: R - R * Math.cos(a * D) + 6, r: a }; },
      // snow globe: cards drift down like leaves, swaying and turning, then the swirl carries them back up — no card ever leaves
      (k, T) => { const ph = T * 0.55 + k * (Math.PI * 2 / N); return { x: u(k) * 34 + Math.sin(T * 1.5 + k * 1.3) * 10, y: -Math.cos(ph) * 34, r: Math.sin(T * 1.1 + k) * 50 + T * (k % 2 ? 40 : -40) }; },
      // kaleidoscope dance: two mirrored rings turning opposite ways, breathing in and out together
      (k, T) => { const ring = k % 2, a = (k / N) * 360 + (ring ? 1 : -1) * T * 70, R = (ring ? 26 : 14) + 5 * Math.sin(T * 3); return { x: R * Math.sin(a * D), y: -R * Math.cos(a * D), r: a + (ring ? 90 : -90) }; },
      // flying fish: the line glides along and every other card leaps out with a spin on alternating beats
      (k, T) => { const beat = Math.floor(T / 0.6), even = beat % 2 === k % 2, ph = (T % 0.6) / 0.6, leap = even ? Math.sin(ph * Math.PI) : 0; const x = u(k) * 44 + Math.sin(T * 0.9) * 10; return { x, y: -leap * 22 + Math.sin(T * 3 + k) * 2, r: even ? ph * 360 : Math.sin(T * 3 + k) * 8 }; },
    ];
    const HOLD = 1250;
    const MOVE = 650;
    const STEP = HOLD + MOVE;
    const ease = (p) => (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);
    const angleTo = (a, b) => { let d = (b - a) % 360; if (d > 180) d -= 360; if (d < -180) d += 360; return d; };
    // A different show every time: the scenes come in a fresh random order each time the loader appears
    let t0 = null;
    let order = [];
    const shuffleOrder = () => { order = shapes.map((_, j) => j); for (let j = order.length - 1; j > 0; j--) { const r = Math.floor(Math.random() * (j + 1)); [order[j], order[r]] = [order[r], order[j]]; } };
    const tick = (t) => {
      requestAnimationFrame(tick);
      if (!ld.offsetParent) { t0 = null; return; }
      if (t0 === null) { t0 = t; shuffleOrder(); }
      const el0 = still ? 0 : t - t0;
      const T = el0 / 1000;
      const step = Math.floor(el0 / STEP), i = order[step % order.length], next = order[(step + 1) % order.length];
      const into = el0 % STEP;
      cards.forEach((el, k) => {
        const A = shapes[i](k, T);
        let pose = A;
        // each card follows a beat behind the one before it, so shapes ripple into the next one
        const p = Math.min(1, Math.max(0, (into - HOLD - k * 45) / (MOVE - (N - 1) * 45)));
        if (p > 0) {
          const B = shapes[next](k, T);
          const e = ease(p);
          pose = { x: A.x + (B.x - A.x) * e, y: A.y + (B.y - A.y) * e - Math.sin(Math.PI * e) * 8, r: A.r + angleTo(A.r, B.r) * e, ry: (A.ry || 0) + ((B.ry || 0) - (A.ry || 0)) * e, rx: (A.rx || 0) + ((B.rx || 0) - (A.rx || 0)) * e };
        }
        el.style.transform = `translate(${pose.x.toFixed(1)}px, ${pose.y.toFixed(1)}px) rotateX(${(pose.rx || 0).toFixed(1)}deg) rotateZ(${pose.r.toFixed(1)}deg) rotateY(${(pose.ry || 0).toFixed(1)}deg)`;
        el.style.zIndex = k + 1;
        el.style.filter = '';
      });
    };
    requestAnimationFrame(tick);
  })();

  // Load a deck's back art before showing the deck, so the placeholder back never flashes.
  function preloadDeckBack(manifest) {
    const ld = document.getElementById('ldCards');
    if (ld) {
      const dm = (manifest && manifest.dimensionsMm) || {};
      ld.style.setProperty('--ld-ar', String((Number(dm.width) || 70) / (Number(dm.height) || 120)));
      if (manifest && manifest.backImageUrl) ld.style.setProperty('--ld-back', `url("${manifest.backImageUrl}")`);
      else ld.style.removeProperty('--ld-back');
    }
    if (!manifest || !manifest.backImageUrl) return Promise.resolve();
    const img = new Image();
    img.src = manifest.backImageUrl;
    manifest.__backImg = img;
    const ready = img.decode ? img.decode().catch(() => {}) : new Promise((r) => { img.onload = img.onerror = r; });
    return Promise.race([ready, new Promise((r) => setTimeout(r, 3000))]);
  }
  await preloadDeckBack(deckManifest);
  setCardSize(deckManifest && deckManifest.dimensionsMm);
  let model = new DeckModel(deckManifest);
  let sim = new DeckPhysicsSim(model);
  const audio = new CardAudioEngine();

  // Unlock iOS Safari Web Audio cleanly on first pointer interaction
  window.addEventListener('pointerdown', () => audio.unlock(), { once: true, passive: true });

  let renderer;
  try {
    renderer = new WebGLDeckRenderer(canvas, model, sim);
    renderer.setDeckVisible(deckOnTable);
  } catch (err) {
    console.error(err);
    fallbackEl.textContent = `Could not start 3D deck renderer: ${err && err.message ? err.message : err}. Try reloading the page.`;
    fallbackEl.hidden = false;
    return;
  }

  // Respect system prefers-reduced-motion initially
  const reducedMedia = window.matchMedia('(prefers-reduced-motion: reduce)');
  let reducedMotion = reducedMedia.matches;
  const syncReducedMotion = () => {
    sim.setReducedMotion(reducedMotion);
    btnReducedMotion.setAttribute('aria-pressed', String(reducedMotion));
    btnReducedMotion.textContent = reducedMotion ? 'Reduced' : 'Full';
  };
  syncReducedMotion();

  // Feed gentle pointer parallax & phone tilt into both the 3D foil/Spot-UV light angle and focused card gyro rock
  let hasGyroTilt = false;
  window.addEventListener(
    'deviceorientation',
    (e) => {
      if (reducedMotion || typeof e.gamma !== 'number' || typeof e.beta !== 'number') return;
      hasGyroTilt = true;
      const tx = Math.max(-1, Math.min(1, e.gamma / 30));
      const ty = Math.max(-1, Math.min(1, (e.beta - 42) / 30));
      renderer.setTiltLight(tx, -ty);
      if (typeof sim.setGyroTilt === 'function') {
        sim.setGyroTilt(tx * 0.28, ty * 0.22);
      }
    },
    { passive: true }
  );
  window.addEventListener(
    'pointermove',
    (e) => {
      if (reducedMotion || hasGyroTilt) return;
      const rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
      renderer.setTiltLight(nx * 0.85, -ny * 0.85);
    },
    { passive: true }
  );

  let toastTimer = null;
  let toastVisible = false;

  function hideToast() {
    clearTimeout(toastTimer);
    toastTimer = null;
    toastEl.classList.add('faded');
    toastVisible = false;
  }

  function showToast(msg, durationMs = 2800) {
    if (!msg) return;
    toastEl.textContent = msg;
    toastEl.classList.remove('faded');
    toastVisible = true;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.classList.add('faded');
      toastVisible = false;
    }, durationMs);
  }

  function showOneTimeTip(key, text, durationMs = 4200) {
    if (isGuideActive() || crowTalking()) return false;
    if (tipsSeen[key]) return false;
    tipsSeen[key] = true;
    saveTips();
    showToast(text, durationMs);
    return true;
  }

  function checkTableTips() {
    if (isGuideActive()) return;
    const tableCount = model.tableIds.length;
    const remaining = model.getRemainingDeckCount();
    if (tableCount >= 10 || remaining <= 5) {
      if (showOneTimeTip('manyCards', bagged() ? `Tap Gather to return the ${noun()} to the bag.` : 'Tap Gather to restack the deck.', 4200)) return;
    }
    if (tableCount >= 3) {
      if (showOneTimeTip('thirdCard', bagged() ? `Ready? Read your ${noun()}.` : 'Ready? Read your cards.', 4200)) return;
    }
    if (tableCount >= 2) {
      showOneTimeTip('secondCard', bagged() ? `Drag ${noun()} to arrange them however you like.` : 'Drag cards to arrange them however you like.', 4200);
    }
  }

  function positionCoachAnchor(anchor) {
    const stageRect = stageEl.getBoundingClientRect();
    const w = stageRect.width || window.innerWidth;
    const h = stageRect.height || window.innerHeight;
    let x = w * 0.5;
    let y = h * 0.3;

    if (anchor === 'deck' && sim.isInHand) {
      const h = sim.getInHandPose();
      const pt = renderer.projectWorldToScreen(h.x, h.y, h.z + 0.4);
      x = pt.x - stageRect.left;
      y = pt.y - stageRect.top;
    } else if (anchor === 'deck') {
      const da = sim.getDeckAnchor();
      const deckMidZ = Math.max(0.2, model.deckIds.length * 0.0115 * 0.65);
      const pt = renderer.projectWorldToScreen(da.x, da.y, deckMidZ);
      x = pt.x - stageRect.left;
      y = pt.y - stageRect.top;
    } else if (anchor === 'cloth') { // bare table, clear of a deck held up in the middle
      x = w * 0.8;
      y = h * 0.48;
    } else if (anchor === 'tableCard') {
      const lastId = guideCardId || model.tableIds.find((id) => !model.getCard(id).faceUp) || model.tableIds[model.tableIds.length - 1];
      const b = lastId ? sim.bodies.get(lastId) : null;
      if (b) {
        const pt = renderer.projectWorldToScreen(b.tableX, b.tableY, 0.25);
        x = pt.x - stageRect.left;
        y = pt.y - stageRect.top;
      } else {
        x = w * 0.5;
        y = h * 0.55;
      }
    }

    const rx = Math.round(x);
    const ry = Math.round(y);
    if (coachAnchor._lastX !== rx) {
      coachAnchor._lastX = rx;
      coachAnchor.style.left = `${rx}px`;
    }
    if (coachAnchor._lastY !== ry) {
      coachAnchor._lastY = ry;
      coachAnchor.style.top = `${ry}px`;
    }
  }

  function guideLocksDrawer() {
    return deckOnTable && guideStep !== 'done' && guideStep !== 'demo'; // the demo opens the drawer itself
  }

  // The moves as pictures, with nothing said: a hand showing one over the thing it is for. The app does this when someone
  // has stalled in the middle of one of the crow's readings, so he never has to explain a control.
  const HANDS = { shuffle: ['shuffle', 'deck'], set: ['turn-card', 'cloth'], turn: ['swipe-card', 'tableCard'], open: ['turn-card', 'tableCard'] };
  let handShown = null;
  function showHand(name) {
    if (name === handShown) return;
    handShown = name;
    if (name === 'turn' && desktopInput) { hoverCardId = model.tableIds.find((id) => !model.getCard(id).faceUp) || null; updateDesktopCardControls(); }
    updateOnboardingUi();
  }

  function guideWords() {
    const mouse = desktopInput && (typeof window === 'undefined' || window.innerWidth >= 700);
    switch (guideStep) {
      case 'arrange-deck': return [`${mouse ? 'Click' : 'Press'} and hold the deck, then slide it up.`, 'That makes room for your cards.', 'hold-move', 'deck'];
      case 'shuffle': return ['Slide back and forth on the deck to shuffle.', 'Keep going as long as you like.', 'shuffle', 'deck'];
      case 'setdown': return [`${mouse ? 'Click' : 'Tap'} the table to set the deck down.`, '', null, 'deck'];
      case 'draw': return [`${mouse ? 'Click' : 'Tap'} Draw to take a card.`, '', null, 'deck'];
      case 'turn': return mouse ? ['Click the flip icon to turn the card over.', '', null, 'tableCard'] : ['Start on the card, then swipe quickly left or right to flip it.', '', 'swipe-card', 'tableCard'];
      case 'meaning': return [`${mouse ? 'Click' : 'Tap'} the card to see its meaning.`, '', 'turn-card', 'tableCard'];
      case 'setcard': return ['Pull the panel up to read more.', `Then ${mouse ? 'click' : 'tap'} the table to set the card down.`, null, 'deck'];
      case 'gather': return ['Gather brings your cards back to the deck.', '', null, 'deck'];
      default: return null;
    }
  }

  function updateOnboardingUi() {
    sim.setCoachDemo(null);
    const handle = document.getElementById('drawer-handle');
    const drawerLocked = guideLocksDrawer();
    if (handle) handle.disabled = drawerLocked;
    if (drawerLocked && tableDrawer?.isOpen) tableDrawer.close();

    const words = deckOnTable ? guideWords() : null;
    const hand = !words && deckOnTable && !(handShown === 'turn' && desktopInput) ? HANDS[handShown] : null;
    // Only what is being taught is in play. The buttons come out for the two steps that need one.
    stageEl.classList.toggle('guide-lock', Boolean(words));
    if (words) stageEl.dataset.guide = guideStep; else delete stageEl.dataset.guide;
    let skipBtn = document.getElementById('guide-skip');
    if (!skipBtn) {
      skipBtn = document.createElement('button');
      skipBtn.type = 'button';
      skipBtn.id = 'guide-skip';
      skipBtn.textContent = 'Skip';
      skipBtn.setAttribute('aria-label', 'Skip the walkthrough');
      skipBtn.addEventListener('click', () => finishGuide());
      stageEl.appendChild(skipBtn);
    }
    skipBtn.hidden = !words;

    if (!words && !hand) {
      gestureCoach.hidden = true;
      return;
    }
    const [line1, line2, scene, anchor] = words || ['', '', ...hand];
    if (onboardLine1.textContent !== line1) onboardLine1.textContent = line1;
    if (onboardLine2.textContent !== line2) onboardLine2.textContent = line2;
    onboardLine2.hidden = !line2;
    onboardLine1.parentElement.hidden = !line1;
    coachAnchor.dataset.anchor = anchor;
    gestureCoach.dataset.anchor = anchor;
    positionCoachAnchor(anchor);

    const paused =
      pointerDownOnCanvas ||
      Boolean(openTray) ||
      !settingsPopover.hidden ||
      !helpPopover.hidden ||
      meaningState === 'expanded' ||
      !readingBackdrop.hidden;

    gestureCoach.hidden = false;
    gestureCoach.classList.toggle('is-paused', paused);

    for (const sceneEl of coachScenes) {
      sceneEl.hidden = !(scene && sceneEl.dataset.scene === scene);
    }
  }

  // Each night's card is kept where it lands, and goes in the journal the first time it is turned.
  function keepNights() {
    const now = activeSpreadId === 'twelve-nights' && deckOnTable && nightNow();
    if (!now) return;
    const saved = loadNights(now.year);
    for (const [i, id] of sim.getSpreadRenderState()?.occupied || []) {
      const card = model.getCard(id), n = i + 1;
      if (!card || card.zone !== 'on-table' || n > now.night) continue;
      let night = saved.nights[n];
      // A new card laid on the month takes the old one's place, as with the card of the day
      if (!night || night.id !== id || night.deck !== activeDeckId) {
        if (Object.values(saved.nights).some((other) => other.id === id && other.deck === activeDeckId)) continue; // moved, not drawn
        saved.deck = activeDeckId;
        night = saved.nights[n] = { id, deck: activeDeckId, reversed: card.reversed, seen: false }; // each night may come from its own deck
        saveNights(saved);
      }
      if (night.id === id && night.deck === activeDeckId && card.faceUp && !night.seen && journalReady) {
        night.seen = true;
        const reading = String(getCardMeaning(card)?.[card.reversed ? 'reversed' : 'upright'] || '');
        night.text = (reading.match(/^.*?[.!?](?=\s|$)/) || [reading])[0];
        saveNights(saved);
        readingJournal.record({ spread: { id: 'twelve-nights', name: 'Twelve Nights' }, entries: collectTableEntriesForReading().entries.filter((e) => e.slotIndex === i).map((e) => ({ ...e, slotLabel: MONTHS[i] })) });
      }
    }
  }
  /** Lays the live deck's own nights back on their months. */
  function layNights(saved) {
    for (const [n, night] of Object.entries(saved.nights)) {
      if (night.deck !== activeDeckId) continue;
      const at = model.deckIds.indexOf(night.id);
      if (at < 0) continue;
      model.deckIds.push(...model.deckIds.splice(at, 1));
      model.getCard(night.id).reversed = night.reversed;
      const card = model.drawTopCard({ faceUp: night.seen, force: true });
      if (!card) continue;
      sim.wantedSlot = Number(n) - 1;
      sim.placeDrawnCard(card.id, sittingSpot());
      card.faceUp = night.seen;
    }
  }
  // A month whose deck is away is held by the mat itself: a picture of the card, where it was laid.
  const keptArt = new Map(), keptDecks = new Map();
  const deckFile = (deck) => {
    if (!keptDecks.has(deck)) keptDecks.set(deck, fetch(`/cards/decks/${deck}/manifest.json`).then((r) => (r.ok ? r.json() : null)).catch(() => null));
    return keptDecks.get(deck);
  };
  function keptPicture(night) {
    const key = `night:${night.deck}:${night.id}:${night.seen ? (night.reversed ? 'r' : 'u') : 'back'}`;
    if (keptArt.has(key)) return keptArt.get(key);
    const art = { key, canvas: null, name: '' };
    keptArt.set(key, art);
    deckFile(night.deck).then((file) => {
      const card = file?.cards?.find((c) => c.id === night.id);
      const src = night.seen ? card?.image : file?.back?.image;
      art.name = card?.name || card?.title || '';
      if (!src) return;
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = 300; canvas.height = Math.round(300 * (sim.cardH || 1.72) / (sim.cardW || 1));
        const g = canvas.getContext('2d');
        g.beginPath(); g.roundRect(0, 0, canvas.width, canvas.height, 16); g.clip();
        if (night.seen && night.reversed) { g.translate(canvas.width, canvas.height); g.rotate(Math.PI); }
        const fit = Math.max(canvas.width / img.width, canvas.height / img.height);
        g.drawImage(img, (canvas.width - img.width * fit) / 2, (canvas.height - img.height * fit) / 2, img.width * fit, img.height * fit);
        art.canvas = canvas;
        syncKeptNights();
      };
      img.src = `/cards/decks/${night.deck}/${src}`;
    });
    return art;
  }
  const nightAway = (night) => !(deckOnTable && night.deck === activeDeckId) && !parked.has(night.deck);
  function syncKeptNights() {
    if (!renderer.mats) return;
    const now = activeSpreadId === 'twelve-nights' && nightNow();
    const slots = now ? getSpreadById('twelve-nights').slots : [];
    renderer.mats.kept = now ? Object.entries(loadNights(now.year).nights).filter(([, night]) => nightAway(night)).flatMap(([n, night]) => {
      const art = keptPicture(night), slot = slots[n - 1];
      return art.canvas && slot ? [{ slot: `night${n}`, key: art.key, canvas: art.canvas, x: slot.x, y: slot.y, w: sim.cardW, h: sim.cardH, rot: 0, alpha: 1, month: Number(n) }] : [];
    }) : [];
  }
  // A seasonal ritual they've joined leaves its object on the table; tapping it tells the story again.
  // It takes the candle's place: the candle is put by once, and comes back when the season is over.
  const CANDLE_BY = 'mm_event_candle';
  let eventStory = null;
  const noted = (v) => { try { if (v === undefined) return localStorage.getItem(CANDLE_BY) || ''; if (v) localStorage.setItem(CANDLE_BY, v); else localStorage.removeItem(CANDLE_BY); } catch { /* private window */ } return ''; };
  // Fixed places on the cloth, so the censer and a returning candle stay put when the table is moved or zoomed.
  // On a phone the upper left is just inside the edge of the resting view; `lower` is for when a candle is there too.
  const candleRestingSpot = (lower = false) => (innerWidth >= 700 ? { x: -3.6, y: lower ? 0.6 : 3 } : { x: -1.75, y: lower ? 0.3 : 2.65 });
  function syncEventObject() {
    const now = nightNow();
    // midnight passing with the mat out opens the next month without setting it out again
    if (now && activeSpreadId === 'twelve-nights') { const spread = getSpreadById('twelve-nights'); if (spread.open !== now.night) openNights(spread, now.night); }
    if (now && eventStory?.season !== now.year) eventStory = twelveStory(now.year);
    const joined = now && guideStep === 'done' && heardIntro(eventStory);
    const by = noted();
    if (!now && by && candleApi) { // the season is over: the candle goes back
      if (by.endsWith(':had') && !candleApi.state) { const at = candleRestingSpot(); candleApi.place(at.x, at.y, 'Release', true); }
      noted(null);
    }
    if (!joined) { renderer.setCenser(null); return; }
    if (candleApi && !by.startsWith(`${eventStory.season}:`)) {
      noted(`${eventStory.season}:${candleApi.state ? 'had' : 'none'}`);
      if (candleApi.state) { candleWas = null; candleApi.remove(); candleApi.save(); }
    }
    // In the empty middle of its own mat, otherwise where the candle stood; a candle they set out again keeps its spot
    const candle = candleApi?.state;
    const at = activeSpreadId === 'twelve-nights' ? { x: 0, y: candle ? -6.2 : -4.9 } : candleRestingSpot(Boolean(candle));
    if (at) renderer.setCenser({ x: at.x, y: at.y });
  }
  // One card a night: the months still to come are shut on the mat, and each says when it opens
  function openNights(spread, night) {
    spread.open = night;
    spread.slots.forEach((s, i) => { s.locked = i < night ? null : opensOn(i + 1); });
  }
  const whyShut = (month) => `${MONTHS[month]} opens on ${opensOn(month + 1).replace('Dec', 'December').replace('Jan', 'January')}. One card a night.`;
  // A deck with a weekly limit wears its count, so running out is never a surprise
  const leftTags = new Map();
  function mindLeft() {
    const out = new Map();
    const covered = !globalThis.mmDraws?.allowance || sim.isInHand || sim.isInspectingCard || tableDrawer?.isOpen || isGuideActive() || meaningState !== 'hidden' ||
      !readingBackdrop.hidden || document.querySelector('dialog[open], .journal-book:not([hidden]), body > .sky, .sheet-backdrop.is-open');
    if (!covered) for (const d of [...(deckOnTable ? [{ sim, model }] : []), ...parked.values()]) {
      const id = d.model.manifest?.id, left = id ? globalThis.mmDraws.allowance(id) : null;
      // said once it is getting close: three or fewer, and then none
      if (left !== null && left <= 3 && !out.has(id)) out.set(id, { d, left });
    }
    for (const [id, tag] of leftTags) if (!out.has(id)) { tag.remove(); leftTags.delete(id); }
    for (const [id, { d, left }] of out) {
      let tag = leftTags.get(id);
      if (!tag) {
        tag = document.createElement('button');
        tag.type = 'button';
        tag.className = 'deck-left';
        tag.addEventListener('click', () => globalThis.mmDraws.explain(id, d.model.manifest.name || 'This deck'));
        document.body.appendChild(tag);
        leftTags.set(id, tag);
      }
      const words = left ? `${left} free ${left === 1 ? 'draw' : 'draws'} left` : 'Back Monday';
      if (tag.textContent !== words) { tag.textContent = words; tag.classList.toggle('is-out', !left); }
      const home = d.sim.getDeckHome(), at = renderer.projectWorldToScreen(home.x, home.y - CARD_H * 0.5, 0);
      tag.style.transform = `translate(${Math.round(at.x)}px, ${Math.round(at.y)}px) translate(-50%, -50%)`;
    }
  }
  /** The story, from the object or the drawer: it can set the mat out if it isn't already. */
  function tellEvent() {
    const now = nightNow();
    if (!now) return;
    const story = twelveStory(now.year), out = activeSpreadId === 'twelve-nights';
    showEventIntro(story, out ? {} : { onBegin: openTwelve, started: heardIntro(story) });
  }
  /** A tap on one of the mat's own cards says what it is, and can take it off so another is drawn. */
  function askKeptNight(month) {
    const now = nightNow(), night = now && loadNights(now.year).nights[month];
    if (!night || document.querySelector('.ask-sheet')) return;
    const title = night.seen ? `${MONTHS[month - 1]}: ${keptPicture(night).name}` : `${MONTHS[month - 1]}’s card`;
    ask({ title, text: night.seen ? night.text || '' : 'It hasn’t been turned over yet.', keep: 'Keep it', away: 'Remove it' }, () => {
      const saved = loadNights(now.year);
      delete saved.nights[month];
      saveNights(saved);
      syncResting();
      updateHud();
    });
  }
  function ask({ title, text, keep, away }, onAway, onKeep = () => {}) {
    const sheet = document.createElement('dialog');
    sheet.className = 'ask-sheet';
    sheet.setAttribute('aria-labelledby', 'ask-title');
    sheet.innerHTML = '<h2 id="ask-title"></h2><p></p><div><button type="button" value="keep"></button><button type="button" value="away"></button></div>';
    sheet.querySelector('h2').textContent = title;
    sheet.querySelector('p').textContent = text;
    const [first, second] = sheet.querySelectorAll('button');
    first.textContent = keep; second.textContent = away;
    const done = (gone) => { sheet.close(); sheet.remove(); (gone ? onAway : onKeep)(); };
    sheet.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) done(b.value === 'away'); else if (e.target === sheet) done(false); });
    sheet.addEventListener('cancel', (e) => { e.preventDefault(); done(false); });
    for (const type of ['pointerdown', 'pointerup', 'keydown']) sheet.addEventListener(type, (e) => e.stopPropagation());
    document.body.appendChild(sheet);
    sheet.showModal();
  }
  {
    let press = null;
    canvas.addEventListener('pointerdown', (e) => { press = { x: e.clientX, y: e.clientY }; });
    canvas.addEventListener('pointerup', (e) => {
      const from = press; press = null;
      if (from && activeSpreadId === 'twelve-nights') {
        const at = renderer.screenToTable(e.clientX, e.clientY, 0), spread = getSpreadById('twelve-nights');
        const shut = at ? spread.slots.findIndex((s) => s.locked && Math.abs(at.x - s.x) < CARD_W * 0.55 && Math.abs(at.y - s.y) < CARD_H * 0.55) : -1;
        if (shut >= 0) setTimeout(() => showToast(whyShut(shut), 3600), 60);
      }
      if (!from || Math.hypot(e.clientX - from.x, e.clientY - from.y) > 8) return;
      const box = canvas.getBoundingClientRect(), pt = renderer.screenToTable(e.clientX, e.clientY, 0);
      const hit = pt && renderer.mats?.kept?.find((k) => Math.abs(pt.x - k.x) < k.w / 2 && Math.abs(pt.y - k.y) < k.h / 2);
      if (hit && box.width) { askKeptNight(hit.month); return; }
      // the censer stands up off the cloth, so it is aimed at part way up
      const up = renderer.censer && renderer.screenToTable(e.clientX, e.clientY, 0.5);
      if (up && box.width && Math.hypot(up.x - renderer.censer.x, up.y - renderer.censer.y) < 0.95) tellEvent();
    });
  }
  /** Sets out the mat with the nights drawn so far, ready for the next one. */
  async function openTwelve() {
    const now = nightNow();
    if (!now) return;
    if (firstSit) { firstSit = false; finishGuide(); }
    if (guideStep !== 'done') return;
    twelveNudge()?.seen(); // they've found it; no need for the crow to bring it up
    tableDrawer?.close();
    setOpenTray(null);
    // The story comes first, once a season; nothing is set out until they choose to go on
    const story = twelveStory(now.year);
    if (!heardIntro(story)) { showEventIntro(story, { onBegin: openTwelve, started: Object.keys(loadNights(now.year).nights).length > 0 }); return; }
    dayWanted = false; // the day's card can wait; it isn't counted as pulled
    if (dailyId) { dailyId = null; dailyEl?.remove(); }
    const saved = loadNights(now.year);
    if (sim.isInHand) actions.setViewMode('table');
    if (activeSpreadId === 'twelve-nights') actions.selectSpread('free'); // set out again from clean
    actions.gatherAll();
    const spread = getSpreadById('twelve-nights');
    openNights(spread, now.night);
    // Nothing comes to the table that wasn't there: decks already out get their nights back, the mat holds the others
    const current = deckOnTable ? activeDeckId : (saved.deck && ALLOWED_DECK_IDS.has(saved.deck) ? saved.deck : activeDeckId);
    const decks = [...[...parked.keys()].filter((d) => d !== current && getToolById(d)?.kind === 'deck'), current];
    for (const deck of decks) {
      if (!(deckOnTable && activeDeckId === deck)) {
        quietTable = true;
        try { if (isOut(deck)) await makeDeckLive(deck); else await placeTool(deck); } finally { quietTable = false; }
      }
      if (activeSpreadId !== 'twelve-nights') actions.selectSpread('twelve-nights');
      syncResting();
      layNights(saved);
    }
    if (deckOnTable) { const c = clampToCloth(activeDeckId, 0, 3.5); sim.setDeckHome(c.x, c.y, false); } // above January to April
    syncResting();
    updateHud();
    const s = twelveStatus();
    showToast(s.next ? `Night ${s.night} of 12. Draw ${MONTHS[s.next - 1]}’s card.` : 'You’re caught up. Come back tomorrow night.', 3600);
  }
  window.addEventListener('mm:twelve', () => { openTwelve(); });

  // Remember the card that lands in the day's slot, and name it in the spread menu.
  function keepDayCard() {
    let saved = dayCard();
    if (activeSpreadId === 'daily' && deckOnTable) {
      const id = sim.getSpreadRenderState()?.occupied.get(0);
      const card = id && model.getCard(id);
      // A new card drawn into the slot (after a reset) simply becomes the day's card.
      if (card && card.zone === 'on-table') {
        const meaning = getCardMeaning(card);
        const reading = String(meaning?.[card.reversed ? 'reversed' : 'upright'] || '');
        // The drawer shows one sentence beside the day's card.
        const text = (reading.match(/^.*?[.!?](?=\s|$)/) || [reading])[0];
        const next = { deck: activeDeckId, id, name: card.name, text, image: card.image, reversed: card.reversed, seen: card.faceUp || Boolean(saved?.seen && saved.id === id) };
        if (!saved) markPulled();
        if (!saved || saved.id !== id || saved.deck !== activeDeckId) dayWanted = false;
        saveDayCard(next);
        saved = next;
      }
    }
    const label = document.querySelector('[data-spread="daily"] .tray-label');
    if (label) label.textContent = saved ? `Card of the Day · ${saved.name}` : 'Card of the Day';
  }
  // Lay today's saved card back in its slot.
  function layDayCard() {
    const saved = dayCard();
    if (!saved || saved.deck !== activeDeckId) return;
    const at = model.deckIds.indexOf(saved.id);
    if (at < 0) return;
    model.deckIds.push(...model.deckIds.splice(at, 1));
    model.getCard(saved.id).reversed = saved.reversed;
    const card = model.drawTopCard({ faceUp: saved.seen, force: true });
    if (!card) return;
    sim.placeDrawnCard(card.id, sittingSpot());
    card.faceUp = saved.seen; // placing in a slot turns a card down
  }
  // Gathering on the day's spread is a reset: the slot is open again, even with another deck.
  function reopenDaySpread() {
    if (activeSpreadId === 'daily') dayWanted = true;
  }

  var journalReady = false; // var: the table starts up before the journal does
  function updateHud() {
    if (guideStep !== 'done') guideWatch();
    keepDayCard();
    keepNights();
    syncKeptNights();
    if (journalReady && guideStep === 'done' && !firstSit) readingJournal.watch();
    const s = model.getSummary();
    stageEl.classList.toggle('mode-in-hand', sim.isInHand);
    stageEl.classList.toggle('mode-inspect-card', sim.isInspectingCard);
    // While a deck (or a single card) is held up, everything behind it stays where it is.
    document.body.classList.toggle('deck-up', sim.isInHand || sim.isInspectingCard);

    if (sim.isInspectingCard && openTray) {
      setOpenTray(null);
    }

    labelHand.textContent = sim.isInHand ? 'Set Down' : 'Pick Up';
    btnHand.classList.toggle('is-active', sim.isInHand);

    labelCut.textContent = s.isCutOpen ? 'Rejoin' : 'Cut';
    btnCut.classList.toggle('is-active', s.isCutOpen);

    labelFan.textContent = s.isFanned ? 'Stack' : 'Fan';
    btnFan.classList.toggle('is-active', s.isFanned);

    btnFabActions.classList.toggle('is-active', s.isCutOpen || s.isFanned);
    btnDraw.classList.toggle('is-active', activeSpreadId !== 'free');
    if (labelFabGather) {
      labelFabGather.textContent = sim.isInHand ? 'Set Down' : 'Gather';
    }

    for (const btn of spreadButtons) {
      btn.classList.toggle('is-active', btn.dataset.spread === activeSpreadId);
    }

    const spreadState = sim.getSpreadRenderState();
    const spreadFull = Boolean(
      spreadState && spreadState.slots.length > 0 && spreadState.occupied.size + spreadState.reserved.size >= spreadState.slots.length
    );
    if (spreadState && spreadState.slots.length > 0) {
      const filled = spreadState.occupied.size + spreadState.reserved.size;
      const total = spreadState.slots.length;
      spreadCounterEl.hidden = false;
      spreadCounterEl.textContent = `${filled} / ${total}`;
      spreadCounterEl.setAttribute('aria-label', `${spreadState.spread.name}: ${filled} of ${total} slots filled`);
      spreadCounterEl.classList.toggle('is-complete', spreadFull);

      btnActiveSpread.hidden = false;
      activeSpreadNameEl.textContent = spreadState.spread.name;
      btnActiveSpread.setAttribute('aria-label', `Close ${spreadState.spread.name} spread`);
    } else {
      spreadCounterEl.hidden = true;
      spreadCounterEl.classList.remove('is-complete');
      btnActiveSpread.hidden = true;
    }

    // Keep Read available so an empty table can explain how to begin.
    const showRead = deckOnTable && !sim.isInspectingCard && !isGuideActive();
    btnRead.hidden = !showRead;
    btnRead.classList.toggle('is-ready', showRead && cardsOnTable() > 0);
    fabSlotRead.hidden = !showRead;
    fabCluster.classList.toggle('has-reading', showRead);

    if (!deckOnTable) {
      spreadCounterEl.hidden = true;
      btnActiveSpread.hidden = true;
    }
    fabCluster.hidden = false;
    fabCluster.classList.toggle('is-empty', !deckOnTable); // the journal stays in reach on a clear table
    // The journal is where today’s sky and card are waiting: a dot until the card is pulled
    document.getElementById('btn-fab-journal')?.classList.toggle('has-new', !dayCard()?.seen);

    btnDraw.setAttribute(
      'aria-label',
      sim.isInHand ? 'Throw top card down (hold for Spreads)' : 'Draw top card (press and hold for Spreads)'
    );
    btnDraw.title = sim.isInHand
      ? 'Tap to throw card — press & hold for Spreads (T)'
      : 'Tap to draw card — press & hold for Spreads (D)';

    btnGather.setAttribute(
      'aria-label',
      sim.isInHand ? 'Set deck down onto table' : 'Gather cards back into deck (hold for Reset)'
    );
    btnGather.title = sim.isInHand
      ? 'Set deck back down onto table (H)'
      : 'Gather table cards back into deck (G) — hold for Reset';

    const inspected = sim.isInspectingCard ? model.getCard(sim.inspectedCardId) : null;
    if (inspected && inspected.zone === CARD_ZONES.ON_TABLE && inspected.faceUp) {
      const switchedCard = activeMeaningCardId !== inspected.id;
      activeMeaningCardId = inspected.id;
      if (wick?.sitting) looked.add(inspected.id);
      meaningStandalone = false;
      meaningGuideNoteEl.hidden = true;
      if (switchedCard) deckDetour = false;
      if (!deckDetour) renderCardMeaningView();
      if (meaningState === 'hidden' || switchedCard) {
        applyMeaningState('peek');
      } else {
        applyMeaningState(meaningState);
      }
    } else if (sim.isInHand && !meaningStandalone && !stageEl.classList.contains('guide-lock') && deckManifest && deckManifest.about) {
      const fresh = sheetMode !== 'deck' || meaningState === 'hidden';
      activeMeaningCardId = null;
      meaningGuideNoteEl.hidden = true;
      renderDeckInfoView();
      applyMeaningState(fresh ? 'peek' : meaningState);
    } else if (!meaningStandalone && meaningState !== 'hidden') {
      applyMeaningState('hidden');
      activeMeaningCardId = null;
    }

    updateOnboardingUi();
    checkTableTips();
  }

  let gestures;

  // Settle whatever is mid-gesture, then freeze this deck where it is.
  function parkLiveDeck() {
    sim.setInspectedCard(null);
    sim.setDeckDrawerDrag(false);
    sim.clearCutPreview();
    if (model.heldCardId) model.returnCardToDeck(model.heldCardId);
    for (const id of [...model.jumperAirIds]) model.returnCardToDeck(id);
    model.collapseAuxiliaryStacks();
    sim.setViewMode('table');
    for (let i = 0; i < 120; i++) sim.step(1 / 60);
    parked.set(activeDeckId, { manifest: deckManifest, model, sim });
  }
  function syncResting() {
    renderer.setRestingDecks([...parked].map(([deckId, d]) => ({ deckId, model: d.model, sim: d.sim })));
    const taken = new Set();
    for (const d of parked.values()) {
      if (d.sim.activeSpread?.id !== activeSpreadId) continue;
      d.sim.syncSpreadAssignments();
      for (const i of d.sim.spreadAssignments.keys()) taken.add(i);
    }
    // A night drawn from a deck that isn't out (three is the most the cloth holds) still keeps its month
    if (activeSpreadId === 'twelve-nights') {
      for (const [n, night] of Object.entries(loadNights(nightNow()?.year).nights)) {
        if (!(deckOnTable && night.deck === activeDeckId) && !parked.has(night.deck)) taken.add(n - 1);
      }
    }
    sim.reservedSlots = taken;
    syncKeptNights();
    // Every deck knows where the others' cards lie, so a card set down on them rests on top
    const every = () => [...(deckOnTable ? [{ model, sim }] : []), ...parked.values()];
    for (const d of every()) {
      d.sim.blocked = boxesOut;
      d.sim.otherCards = () => every().filter((o) => o.sim !== d.sim).flatMap((o) => o.model.tableIds.map((c) => {
        const b = o.sim.bodies.get(c), card = o.model.getCard(c);
        return b && card ? { x: b.tableX, y: b.tableY, rot: card.tableRotation || 0, order: card.tableOrder || 0, w: o.sim.cardW, h: o.sim.cardH, topZ: (b.restZ || b.stackSupportZ || 0) + (o.sim.cardT || 0.0115) * 0.5 } : null;
      }).filter(Boolean));
    }
    sim.restingSpots = [...parked.values()].flatMap((d) => d.model.tableIds.map((c) => d.sim.bodies.get(c)).filter(Boolean).map((b) => ({ x: b.tableX, y: b.tableY, z: b.restZ || 0 })));
  }

  // Touching a resting deck makes it the one in use at once, so that same touch can pull a card.
  function activateParked(id) {
    const back = parked.get(id);
    if (deckOnTable) {
      const h = sim.getDeckHome();
      parkLiveDeck();
      tableTools.push({ id: activeDeckId, x: h.x, y: h.y });
    }
    parked.delete(id);
    tableTools = tableTools.filter((t) => t.id !== id);
    deckManifest = back.manifest;
    activeDeckId = id;
    deckOnTable = true;
    if (deckSelect) deckSelect.value = id;
    saveTableState(id);
    setCardSize(deckManifest.dimensionsMm);
    model = back.model;
    sim = back.sim;
    adoptSpread();
    syncResting();
    renderer.setDeck(model, sim);
    renderer.setDeckVisible(true);
    gestures.setDeck(model, sim);
    Object.assign(window.__CARD_ENGINE__, { manifest: deckManifest, model, sim });
    syncProps();
    saveTools();
    updateHud();
  }
  // A deck that rested while the spread changed uses the new one from here on, without moving laid cards.
  function adoptSpread() {
    sim.setReducedMotion(reducedMotion);
    if ((sim.activeSpread?.id || 'free') === activeSpreadId) return;
    sim.setActiveSpread(null);
    sim.activeSpread = activeSpreadId === 'free' ? null : getSpreadById(activeSpreadId);
    model.openSlots = () => sim.openSlots();
  }

  async function switchDeck(deckId, { dropPoint = null, tablePoint = null, trackDrawer = false } = {}) {
    const wasHidden = !deckOnTable;
    if (deckId === activeDeckId && deckOnTable) {
      if (dropPoint) {
        const pt = renderer.screenToTable(dropPoint.clientX, dropPoint.clientY, 0.2);
        sim.triggerDeckDropIn(pt.x, pt.y);
        audio.playCardLand(false);
      }
      return;
    }
    try {
      const back = parked.get(deckId); // this deck's cards, if it is already on the cloth
      const nextManifest = back ? back.manifest : deckId === activeDeckId ? deckManifest : await loadDeckManifest(deckId);
      await preloadDeckBack(nextManifest);
      const wasInHand = !wasHidden && sim.isInHand;
      if (MIXED && !wasHidden && deckId !== activeDeckId) parkLiveDeck();
      parked.delete(deckId);
      deckManifest = nextManifest;
      activeDeckId = deckId;
      deckOnTable = true;
      if (deckSelect) deckSelect.value = deckId;
      saveTableState(deckId);
      setCardSize(deckManifest && deckManifest.dimensionsMm);
      model = back ? back.model : new DeckModel(deckManifest);
      sim = back ? back.sim : new DeckPhysicsSim(model);
      sim.setReducedMotion(reducedMotion);
      if (back) adoptSpread();
      else if (activeSpreadId !== 'free') sim.setActiveSpread(getSpreadById(activeSpreadId));
      syncResting();
      if (wasInHand) sim.setViewMode('in-hand');

      renderer.setDeck(model, sim);
      renderer.setDeckVisible(true);
      if (!tableDrawer) renderer.frameSpread(getSpreadById(activeSpreadId));
      gestures.setDeck(model, sim);

      const landAt = tablePoint || (dropPoint ? renderer.screenToTable(dropPoint.clientX, dropPoint.clientY, 0.2) : null);
      if (!back && landAt && tableDrawer && sim.setDeckHome) sim.setDeckHome(landAt.x, landAt.y, false);
      if (back) {
        // already in place
      } else if (landAt) {
        sim.triggerDeckDropIn(landAt.x, landAt.y, tableDrawer ? 0.5 : 2.0);
      } else {
        sim.triggerDeckDropIn();
      }
      audio.playCardLand(false);

      window.__CARD_ENGINE__.manifest = deckManifest;
      window.__CARD_ENGINE__.model = model;
      window.__CARD_ENGINE__.sim = sim;

      if (tableDrawer) syncProps();
      if (trackDrawer && window.mmTrack) {
        window.mmTrack('drawer', deckId);
      }

      updateHud();
    } catch (err) {
      console.error(err);
      if (deckSelect) deckSelect.value = activeDeckId;
      showToast('Could not load selected deck.', 2400);
    }
  }

  function putAwayDeck() {
    if (!deckOnTable) return;
    setOpenTray(null);
    setSettingsOpen(false);
    setHelpOpen(false);
    closeCardMeaning();
    sim.setInspectedCard(null);
    sim.setViewMode('table');
    sim.setDeckDrawerDrag(false);
    if (!MIXED && activeSpreadId !== 'free') {
      activeSpreadId = 'free';
      sim.setActiveSpread(getSpreadById('free'));
    }
    deckOnTable = false;
    renderer.setDeckVisible(false);
    saveTableState(null);
    syncResting();
    audio.playDeckPickOrSet(true);
    if (tableDrawer) {
      tableDrawer.updatePutAwayDropZone(false);
      syncProps();
    }
    updateHud();
  }

  // Draw, Shuffle and Gather work on every deck on the table at once: nothing has to be picked first.
  const allDecks = () => [...(deckOnTable ? [{ model, sim }] : []), ...parked.values()];
  function settleResting(ms = 2800) {
    restingSettleUntil = performance.now() + ms;
    syncResting();
  }
  function takenByOthers(mine) {
    const taken = new Set();
    for (const d of allDecks()) {
      if (d.sim === mine || d.sim.activeSpread?.id !== sim.activeSpread?.id) continue;
      d.sim.syncSpreadAssignments();
      for (const i of d.sim.spreadAssignments.keys()) taken.add(i);
    }
    return taken;
  }
  function drawFromEvery() {
    if (bagged()) { actions.drawTopCard(); return; }
    if (sim.isInHand || !parked.size || activeSpreadId === 'twelve-nights') { actions.drawTopCard(); return; } // one night, one card
    if (guideStep !== 'done' || (wick?.sitting && wick.sitting !== 'talk')) { actions.drawTopCard(); return; } // these are with one deck
    const mine = sim.reservedSlots;
    const laidBy = (other) => allDecks().filter((d) => d.sim !== other).flatMap((d) => d.model.tableIds.map((id) => d.sim.bodies.get(id))
      .filter(Boolean).map((b) => ({ x: b.tableX, y: b.tableY }))); // so one deck's card never lands on another's
    for (const d of parked.values()) {
      d.sim.restingSpots = laidBy(d.sim);
      d.sim.reservedSlots = takenByOthers(d.sim);
      if (isBag(d.model.manifest?.id)) continue;
      const card = d.model.drawTopCard({ fromCutPile: d.model.isCutOpen, faceUp: false });
      if (card) d.sim.placeDrawnCard(card.id);
    }
    sim.reservedSlots = takenByOthers(sim) || mine;
    sim.restingSpots = laidBy(sim);
    if (deckOnTable) actions.drawTopCard();
    settleResting();
  }
  function shuffleEvery(name, ...args) {
    actions[name](...args);
    if (bagged()) return;
    if (sim.isInHand || guideStep !== 'done' || !parked.size) return;
    for (const d of parked.values()) {
      if (name === 'bridgeShuffle') {
        if (d.model.isFanned) d.model.unfanDeck();
        d.model.shuffleDeck({ allowReversals: true });
        d.sim.triggerShuffleAnimation('bridge', 0.72);
      } else if (name === 'aggressiveShuffle') {
        const res = d.model.aggressiveShuffleBurst(args[0] ?? 0.86, { maxJumpers: 1 });
        d.sim.triggerShuffleAnimation('aggressive', res.intensity);
        if (res.jumperIds.length) d.sim.launchJumpers(res.jumperIds, res.intensity);
      } else {
        d.model.shuffleDeck({ allowReversals: true });
        d.sim.triggerShuffleAnimation('gentle', 0.44, {});
      }
    }
    settleResting();
  }
  // A two-finger tap on one deck takes just that deck's cards back.
  function gatherOne(id) {
    if (guideStep !== 'done') return;
    if (deckOnTable && id === activeDeckId) { actions.gatherCards(); return; }
    const d = parked.get(id);
    if (!d) return;
    d.model.gatherAllToDeck();
    d.sim.syncSpreadAssignments();
    audio.playFanSweep(false);
    settleResting(1600);
  }

  const bagged = () => isBag(model.manifest?.id);
  const noun = () => BAGS[model.manifest?.id]?.noun || 'runes';
  const casts = new Map(); // set id -> its pouch
  const castNow = () => casts.get(model.manifest?.id);
  const actions = {
    switchDeck,
    putAwayDeck,

    // Unified table: press & hold the live deck to carry it somewhere else on the cloth
    beginDeckMove(clientX, clientY) {
      if (guideStep === 'arrange-deck') guideDeckMoveStart = { x: clientX, y: clientY };
      audio.playDeckPickOrSet(false);
      const h = sim.getDeckHome ? sim.getDeckHome() : null;
      if (h) sim.setDeckDrawerDrag(true, h.x, h.y);
    },
    moveDeck(clientX, clientY) {
      const pt = renderer.screenToTable(clientX, clientY, 0.36);
      if (pt) sim.setDeckDrawerDrag(true, pt.x, pt.y);
      if (tableDrawer && guideStep !== 'arrange-deck') tableDrawer.updatePutAwayDropZone(true, clientY, activeDeckId);
    },
    endDeckMove(_clientX, clientY, cancelled = false) {
      sim.setDeckDrawerDrag(false);
      const arranging = guideStep === 'arrange-deck';
      const start = guideDeckMoveStart;
      guideDeckMoveStart = null;
      if (cancelled || (arranging && (!start || Math.hypot(_clientX - start.x, clientY - start.y) < 18))) {
        if (cancelled && !arranging) tableDrawer?.finishPutAwayDrag(clientY, { cancelled: true });
        else tableDrawer?.updatePutAwayDropZone(false);
        updateHud();
        return;
      }
      const before = arranging ? sim.getDeckHome() : null;
      // In the walkthrough “slide it up” can overshoot: the deck then rests at the top, clear of the header, and is never put away
      const top = arranging ? canvas.getBoundingClientRect().top + (renderer.isPortrait ? 165 : 138) : -Infinity;
      const pt = renderer.screenToTable(_clientX, Math.max(clientY, top), 0);
      if (pt && sim.setDeckHome) {
        const c = clampToCloth(activeDeckId, pt.x, pt.y);
        sim.setDeckHome(c.x, c.y, false);
      }
      deckMoves += 1;
      if (!arranging && tableDrawer?.finishPutAwayDrag(clientY, { toolId: activeDeckId })) {
        putAwayTool(activeDeckId);
        return;
      }
      audio.playCardLand(false);
      saveTools();
      if (arranging && before && pt) {
        const after = sim.getDeckHome();
        if (Math.hypot(after.x - before.x, after.y - before.y) > 0.12) guideTo('shuffle');
      }
    },

    canMoveTableCard() {
      return !stageEl.classList.contains('guide-lock');
    },
    canReturnTableCard() {
      return !stageEl.classList.contains('guide-lock');
    },

    onDeckDrawerDragMove(_clientX, clientY) {
      if (!tableDrawer) return;
      tableDrawer.updatePutAwayDropZone(true, clientY, activeDeckId);
    },

    onDeckDrawerDragEnd(_clientX, clientY, cancelled = false) {
      if (!tableDrawer) return;
      const shouldPutAway = tableDrawer.finishPutAwayDrag(clientY, { cancelled, toolId: activeDeckId });
      if (cancelled) return;
      if (shouldPutAway) {
        putAwayTool(activeDeckId);
        return;
      }
      // Not in the put-away area: set the deck down where it was let go, not back where it started
      const pt = renderer.screenToTable(_clientX, clientY, 0);
      if (pt && sim.setDeckHome) {
        const c = clampToCloth(activeDeckId, pt.x, pt.y);
        sim.setDeckHome(c.x, c.y, false);
        audio.playCardLand(false);
        saveTools();
      }
    },

    isForgivingShuffleStep() {
      return guideStep === 'shuffle';
    },

    isForgivingDrawStep() {
      return guideStep === 'draw';
    },

    onShuffleGestureEnd() {
      scheduleAdvanceAfterShuffle(1000);
    },

    selectSpread(spreadId) {
      const spread = getSpreadById(spreadId);
      // Putting the mat away takes its cards with it: they're kept already, and mustn't count as a new reading.
      if (activeSpreadId === 'twelve-nights' && spread.id !== 'twelve-nights' && [{ model }, ...parked.values()].some((d) => d.model.tableIds.length)) actions.gatherAll();
      activeSpreadId = spread.id;
      sim.setActiveSpread(spread);
      syncResting();
      if (!sim.isInHand) {
        renderer.frameSpread(spread);
      }
      audio.playCardSlide(0.4);
      updateHud();
    },

    setViewMode(mode) {
      if (mode !== 'in-hand' && guideStep === 'shuffle' && !guideShuffled()) {
        nudgeGuide();
        return;
      }
      if (mode === 'in-hand') {
        if (!bagged() && model.getRemainingDeckCount() === 0) {
          showToast('No cards left in deck.', 2200);
          return;
        }
        if (model.isFanned) model.unfanDeck();
        sim.setViewMode('in-hand');
        audio.playDeckPickOrSet(true);
      } else {
        sim.setViewMode('table');
        if (activeSpreadId !== 'free') {
          renderer.frameSpread(getSpreadById(activeSpreadId));
        }
        if (bagged() && audio.playBagSet) audio.playBagSet();
        else audio.playDeckPickOrSet(false);
      }
      updateHud();
    },

    enterInHandFromRub() {
      if (model.getRemainingDeckCount() === 0) return;
      if (model.isFanned) model.unfanDeck();
      sim.setViewMode('in-hand');
      audio.playDeckPickOrSet(true);
      updateHud();
    },

    inspectCard(cardId) {
      if (!cardId || sim.inspectedCardId === cardId) {
        sim.setInspectedCard(null);
        audio.playCardLand(true);
      } else {
        model.selectedCardId = cardId;
        model.bringToTop(cardId); // it goes back down on top of whatever it was under
        sim.setInspectedCard(cardId);
        if (parked.size) settleResting(1200);
        audio.playCardSlide(0.5);
        if (guideStep === 'meaning') {
          const c = model.getCard(cardId);
          if (c && c.faceUp) {
            guideStep = 'setcard'; // the HUD, updated below, says the words
          }
        }
        showOneTimeTip('firstPickUp', 'Swipe up or down to reverse it.', 4200);
      }
      updateHud();
    },

    flipInspectedCard(dirSign = 1) {
      const id = sim.inspectedCardId;
      if (!id) return;
      const card = model.flipCard(id);
      if (!card) return;
      sim.triggerInspectSnap('flip', dirSign);
      audio.playCardFlip();
      if (card.faceUp) {
        notifyCardTurnedFaceUpForGuide(card);
      }
      updateHud();
    },

    rotateInspectedCard180(dirSign = 1) {
      const id = sim.inspectedCardId;
      if (!id) return;
      const card = model.rotateCard(id, Math.PI);
      if (!card) return;
      sim.triggerInspectSnap('rotate180', dirSign);
      audio.playCardSlide(0.45);
      updateHud();
    },

    resetInspectedCardPose() {
      const card = sim.snapInspectToClosestFace();
      if (!card) return;
      audio.playCardSlide(0.35);
      updateHud();
    },

    onInspectCardSpun() {
      updateHud();
    },

    onCardTurned() {
      audio.playCardSlide(0.45);
      updateHud();
    },

    gentleShuffle({ silent = false, live = false, axisX = null, axisY = null } = {}) {
      model.shuffleDeck({ allowReversals: true });
      if (bagged() && castNow()) {
        if (!silent) castNow().shakeBag?.();
        updateHud();
        return;
      }
      if (!live) sim.triggerShuffleAnimation('gentle', 0.44, { axisX, axisY });
      if (!silent) {
        audio.playGentleShuffleBurst();
        scheduleAdvanceAfterShuffle(1000);
      }
      updateHud();
    },

    bridgeShuffle() {
      if (bagged() && castNow()) {
        model.shuffleDeck({ allowReversals: true });
        castNow().shakeBag?.();
        updateHud();
        return;
      }
      if (model.isFanned) model.unfanDeck();
      model.shuffleDeck({ allowReversals: true });
      sim.triggerShuffleAnimation('bridge', 0.72);
      audio.playBridgeShuffle();
      scheduleAdvanceAfterShuffle(1400);
      updateHud();
    },

    aggressiveShuffle(intensity = 0.86, { fromContinuous = false } = {}) {
      if (bagged() && castNow()) {
        model.shuffleDeck({ allowReversals: true });
        castNow().shakeBag?.();
        updateHud();
        return;
      }
      const maxJumpers = isGuideActive() || bagged() ? 0 : fromContinuous ? (intensity > 0.85 ? 2 : 1) : 3;
      const res = model.aggressiveShuffleBurst(intensity, { maxJumpers });
      if (!fromContinuous) {
        sim.triggerShuffleAnimation('aggressive', res.intensity);
        audio.playGentleShuffleBurst();
        scheduleAdvanceAfterShuffle(1000);
      }
      if (res.jumperIds.length > 0) {
        explainJumperOnce();
        sim.launchJumpers(res.jumperIds, res.intensity);
        sim.pulseJumperAurora();
        audio.playCardThrow();
        notifyCardDrawnForGuide(model.getCard(res.jumperIds[0]));
      }
      updateHud();
    },

    organicJumper(count = 1, intensity = 0.65) {
      if (isGuideActive() || bagged()) return; // Draw is how the walkthrough takes its card
      const jumperIds = model.popOrganicJumpers(count);
      if (jumperIds.length > 0) {
        explainJumperOnce();
        sim.launchJumpers(jumperIds, intensity);
        sim.pulseJumperAurora();
        audio.playCardThrow();
        notifyCardDrawnForGuide(model.getCard(jumperIds[0]));
        updateHud();
      }
    },

    throwTopCard({ dirX = 0, dirY = -1 } = {}) {
      if (bagged()) return;
      const card = model.throwTopCard({ faceUp: false });
      if (!card) {
        if (!model.getRemainingDeckCount()) showToast('No cards left in deck.', 2000);
        return;
      }
      sim.launchThrownCard(card.id, { dirX, dirY });
      audio.playCardThrow();
      notifyCardDrawnForGuide(card);
      updateHud();
    },

    cutAtIndex(splitIndex) {
      const res = model.cutDeckAtIndex(splitIndex);
      if (res.action === 'cut') {
        audio.playCut(false);
        scheduleAdvanceAfterShuffle(1000);
      }
      updateHud();
    },

    cutOrRejoin(fraction = 0.5) {
      const res = model.cutDeck(fraction);
      if (res.action === 'cut') {
        audio.playCut(false);
      } else if (res.action === 'rejoined-swapped' || res.action === 'rejoined') {
        audio.playCut(true);
        scheduleAdvanceAfterShuffle(1000);
      }
      updateHud();
    },

    onCutSeamOpen() {
      audio.playCardSlide(0.38);
    },

    onCutDepthPreview() {
      // keep quiet and uncluttered
    },

    toggleFan(forceState) {
      if (bagged()) return; // runes stay in their bag until cast
      const wantFan = typeof forceState === 'boolean' ? forceState : !model.isFanned;
      if (wantFan) {
        if (sim.isInHand) sim.setViewMode('table');
        sim.fanLow = occupied().length > 1;
        const res = model.fanDeck();
        if (res.action === 'fanned') {
          audio.playFanSweep(true);
          scheduleAdvanceAfterShuffle(1000);
        } else {
          showToast('No cards left in deck.', 2000);
        }
      } else {
        model.unfanDeck();
        sim.setHoveredFanIndex(-1);
        audio.playFanSweep(false);
      }
      updateHud();
    },

    drawTopCard() {
      if (bagged() && castNow()) {
        if (model.deckIds.length > 0) castNow().spill?.(1);
        else {
          castNow().poke?.();
          showToast(`All ${model.tableIds.length} ${noun()} are on the mat.`, 2000);
        }
        return;
      }
      if (sim.isInHand) {
        actions.throwTopCard({ dirX: 0, dirY: -1 });
        return;
      }
      const shut = activeSpreadId === 'twelve-nights' && sim.openSlots() === 0 ? getSpreadById('twelve-nights').slots.findIndex((s) => s.locked) : -1;
      const card = model.drawTopCard({ fromCutPile: model.isCutOpen, faceUp: false });
      if (!card) {
        if (!model.getRemainingDeckCount()) showToast('No cards left in deck.', 2000);
        return;
      }
      sim.placeDrawnCard(card.id, sittingSpot());
      audio.playCardSlide(0.7);
      notifyCardDrawnForGuide(card);
      updateHud();
      // the card still comes out, loose on the cloth: say why it isn't on the mat
      if (shut >= 0) showToast(`Tonight’s places are full. ${whyShut(shut)}`, 4200);
    },

    pickCardFromFan(cardId) {
      const card = model.pickFromFan(cardId, { hold: false, faceUp: false });
      if (!card) return;
      sim.placeDrawnCard(card.id, sittingSpot());
      audio.playCardSlide(0.65);
      notifyCardDrawnForGuide(card);
      updateHud();
    },

    flipCard(cardId, dirSign = 1) {
      const card = model.flipCard(cardId);
      if (!card) return;
      sim.triggerFlipAnimation(card.id, dirSign);
      audio.playCardFlip();
      if (card.faceUp) {
        notifyCardTurnedFaceUpForGuide(card);
      }
      updateHud();
    },

    rotateCard(cardId, deltaRad) {
      const card = model.rotateCard(cardId, deltaRad);
      if (!card) return;
      if (Math.abs(deltaRad) >= Math.PI * 0.9) {
        sim.triggerTableSpinAnimation(card.id, deltaRad);
        audio.playCardSlide(0.42);
      }
      updateHud();
    },

    crossCard90(cardId) {
      const card = model.rotateCard(cardId, Math.PI / 2);
      if (!card) return;
      if (card.zone === CARD_ZONES.ON_TABLE) {
        model.bringToTop(cardId);
      }
      if (sim.inspectedCardId === cardId) {
        sim.triggerInspectSnap('rotate90', 1);
      }
      audio.playCardSlide(0.45);
      updateHud();
    },

    returnCardToDeck(cardId) {
      if (sim.inspectedCardId === cardId) sim.setInspectedCard(null);
      const now = activeSpreadId === 'twelve-nights' && nightNow();
      if (now) {
        const saved = loadNights(now.year);
        const n = Object.keys(saved.nights).find((k) => saved.nights[k].id === cardId && saved.nights[k].deck === activeDeckId);
        if (n) { delete saved.nights[n]; saveNights(saved); }
      }
      if (model.returnCardToDeck(cardId)) {
        if (bagged()) {
          audio.playStoneClick ? audio.playStoneClick(1.06) : audio.playCardSlide(0.45);
          castNow()?.catchStone?.();
        } else {
          audio.playCardSlide(0.45);
        }
        updateHud();
      }
    },

    gatherCards() {
      if (journalReady) readingJournal.settle(); // whatever is on the table lands in the journal before it goes
      // The nights are already kept; gathering puts their mat away.
      if (activeSpreadId === 'twelve-nights') setTimeout(() => { if (activeSpreadId === 'twelve-nights' && !model.tableIds.length) actions.selectSpread('free'); }, 0);
      if (bagged() && castNow()) {
        if (model.tableIds.length || model.jumperAirIds.length) {
          castNow().gather();
          resetReadingView();
          return;
        }
      }
      const hadLooseCards =
        model.tableIds.length > 0 ||
        model.jumperAirIds.length > 0 ||
        model.isFanned ||
        model.isCutOpen ||
        Boolean(model.heldCardId);
      sim.setInspectedCard(null);
      model.gatherAllToDeck();
      sim.setHoveredFanIndex(-1);
      sim.syncSpreadAssignments();
      if (hadLooseCards) {
        audio.playFanSweep(false);
      }
      resetReadingView();
      updateHud();
      reopenDaySpread();
    },

    // Every deck takes back its own cards; nothing is mixed between decks or reordered.
    gatherAll() {
      actions.gatherCards();
      for (const d of parked.values()) {
        d.model.gatherAllToDeck();
        d.sim.syncSpreadAssignments();
      }
      restingSettleUntil = performance.now() + 1400;
      syncResting();
      resetReadingView();
      updateHud();
    },

    resetDeck() {
      model.resetDeck();
      sim.resetBodies();
      sim.syncSpreadAssignments();
      renderer.frameSpread(getSpreadById(activeSpreadId));
      audio.playFanSweep(false);
      resetReadingView();
      updateHud();
      reopenDaySpread();
    },

    recenterCamera() {
      renderer.resetCamera();
      updateHud();
    },

    toggleTableZoom() {
      renderer.togglePrimaryTableZoom();
      updateHud();
    },

    onCameraChange() {},

    onSelectionChange() {
      updateHud();
    },

    onStateChange(msg) {
      if (
        msg === 'Picked card from fan' ||
        msg === 'Placed fanned card on table' ||
        msg === 'Drew card onto table'
      ) {
        const latestId = model.tableIds[model.tableIds.length - 1];
        notifyCardDrawnForGuide(latestId ? model.getCard(latestId) : null);
      }
      updateHud();
    },

    nudgeHint() {},
  };

  // While the card guide runs, only the move being taught works; anything else just nudges the hint
  const GUIDE_GATED = ['beginDeckMove', 'moveDeck', 'endDeckMove', 'onDeckDrawerDragMove', 'onDeckDrawerDragEnd', 'selectSpread',
    'setViewMode', 'enterInHandFromRub', 'inspectCard', 'flipInspectedCard', 'gentleShuffle', 'bridgeShuffle', 'aggressiveShuffle',
    'organicJumper', 'throwTopCard', 'cutAtIndex', 'cutOrRejoin', 'toggleFan', 'drawTopCard', 'pickCardFromFan', 'flipCard',
    'rotateCard', 'returnCardToDeck', 'gatherCards', 'gatherAll', 'resetDeck'];
  const SHUFFLES = ['gentleShuffle', 'bridgeShuffle', 'aggressiveShuffle', 'organicJumper'];
  function guideAllows(name, args) {
    const a0 = args[0];
    switch (guideStep) {
      case 'arrange-deck': return ['beginDeckMove', 'moveDeck', 'endDeckMove'].includes(name);
      case 'shuffle': return SHUFFLES.includes(name) || name === 'setViewMode' || name === 'enterInHandFromRub';
      case 'setdown': return SHUFFLES.includes(name) || (name === 'setViewMode' && a0 !== 'in-hand');
      case 'draw': return name === 'drawTopCard';
      case 'turn': return name === 'flipCard' && a0 === guideCardId;
      case 'meaning': return name === 'inspectCard' && a0 === guideCardId;
      case 'setcard': return name === 'inspectCard' && (!a0 || a0 === guideCardId);
      case 'gather': return name === 'gatherCards' || name === 'gatherAll';
      default: return true;
    }
  }
  function nudgeGuide() {
    gestureCoach.classList.remove('is-nudged');
    void gestureCoach.offsetWidth;
    gestureCoach.classList.add('is-nudged');
  }
  for (const name of GUIDE_GATED) {
    const fn = actions[name];
    if (typeof fn !== 'function') continue;
    actions[name] = function (...args) {
      if (stageEl.classList.contains('guide-lock') && !guideAllows(name, args)) {
        nudgeGuide();
        return;
      }
      return fn.apply(this, args);
    };
  }

  // Mouse-only glass card actions: the same normal flip & rotate actions used by gestures.
  const desktopCardControls = document.getElementById('desktop-card-controls');
  const desktopFlip = document.getElementById('desktop-card-flip');
  const desktopRotate = document.getElementById('desktop-card-rotate');
  let hoverCardId = null, desktopTargetId = null, desktopHoverBounds = null, desktopButtons = null;

  function desktopCardTarget() {
    if (!desktopInput || !desktopHoverMedia.matches || !deckOnTable || deckLoading ||
        pointerDownOnCanvas || sim.isInHand || model.heldCardId ||
        tableDrawer?.isOpen || openTray || !settingsPopover.hidden || !helpPopover.hidden ||
        meaningState === 'expanded' || !readingBackdrop.hidden ||
        document.body.classList.contains('box-open')) return null;
    const guideAction = guideStep === 'turn';
    if (guideStep !== 'done' && !guideAction) return null;
    const id = guideAction ? guideCardId : sim.isInspectingCard ? sim.inspectedCardId : hoverCardId;
    const card = id && model.getCard(id);
    return card?.zone === CARD_ZONES.ON_TABLE && sim.bodies.has(id) ? id : null;
  }

  function updateDesktopCardControls() {
    const id = desktopCardTarget();
    if (!id) {
      desktopCardControls.hidden = true;
      desktopTargetId = null;
      desktopHoverBounds = null;
      return;
    }
    desktopTargetId = id;
    desktopRotate.hidden = guideStep === 'turn';
    const b = sim.bodies.get(id);
    const stage = stageEl.getBoundingClientRect();
    // In inspection, anchor to the resting silhouette rather than the animated
    // flip quaternion so the controls don't chase the moving edges.
    const inspecting = sim.isInspectingCard && sim.inspectedCardId === id;
    const card = model.getCard(id);
    const rotation = inspecting ? (card.tableRotation || 0) + (card.faceUp && card.sideways ? -Math.PI / 2 : 0) : b.rz || 0;
    const tilt = inspecting ? sim.getInspectCardPose().rx : 0;
    const cs = Math.cos(rotation), sn = Math.sin(rotation);
    const corners = [];
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
      const x = sx * CARD_W / 2, y = sy * CARD_H / 2;
      const ry = x * sn + y * cs;
      corners.push(renderer.projectWorldToScreen(b.x + x * cs - y * sn, b.y + ry * Math.cos(tilt), b.z + ry * Math.sin(tilt)));
    }
    const left = Math.min(...corners.map(p => p.x)), right = Math.max(...corners.map(p => p.x));
    const top = Math.min(...corners.map(p => p.y)), bottom = Math.max(...corners.map(p => p.y));
    if (right < stage.left || left > stage.right || bottom < stage.top || top > stage.bottom) {
      desktopCardControls.hidden = true;
      desktopTargetId = null;
      desktopHoverBounds = null;
      return;
    }
    // Never over the picture: a row just under the card (above it if there is no room).
    // A lifted card has no neighbours, so there the buttons stand beside it.
    const row = !inspecting, gap = 4;
    const width = row && guideStep === 'done' ? 80 : 38, height = !row && guideStep === 'done' ? 80 : 38;
    const clampX = v => Math.round(Math.max(stage.left + 8, Math.min(stage.right - width - 8, v)));
    const clampY = v => Math.round(Math.max(stage.top + 8, Math.min(stage.bottom - height - 8, v)));
    // and never under the toolbar or a label: take the first place where nothing lies on top
    const midX = (left + right - width) / 2, midY = (top + bottom - height) / 2;
    const beside = [[right + 10, midY], [left - width - 10, midY]];
    const under = [midX, bottom + gap], over = [midX, top - height - gap];
    const places = (row ? [under, over, ...beside] : [...beside, over, under]).map(([px, py]) => ({ px, py, x: clampX(px), y: clampY(py) }));
    const clear = p => Math.abs(p.x - p.px) < 1 && Math.abs(p.y - p.py) < 1 &&
      [0.08, 0.5, 0.92].every(fx => [0.08, 0.5, 0.92].every(fy => {
        if (!document.elementFromPoint) return true;
        const at = document.elementFromPoint(p.x + width * fx, p.y + height * fy);
        return at === canvas || desktopCardControls.contains(at);
      }));
    // nothing clear (a very large card): keep them on the card's top edge, well away from the toolbar
    const spot = places.find(clear) || { x: clampX(midX), y: clampY(top + 8) };
    const x = spot.x, y = spot.y;
    desktopCardControls.classList?.toggle('is-row', row);
    const pos = `translate3d(${x-stage.left}px,${y-stage.top}px,0)`;
    if (desktopCardControls.style.transform !== pos) desktopCardControls.style.transform = pos;
    desktopButtons = {left: x, right: x + width, top: y, bottom: y + height};
    desktopHoverBounds = {left: Math.min(left,x)-8, right: Math.max(right,x+width)+8,
      top:Math.min(top,y)-8, bottom:Math.max(bottom,y+height)+8};
    desktopCardControls.hidden = false;
  }

  function chooseDesktopInput(mouse) {
    const next = desktopHoverMedia.matches && mouse;
    if (next === desktopInput) return;
    desktopInput = next;
    hoverCardId = null;
    updateOnboardingUi();
    updateDesktopCardControls();
  }
  desktopHoverMedia.addEventListener?.('change', () => chooseDesktopInput(desktopHoverMedia.matches));
  window.addEventListener('pointerdown', e => {
    if (e.pointerType) chooseDesktopInput(e.pointerType === 'mouse');
  }, true);
  stageEl.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse') return;
    chooseDesktopInput(true);
    if (!desktopInput || e.buttons || guideStep !== 'done') return;
    if (desktopCardControls.contains(e.target)) return;
    if (e.target !== canvas) { hoverCardId = null; return; }
    // Close to the buttons, stay with their card even if another one lies under the pointer
    const n = desktopButtons;
    if (n && !desktopCardControls.hidden && e.clientX > n.left - 22 && e.clientX < n.right + 22 && e.clientY > n.top - 22 && e.clientY < n.bottom + 22) return;
    const hit = renderer.hitTestCard(e.clientX, e.clientY);
    if (hit?.card.zone === CARD_ZONES.ON_TABLE) {
      hoverCardId = hit.cardId;
    } else {
      const r = desktopHoverBounds;
      if (!r || e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) hoverCardId = null;
    }
    updateDesktopCardControls();
  });
  stageEl.addEventListener('pointerleave', () => { hoverCardId = null; updateDesktopCardControls(); });
  desktopFlip.addEventListener('click', () => {
    const id = desktopCardTarget();
    if (id && id === desktopTargetId && !desktopFlip.hidden) {
      if (sim.isInspectingCard) actions.flipInspectedCard(1);
      else actions.flipCard(id, 1);
    }
    updateDesktopCardControls();
  });
  desktopRotate.addEventListener('click', () => {
    const id = desktopCardTarget();
    if (id && id === desktopTargetId && !desktopRotate.hidden) {
      if (sim.isInspectingCard) actions.rotateInspectedCard180(1);
      else actions.rotateCard(id, Math.PI);
    }
    updateDesktopCardControls();
  });

  gestures = new DeckGestureController({ canvas, model, sim, renderer, actions });
  for (const kind of Object.keys(BAGS)) casts.set(kind, createRuneCast({
    kind,
    state: () => ({
      model,
      sim,
      active: deckOnTable && activeDeckId === kind,
      parkedRunes: parked.get(kind) || null,
    }),
    renderer,
    audio,
    onChange: () => updateHud(),
    obstacles: () => {
      const out = [];
      for (const b of boxesOut()) out.push({ x: b.x, y: b.y, r: Math.max(b.w || 1.3, b.h || 1.3) * 0.62 });
      for (const d of parked.values()) {
        if (d.model.manifest?.id === kind) continue;
        const a = d.sim.getDeckAnchor();
        if (d.model.deckIds.length) out.push({ x: a.x, y: a.y, r: 1.38 });
        for (const id of d.model.tableIds) {
          const b = d.sim.bodies.get(id);
          if (b) out.push({ x: b.tableX, y: b.tableY, r: 1.08 });
        }
      }
      if (renderer.candle && renderer.candlePos) {
        out.push({ x: renderer.candlePos[0], y: renderer.candlePos[1], r: 1.15 });
      }
      return out;
    },
    moveBag(clientX, clientY) {
      const pt = renderer.screenToTable(clientX, clientY, 0.25);
      if (pt && sim.setDeckHome) {
        const c = clampToCloth(activeDeckId, pt.x, pt.y);
        sim.setDeckHome(c.x, c.y, true);
      }
      tableDrawer?.updatePutAwayDropZone(true, clientY, activeDeckId);
    },
    putAwayZone(active, clientY = 999) {
      return Boolean(tableDrawer?.updatePutAwayDropZone(active, clientY, activeDeckId));
    },
    endMoveBag(clientX, clientY, cancelled = false, worldPos = null) {
      if (cancelled) {
        tableDrawer?.finishPutAwayDrag(clientY, { cancelled: true });
        return;
      }
      const pt = worldPos || renderer.screenToTable(clientX, clientY, 0);
      if (pt && sim.setDeckHome) {
        const c = clampToCloth(activeDeckId, pt.x, pt.y);
        sim.setDeckHome(c.x, c.y, true);
      }
      if (tableDrawer?.finishPutAwayDrag(clientY, { toolId: activeDeckId })) {
        putAwayTool(activeDeckId);
        return;
      }
      saveTools();
      updateHud();
    },
    activateBag() {
      if (parked.has(kind)) activateParked(kind);
    },
    setFocus(mode) {
      actions.setViewMode(mode);
    },
    mixBag() {
      actions.bridgeShuffle();
    },
    isOverlayOpen: () => Boolean(tableDrawer?.isOpen || document.querySelector('.sheet-backdrop.is-open, .journal-book:not([hidden]), dialog[open], .meaning-card[data-state="expanded"]')),
  }));

  canvas.addEventListener('pointerdown', () => {
    pointerDownOnCanvas = true;
    hoverCardId = null;
    updateDesktopCardControls();
    updateOnboardingUi();
  });
  const releaseCanvasPointer = () => {
    if (!pointerDownOnCanvas) return;
    pointerDownOnCanvas = false;
    updateOnboardingUi();
  };
  window.addEventListener('pointerup', releaseCanvasPointer);
  window.addEventListener('pointercancel', releaseCanvasPointer);

  const motion = new MotionShakeController({
    onGentleShake: () => actions.gentleShuffle(),
    onAggressiveShake: (intensity) => actions.aggressiveShuffle(intensity),
    onLiveEnergy: (offset, energy) => sim.setLiveScrub(offset, energy, offset * 0.6),
    onStatusChange: (st) => {
      btnMotion.setAttribute('aria-pressed', String(st.enabled));
      if (st.status === 'active') {
        btnMotion.textContent = 'On';
      } else if (st.status === 'denied') {
        btnMotion.textContent = 'Denied';
      } else if (st.status === 'unsupported') {
        btnMotion.textContent = 'N/A';
      } else {
        btnMotion.textContent = 'Off';
      }
    },
  });

  if (!motion.isSupported()) {
    btnMotion.textContent = 'N/A';
  }

  if (deckSelect) {
    deckSelect.addEventListener('change', () => { if (!guideLocksDrawer()) switchDeck(deckSelect.value); });
  }

  // ===== Unified table: wooden drawer + any number of tools resting on the cloth =====
  // The live deck (shuffle/draw) is `sim`; other decks rest as closed stacks and dice boxes sit
  // closed, both drawn as props. Tap a resting deck to make it the live one.
  const drawerEl = document.getElementById('tool-drawer');
  const TOOLS_KEY = 'mm_table_tools_v1';
  let tableTools = []; // [{ id, x, y, lift }]
  const canvasEl = renderer.canvas;

  function liveDeckIds() {
    return deckOnTable ? [activeDeckId] : [];
  }
  function propFor(t) {
    const tool = getToolById(t.id);
    const sz = getToolWorldSize(tool);
    const isDeck = tool.kind === 'deck';
    return {
      id: t.id,
      kind: isDeck ? 'deck-stack' : 'dice-box',
      x: t.x,
      y: t.y,
      rot: t.rot || 0,
      lift: t.lift || 0,
      w: sz.w,
      h: sz.h,
      d: isDeck ? Math.max(0.36, (tool.dimensionsMm.depth || 26) * 0.02) : sz.d,
      lidUrl: isDeck ? tool.thumbUrl : null,
      edgeHex: tool.edgeColor,
      highlight: t.lift ? 0.25 : 0,
    };
  }
  var afterSync = null; // var: syncProps can run before this line during setup
  function syncProps() {
    for (const t of tableTools) {
      const d = parked.get(t.id);
      const h = d && d.sim.getDeckHome();
      if (h && Math.hypot(h.x - t.x, h.y - t.y) > 0.01) d.sim.setDeckHome(t.x, t.y, true);
    }
    syncResting();
    renderer.setProps(ONE_TOOL ? [] : tableTools.filter((t) => !parked.has(t.id)).map(propFor));
    if (tableDrawer) tableDrawer.setOnTable([
      ...tableTools.map((t) => t.id),
      ...liveDeckIds(),
      ...(candleApi?.state ? [candleToolId()] : []),
      ...(coinsApi?.state ? ['iching-coins'] : []),
      ...(window.__MM_ORRERY__?.state ? ['orrery'] : []),
      ...(window.__MM_ASTROLABE__?.state ? ['astrolabe'] : []),
      ...(window.__MM_VOLVELLE__?.state ? ['volvelle'] : []),
      ...(altarMat ? ['mat-' + altarMat] : []),
    ]);
    refreshDrawerCta();
    // Header button names the tool in use
    const label = document.getElementById('drawer-handle-label');
    if (label) {
      const cur = deckOnTable ? activeDeckId : tableTools.length ? tableTools[tableTools.length - 1].id : null;
      const tool = cur ? getToolById(cur) : null;
      label.textContent = tool ? tool.label : 'Choose a tool';
    }
    if (afterSync) afterSync();
  }
  // ---- Keep a multi-deck table through a reload (only while mixed decks are on) ----
  const MIX_TABLE_KEY = 'mm_mix_table_v1';
  let mixReady = false; // nothing is written until the saved table has been read back
  let mixSaved = '';
  let mixMissing = false; // a saved deck could not be loaded this time

  // asSaved: take the table as it stands for the saved one, and write nothing until something changes.
  function saveMixTable(asSaved) {
    if (!MIXED || !mixReady) return;
    const out = [...parked].map(([id, d]) => ({ id, d }));
    if (deckOnTable) out.push({ id: activeDeckId, d: { model, sim } }); // live deck last
    const data = JSON.stringify({
      spread: activeSpreadId,
      decks: out.map(({ id, d }) => ({
        id,
        home: d.sim.getDeckHome(),
        cards: d.model.snapshot(),
        at: d.model.tableIds.map((c) => { const b = d.sim.bodies.get(c); return [c, +b.tableX.toFixed(3), +b.tableY.toFixed(3)]; }),
        slots: [...d.sim.spreadAssignments],
      })),
    });
    if (data === mixSaved) return;
    mixSaved = data;
    if (asSaved === true) return;
    try { window.localStorage.setItem(MIX_TABLE_KEY, data); } catch (_) {}
  }

  async function restoreMixTable(data) {
    if (data.spread && data.spread !== 'free') {
      activeSpreadId = getSpreadById(data.spread).id;
      sim.setActiveSpread(getSpreadById(activeSpreadId));
      renderer.frameSpread(getSpreadById(activeSpreadId));
    }
    for (const saved of data.decks.slice(-MAX_DECKS)) {
      if (getToolById(saved.id)?.kind !== 'deck') continue;
      try {
        tableTools = tableTools.filter((t) => t.id !== saved.id);
        if (!(deckOnTable && activeDeckId === saved.id)) await makeDeckLive(saved.id, saved.home);
        if (activeDeckId !== saved.id) { mixMissing = true; continue; }
        if (!model.restore(saved.cards)) continue;
        sim.setDeckHome(saved.home.x, saved.home.y, true);
        for (const [c, x, y] of saved.at || []) Object.assign(sim.bodies.get(c) || {}, { tableX: x, tableY: y });
        sim.spreadAssignments.clear();
        sim.cardSpreadLabels.clear();
        for (const [slot, c] of saved.slots || []) {
          sim.spreadAssignments.set(slot, c);
          sim.cardSpreadLabels.set(c, sim.activeSpread?.slots[slot]?.label);
        }
        for (let i = 0; i < 180; i++) sim.step(1 / 60); // cards are simply where they were
      } catch (_) { mixMissing = true; /* a deck that no longer loads is left off */ }
    }
    syncResting();
    syncProps();
    updateHud();
  }

  // The buttons under the table wait for the table itself, so all of them arrive at once.
  function showTableButtons() { updateHud(); fabCluster.classList.remove('is-loading'); }

  async function startMixTable() {
    let data = null;
    try { data = JSON.parse(window.localStorage.getItem(MIX_TABLE_KEY) || 'null'); } catch (_) {}
    // the first-visit guide keeps its own table
    if (data && Array.isArray(data.decks) && data.decks.length && !isGuideActive()) await restoreMixTable(data);
    mixReady = true;
    showTableButtons();
    if (mixMissing) saveMixTable(true); // a deck lost to a bad connection is still there next time
    setInterval(saveMixTable, 1500);
    window.addEventListener('pagehide', saveMixTable);
    document.addEventListener('visibilitychange', () => { if (document.hidden) saveMixTable(); });
  }

  function saveTools() {
    try {
      const home = deckOnTable && sim.getDeckHome ? sim.getDeckHome() : null;
      window.localStorage.setItem(TOOLS_KEY, JSON.stringify({ live: deckOnTable ? activeDeckId : null, livePos: home, tools: tableTools.map(({ id, x, y }) => ({ id, x, y })) }));
    } catch (_) {}
  }
  function occupied() {
    const out = tableTools.map((t) => ({ id: t.id, x: t.x, y: t.y }));
    if (deckOnTable && sim.getDeckHome) {
      const h = sim.getDeckHome();
      out.push({ id: activeDeckId, x: h.x, y: h.y });
    }
    return out;
  }
  // Keep a tool fully on the visible cloth
  function clampToCloth(id, x, y) {
    const ts = sim.tableSurface || sim.bounds;
    const sz = getToolWorldSize(getToolById(id));
    if (!ts) return { x, y };
    const minX = ts.minX + sz.w * 0.5 + 0.05, maxX = ts.maxX - sz.w * 0.5 - 0.05;
    const minY = ts.minY + sz.h * 0.5 + 0.05, maxY = ts.maxY - sz.h * 0.5 - 0.05;
    return {
      x: minX > maxX ? (ts.minX + ts.maxX) / 2 : Math.min(maxX, Math.max(minX, x)),
      y: minY > maxY ? (ts.minY + ts.maxY) / 2 : Math.min(maxY, Math.max(minY, y)),
    };
  }
  function centerSpot(id) {
    const bd = sim.bounds || {};
    const y = typeof bd.minY === 'number' ? (bd.minY + bd.maxY) / 2 + 0.35 : 0.5;
    return clampToCloth(id, 0, y);
  }
  // Mixed decks rest in a row across the top of the cloth, clear of the spread positions.
  function deckColumn(id) {
    const cw = getToolWorldSize(getToolById(id)).w;
    // keep all three columns inside what a phone screen shows
    const edge = renderer.canvas.getBoundingClientRect();
    const rightEdge = renderer.screenToTable(edge.right - 8, edge.top + edge.height * 0.25, 0)?.x ?? cw * 1.7;
    const w = Math.min(cw * 1.12, Math.max(cw * (cw > 1.8 ? 0.45 : 0.9), rightEdge - cw * 0.55)); // wide decks sit closer in
    const top = (sim.bounds?.maxY ?? 2.6) - getToolWorldSize(getToolById(id)).h * 0.75; // visible edge, below the header
    // The crow looks in from the right and the candle stands on the left, so the first deck goes between them
    const spots = [-0.5, 1, -1].map((i) => clampToCloth(id, i * w, top));
    const used = occupied().filter((o) => o.id !== id);
    return spots.find((s) => !used.some((o) => Math.hypot(o.x - s.x, o.y - s.y) < w * 0.8)) || spots[0];
  }
  function tablePointFor(id, opts) {
    if (MIXED && getToolById(id)?.kind === 'deck' && !(opts && typeof opts.clientX === 'number')) return deckColumn(id);
    if (ONE_TOOL && !(opts && typeof opts.clientX === 'number')) return centerSpot(id);
    if (opts && typeof opts.clientX === 'number') {
      const p = renderer.screenToTable(opts.clientX, opts.clientY, 0);
      if (p) return clampToCloth(id, p.x, p.y);
    }
    const bd = sim.bounds || {};
    const area = bd.halfW ? { minX: -bd.halfW, maxX: bd.halfW, minY: bd.minY, maxY: bd.maxY } : null;
    const beside = besideDeck(id);
    if (beside) return beside;
    const spot = findOpenTableSpot(id, occupied(), area, sim.tableSurface);
    return keepInView(id, clampToCloth(id, spot.x, spot.y));
  }
  // On a wide screen a dice box goes next to the deck, where the tall candle can't stand in front of it
  function besideDeck(id) {
    if (getToolById(id)?.kind !== 'dice-box' || !deckOnTable || !sim.getDeckHome) return null;
    const r = canvas.getBoundingClientRect(), mid = r.top + r.height / 2;
    const left = renderer.screenToTable(r.left + 10, mid, 0), right = renderer.screenToTable(r.right - 10, mid, 0);
    if (!left || !right) return null;
    const home = sim.getDeckHome(), sz = getToolWorldSize(getToolById(id)), candle = renderer.candle;
    const gap = sim.cardW * 0.5 + sz.w * 0.5 + 0.45;
    for (const x of [home.x + gap, home.x - gap]) {
      const at = { x, y: home.y - 0.6 };
      if (x - sz.w / 2 < left.x || x + sz.w / 2 > right.x) continue;
      if (candle && Math.abs(candle.x - x) < sz.w / 2 + 0.7 && Math.abs(candle.y - at.y) < sz.h / 2 + 1.6) continue;
      if (tableTools.some((t) => t.id !== id && Math.abs(t.x - x) < sz.w && Math.abs(t.y - at.y) < sz.h)) continue;
      return clampToCloth(id, at.x, at.y);
    }
    return null;
  }
  // The cloth is wider than a phone shows, so keep a dice box inside what can be seen
  function keepInView(id, at) {
    if (getToolById(id)?.kind !== 'dice-box') return at;
    const r = canvas.getBoundingClientRect(), mid = r.top + r.height / 2;
    const left = renderer.screenToTable(r.left + 10, mid, 0), right = renderer.screenToTable(r.right - 10, mid, 0);
    const half = getToolWorldSize(getToolById(id)).w / 2;
    if (!left || !right) return at;
    const lo = left.x + half, hi = right.x - half;
    return { x: lo > hi ? (left.x + right.x) / 2 : Math.min(hi, Math.max(lo, at.x)), y: at.y };
  }
  // One altar mat is always somewhere: on the table, or in its own place in the drawer. The astrology mat is out to begin with.
  const MAT_KEY = 'mm_altar_mat';
  var altarMat = null; // var: the drawer can ask what is out before this line runs
  renderer.mats = new TableMats(renderer);
  function setAltarMat(id, animate = true) {
    altarMat = getToolById('mat-' + id)?.mat || null;
    renderer.mats.setAltar(altarMat, animate);
    try { window.localStorage.setItem(MAT_KEY, altarMat || 'none'); } catch (_) {}
  }
  let savedMat = null;
  try { savedMat = window.localStorage.getItem(MAT_KEY); } catch (_) {}
  // The séance mat used to be the default and was saved without anyone choosing it, so it moves over once.
  try {
    if (!window.localStorage.getItem('mm_altar_mat_default')) {
      if (savedMat === 'circle') savedMat = null;
      window.localStorage.setItem('mm_altar_mat_default', 'astrology');
    }
  } catch (_) {}
  setAltarMat(savedMat === 'none' || getToolById('mat-' + savedMat)?.mat ? savedMat : 'astrology', false);
  // Arriving: hold the table back until the mat is ready and the page has settled, then bring it all up in one soft fade.
  if (!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
    canvas.style.opacity = '0';
    document.body.classList.add('table-intro', 'table-arriving');
    const start = performance.now();
    let last = start, calm = 0;
    const wait = (now) => {
      calm = now - last < 50 ? calm + 1 : 0;
      last = now;
      const mat = altarMat && renderer.mats.tex.get('altar:' + altarMat);
      const matIn = !altarMat || (mat?.ready && now - mat.at > 400);
      // never hold the table back for long on a slow picture or a slow phone
      if (!(matIn && calm >= 8) && now - start < 3500) { requestAnimationFrame(wait); return; }
      canvas.style.transition = 'opacity 0.9s ease';
      canvas.style.opacity = '';
      document.body.classList.remove('table-intro');
      setTimeout(() => { canvas.style.transition = ''; document.body.classList.remove('table-arriving'); }, 1100);
    };
    requestAnimationFrame(wait);
  }

  function isOut(id) {
    if (getToolById(id)?.mat) return getToolById(id).mat === altarMat;
    if (id === 'intention-candle' || id === 'candle-clarity') return Boolean(candleApi?.state) && candleToolId() === id;
    if (id === 'iching-coins') return Boolean(coinsApi?.state);
    if (id === 'orrery') return Boolean(window.__MM_ORRERY__?.state);
    if (id === 'astrolabe') return Boolean(window.__MM_ASTROLABE__?.state);
    if (id === 'volvelle') return Boolean(window.__MM_VOLVELLE__?.state);
    return tableTools.some((t) => t.id === id) || (deckOnTable && activeDeckId === id);
  }

  // After someone picks their first tool: an arrow up to the header button, once
  function showDrawerTipOnce() {
    try {
      if (window.localStorage.getItem('mm_drawer_tip') === '1') return;
      window.localStorage.setItem('mm_drawer_tip', '1');
    } catch (_) { return; }
    const tip = document.createElement('div');
    tip.id = 'drawer-tip';
    tip.setAttribute('role', 'status');
    tip.innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M12 19V5M6 11l6-6 6 6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg><span>Switch tools anytime up here</span>';
    document.body.appendChild(tip);
    const hide = () => {
      tip.classList.remove('is-visible');
      setTimeout(() => tip.remove(), 400);
      window.removeEventListener('pointerdown', hide, true);
    };
    setTimeout(() => {
      tip.classList.add('is-visible');
      window.addEventListener('pointerdown', hide, true);
    }, 1400);
    setTimeout(hide, 7400);
  }
  var deckLoading = false; // a deck picked from the drawer is still loading: the table isn't empty
  // Shown once, when a second deck first joins the table: the hand double-taps and the view zooms with it.
  const ZOOM_TIP_KEY = 'mm_mix_zoom_tip';
  let zoomTipWait = null;
  var quietTable = false;
  var propAt = null; // what is standing at a point on the screen, set once the table's tools can be moved
  // An open patch of table off to one side: clear of decks, cards, the candle, the buttons and the tip's own box
  function openTableSpot(box) {
    const r = canvas.getBoundingClientRect(), wide = r.width >= 700, taken = [box, document.querySelector('.fab-cluster')?.getBoundingClientRect()].filter((b) => b?.width);
    const clear = (x, y) => {
      if (taken.some((b) => x + 52 > b.left && x - 40 < b.right && y + 72 > b.top && y - 34 < b.bottom)) return false;
      for (const dx of [-54, 0, 60]) for (const dy of [-34, 10, 52, 96, 140]) if (renderer.hitTestCard(x + dx, y + dy) || propAt?.(x + dx, y + dy)) return false; // looks lower too: a candle stands up over its base
      return true;
    };
    let best = null;
    for (const fx of wide ? [0.72, 0.28, 0.76, 0.24, 0.68, 0.32, 0.8] : [0.8, 0.2, 0.72, 0.28, 0.64, 0.36, 0.5]) {
      for (const fy of wide ? [0.5, 0.42, 0.58, 0.66, 0.34] : [0.5, 0.56, 0.62, 0.68, 0.44, 0.74, 0.38, 0.2]) {
        const x = r.left + r.width * fx, y = r.top + r.height * fy;
        if (clear(x, y)) return { x, y };
        best ||= { x, y };
      }
    }
    return best;
  }
  function showZoomTip() {
    if (quietTable) return;
    try { if (window.localStorage.getItem(ZOOM_TIP_KEY) === '1') return; } catch (_) {}
    if (document.querySelector('.zoom-tip') || zoomTipWait) return;
    // the drawer stays open while tools are placed: wait until it has been closed
    const drawer = document.getElementById('tool-drawer');
    if (drawer?.classList.contains('is-open')) {
      zoomTipWait = new MutationObserver(() => {
        if (drawer.classList.contains('is-open')) return;
        zoomTipWait.disconnect();
        zoomTipWait = null;
        setTimeout(() => { if (deckOnTable && parked.size > 0) showZoomTip(); }, 450); // after it slides away
      });
      zoomTipWait.observe(drawer, { attributes: true, attributeFilter: ['class'] });
      return;
    }
    const hand = 'M88 50 V79 C88 82 84 83 82 81 L76 74 C73 71 68 75 71 79 L83 98 C86 103 91 106 97 106 H108 C115 106 120 100 120 93 V77 C120 73 116 70 113 72 V70 C113 66 108 64 105 67 V66 C105 62 100 60 97 63 V50 C97 45 88 45 88 50 Z';
    const tip = document.createElement('div');
    tip.className = 'zoom-tip';
    tip.innerHTML = `<svg viewBox="0 0 180 130" aria-hidden="true"><circle class="coach-ripple" cx="92" cy="48" r="15" fill="none" stroke="currentColor" stroke-width="2.3"/><g class="coach-hand coach-anim-doubletap"><path d="${hand}" fill="rgba(255,255,255,.22)" stroke="currentColor" stroke-width="2.6" stroke-linejoin="round"/></g></svg><div class="zoom-tip-box" role="dialog" aria-label="Zooming the table"><p>${desktopInput ? 'Double-click' : 'Double-tap'} the table to zoom out. ${desktopInput ? 'Double-click' : 'Double-tap'} again to zoom back in.</p><button type="button">OK</button></div>`;
    document.body.appendChild(tip);
    const picture = tip.querySelector('svg'), spot = openTableSpot(tip.querySelector('.zoom-tip-box').getBoundingClientRect());
    picture.style.left = `${Math.round(spot.x)}px`; picture.style.top = `${Math.round(spot.y)}px`;
    let loop = null;
    const zoom = () => renderer.togglePrimaryTableZoom();
    // the second tap of each 2.2s cycle lands at about 0.9s
    const first = reducedMotion ? null : setTimeout(() => { zoom(); loop = setInterval(zoom, 2200); }, 930);
    tip.querySelector('button').addEventListener('click', () => {
      clearTimeout(first);
      clearInterval(loop);
      renderer.resetCamera();
      tip.remove();
      try { window.localStorage.setItem(ZOOM_TIP_KEY, '1'); } catch (_) {}
    });
  }

  async function makeDeckLive(id, at) {
    // The current live deck goes back to resting as a closed stack where it sat.
    if (deckOnTable && activeDeckId !== id && sim.getDeckHome) {
      const h = sim.getDeckHome();
      tableTools.push({ id: activeDeckId, x: h.x, y: h.y });
    }
    tableTools = tableTools.filter((t) => t.id !== id);
    deckLoading = true;
    try {
      await switchDeck(id, { tablePoint: at, trackDrawer: false });
    } finally {
      deckLoading = false;
    }
    syncProps();
    saveTools();
    if (MIXED && mixReady && deckOnTable && parked.size > 0) showZoomTip();
  }

  var tableCandle = null; // var: placeTool can run during setup
  var candleApi = null;
  function candleToolId() { return candleApi?.state?.kind === 'Clarity' ? 'candle-clarity' : 'intention-candle'; }
  tableCandle = import('../ritual/candle.js?v=235').then((m) => {
    candleApi = m.initTableCandle({ renderer, drawer: () => tableDrawer });
    candleApi.onChange(syncProps);
    syncProps();
    return candleApi;
  });
  var coinsApi = null;
  var tableCoins = import('../ritual/coins.js?v=10').then((m) => {
    coinsApi = m.initTableCoins({ renderer, drawer: () => tableDrawer, audio });
    coinsApi.onChange(syncProps);
    syncProps();
    return coinsApi;
  });
  window.addEventListener('mm:tools', () => syncProps());
  // Beside the deck, unless that would stand it off the edge of a phone screen.
  function candleSpot() {
    const home = sim.getDeckHome?.() || { x: 0, y: 0 };
    const beside = renderer.projectWorldToScreen(home.x + 1.9, home.y - 0.2, 0);
    const inward = beside.x > innerWidth - 40 && renderer.screenToTable(innerWidth * 0.76, innerHeight * 0.68, 0);
    return inward ? { x: inward.x, y: inward.y } : { x: home.x + 1.9, y: home.y - 0.2 };
  }
  function placeTool(id, opts) {
    // An altar mat takes the place of the one that is out. The drawer steps aside to show it, then returns, so several can be tried.
    if (getToolById(id)?.mat) {
      setAltarMat(getToolById(id).mat);
      audio.playWoodSet(false);
      syncProps();
      tableDrawer?.peek();
      return;
    }
    // A season's ritual starts with its story; the drawer is where it waits until they join
    if (id === 'twelve-nights') { tableDrawer?.close(); tellEvent(); return; }
    // Rituals open in their own room; nothing is set down on the table.
    if (getToolById(id)?.kind === 'ritual') {
      recordRecent(id, TABLE_TOOLS);
      dispatchEvent(new CustomEvent('mm:placed', { detail: id }));
      if (tableDrawer?.isOpen) tableDrawer.close();
      // Stand the candle just right of the deck; the coins are cast on the open cloth below it
      const home = sim.getDeckHome?.() || { x: 0, y: 0 };
      if (id === 'orrery' || id === 'astrolabe' || id === 'volvelle') {
        const dragged = opts?.via === 'drag';
        const at = dragged ? tablePointFor(id, opts) : null;
        const call = { at, openNow: !dragged };
        if (id === 'orrery') window.__MM_ORRERY__?.place(call);
        else if (id === 'astrolabe') window.__MM_ASTROLABE__?.place(call);
        else window.__MM_VOLVELLE__?.place(call);
      }
      else if (id === 'iching-coins') tableCoins?.then((c) => c.place(0, home.y - 1.95));
      else tableCandle?.then((c) => {
        const spot = candleSpot();
        c.place(spot.x, spot.y, id === 'candle-clarity' ? 'Clarity' : 'Release');
      });
      return false;
    }
    const focus = Boolean(opts?.focus) && guideStep === 'done';
    if (isOut(id)) {
      putAwayTool(id);
      return;
    }
    const tool = getToolById(id);
    if (!tool) return;
    if (tool.kind !== 'deck' && !opts?.quiet) dispatchEvent(new CustomEvent('mm:did', { detail: 'dice' }));
    if (!opts?.quiet) dispatchEvent(new CustomEvent('mm:placed', { detail: id }));
    // Swapping decks on the day's spread stays on it, card drawn or not. Read before the old deck
    // is put away, which resets the spread.
    // The featured slot is never the day's spread: it opens the deck to be explored.
    if (focus) dayWanted = false;
    const stayOnDay = !focus && (dayWanted || activeSpreadId === 'daily');
    if (ONE_TOOL) {
      if (deckOnTable) putAwayDeck();
      tableTools = [];
    } else if (tool.kind === 'deck' && parked.size + (deckOnTable ? 1 : 0) >= MAX_DECKS) {
      showToast('Three decks is the limit. Put one away first.', 2600);
      wick?.tried('full');
      return false;
    }
    const at = tablePointFor(id, opts);
    if (id !== dailyId && !stayOnDay) finishDaily();
    if (window.mmTrack) window.mmTrack('drawer', id);
    recordRecent(id, TABLE_TOOLS);
    if (tool.kind === 'deck' && (MIXED || !deckOnTable)) {
      const onNights = !quietTable && activeSpreadId === 'twelve-nights' && nightNow();
      const live = makeDeckLive(id, at);
      if (onNights) Promise.resolve(live).then(() => {
        if (activeDeckId !== id || activeSpreadId !== 'twelve-nights') return;
        syncResting(); // its months are free for it now
        layNights(loadNights(nightNow().year));
        updateHud();
      });
      if (stayOnDay) Promise.resolve(live).then(() => {
        if (activeDeckId !== id) return;
        actions.selectSpread('daily');
        layDayCard(); // bringing the card's own deck back lays it down again
        updateHud();
      });
      if (focus) Promise.resolve(live).then(() => {
        if (activeDeckId !== id) return;
        if (activeSpreadId === 'twelve-nights') return; // another deck for another night: the mat stays out
        if (activeSpreadId !== 'free') actions.selectSpread('free');
        actions.setViewMode('in-hand');
      });
      return live;
    }
    tableTools.push({ id, x: at.x, y: at.y });
    audio.playWoodSet(tool.kind !== 'deck');
    syncProps();
    saveTools();
  }

  function putAwayTool(id) {
    if (getToolById(id)?.mat) {
      setAltarMat(null);
      audio.playWoodSet(false);
      syncProps();
      tableDrawer?.peek();
      return;
    }
    // Putting the day's deck away is how someone swaps it: the card of the day stays out (Matthew, 2027-01-01).
    // Only the banner's ×, or choosing another spread, ends it.
    if (id === dailyId && activeSpreadId === 'daily') dayWanted = !dayCard();
    if (id === 'intention-candle' || id === 'candle-clarity') {
      candleApi?.remove();
      audio.playWoodSet(false);
    } else if (id === 'orrery') {
      window.__MM_ORRERY__?.remove();
      audio.playWoodSet(false);
    } else if (id === 'astrolabe') {
      window.__MM_ASTROLABE__?.remove();
      audio.playWoodSet(false);
    } else if (id === 'volvelle') {
      window.__MM_VOLVELLE__?.remove();
      audio.playWoodSet(false);
    } else if (id === 'iching-coins') {
      coinsApi?.remove();
      audio.playWoodSet(false);
    } else if (deckOnTable && activeDeckId === id) {
      putAwayDeck();
    } else {
      tableTools = tableTools.filter((t) => t.id !== id);
      parked.delete(id);
      audio.playWoodSet(false);
    }
    syncProps();
    saveTools();
  }

  if (drawerEl) {
    tableDrawer = new TableDrawerController({
      headerEl: document.querySelector('.sitebar'),
      handleEl: document.getElementById('drawer-handle'),
      drawerEl,
      scrimEl: document.getElementById('drawer-scrim'),
      shelfEl: document.getElementById('drawer-shelf'),
      ghostEl: document.getElementById('drawer-drag-ghost'),
      dropZoneEl: document.getElementById('drawer-drop-zone'),
      emptyPromptEl: document.getElementById('empty-table-prompt'),
      onPlaceTool: (id, opts) => {
        if (guideLocksDrawer()) return false;
        if (isOut(id)) { putAwayTool(id); return; }
        if (placeTool(id, opts && (opts.via === 'drag' || opts.focus) ? opts : null) === false) return false;
        if (!tableDrawer?.isOpen) showDrawerTipOnce(); // not over an open drawer, after a mat
        // One tool at a time: picking closes the drawer. Multi-tool mode keeps it open,
        // except for the featured deck, which opens in focus on the table.
        if ((ONE_TOOL || opts?.focus) && tableDrawer && tableDrawer.isOpen) tableDrawer.close();
      },
      // Tapping a brass instrument's empty cubby opens it directly; dragging it off the table puts it away.
      onPutAwayTool: id => {
        if (guideLocksDrawer()) return;
        if (id === 'orrery' || id === 'astrolabe' || id === 'volvelle') {
          tableDrawer.close();
          if (id === 'orrery') window.__MM_ORRERY__?.place({ openNow: true });
          else if (id === 'astrolabe') window.__MM_ASTROLABE__?.place({ openNow: true });
          else window.__MM_VOLVELLE__?.place({ openNow: true });
          return;
        }
        putAwayTool(id);
      },
      onPutAwayDeck: () => { if (!guideLocksDrawer()) putAwayTool(activeDeckId); },
    });

    // Drawer sounds + the handle's "pull me" glow until it's been opened once
    const handleEl = document.getElementById('drawer-handle');
    const origOpen = tableDrawer.open.bind(tableDrawer);
    const origClose = tableDrawer.close.bind(tableDrawer);
    tableDrawer.open = () => {
      if (guideLocksDrawer()) return;
      if (!tableDrawer.isOpen) audio.playDrawer(true);
      try { window.localStorage.setItem('mm_drawer_opened', '1'); } catch (_) {}
      if (handleEl) handleEl.classList.remove('is-inviting');
      origOpen();
      updateOpenDrawerCta();
    };
    // Nothing out: a centered Open Drawer button; closing the drawer brings it back
    const tableEmpty = () => !deckOnTable && !deckLoading && tableTools.length === 0;
    let openDrawerCta = null;
    function updateOpenDrawerCta() {
      if (!openDrawerCta) {
        openDrawerCta = document.createElement('button');
        openDrawerCta.type = 'button';
        openDrawerCta.id = 'open-drawer-cta';
        openDrawerCta.textContent = 'Open Drawer';
        openDrawerCta.addEventListener('click', () => tableDrawer.open());
        (document.querySelector('main.stage') || document.body).appendChild(openDrawerCta);
      }
      const inUse = coinsApi?.state || window.__MM_ORRERY__?.state || window.__MM_ASTROLABE__?.state || window.__MM_VOLVELLE__?.state;
      openDrawerCta.classList.toggle('is-visible', tableEmpty() && !inUse && !tableDrawer.isOpen);
      if (ONE_TOOL) document.body.classList.toggle('table-empty', tableEmpty()); // hides the rest of the table's controls
    }
    refreshDrawerCta = updateOpenDrawerCta;
    if (ONE_TOOL) document.body.classList.add('one-tool');
    initHomeScreenAsk();
    showDaily();
    tableDrawer.close = () => {
      // Closing on an empty table is allowed: the Open Drawer button comes back (refusing left a half-dragged drawer)
      if (tableDrawer.isOpen) audio.playDrawer(false);
      origClose();
      updateOpenDrawerCta();
    };
    try {
      if (handleEl && !window.localStorage.getItem('mm_drawer_opened')) handleEl.classList.add('is-inviting');
    } catch (_) {}

    // Restore the table (or first visit: Pocket deck live for the guide)
    let saved = null;
    try { saved = JSON.parse(window.localStorage.getItem(TOOLS_KEY) || 'null'); } catch (_) {}
    const qp = new URLSearchParams(window.location.search);
    if (saved && Array.isArray(saved.tools)) {
      tableTools = saved.tools.filter((t) => getToolById(t.id) && t.id !== activeDeckId).map((t) => ({ ...t, ...clampToCloth(t.id, t.x, t.y) }));
      if (saved.livePos && deckOnTable && sim.setDeckHome) sim.setDeckHome(saved.livePos.x, saved.livePos.y, true);
    } else if (MIXED || (ONE_TOOL && !qp.get('deck'))) {
      // First visit: no resting tools; only the guide's live deck, if present.
      tableTools = [];
    } else {
      const defaults = getDefaultTableTools();
      tableTools = defaults.filter((d) => getToolById(d.id) && getToolById(d.id).kind !== 'deck').map((t) => ({ ...t, ...clampToCloth(t.id, t.x, t.y) }));
      const deckSpot = defaults.find((d) => d.id === activeDeckId);
      if (deckSpot && deckOnTable && sim.setDeckHome) sim.setDeckHome(deckSpot.x, deckSpot.y, true);
    }
    // A first visit finds an unlit candle beside the deck. Put it away and it stays away.
    if (!saved && !qp.get('set')) tableCandle?.then((c) => {
      if (c.state) return;
      // Off the mat at the upper left, out of the way of the cards. The crow looks in from the right.
      const r = renderer.canvas.getBoundingClientRect();
      const spot = innerWidth >= 700 ? { x: -3.6, y: 3 } : renderer.screenToTable(r.left + 70, r.top + 200);
      c.place(spot.x, spot.y, 'Release', true);
    });
    let deferDeckAway = false;
    if (ONE_TOOL) {
      const boxWasOut = (!saved || saved.live === null) && tableTools.length && !((qp.get('deck') || dailyId) && deckOnTable);
      if (deckOnTable && !boxWasOut) {
        tableTools = [];
        if (sim.setDeckHome) { const c = centerSpot(activeDeckId); sim.setDeckHome(c.x, c.y, true); }
      } else {
        tableTools = tableTools.slice(-1).map((t) => ({ ...t, ...centerSpot(t.id) }));
        if (deckOnTable) deferDeckAway = true;
      }
    }
    // Already pulled today and that deck is out: the card is still in its place.
    if (guideStep === 'done' && deckOnTable && !model.tableIds.length && dayCard()?.deck === activeDeckId) {
      actions.selectSpread('daily');
      layDayCard();
      updateHud();
    }
    // Today's deck stays put after a reload, even if nothing has been drawn yet.
    if (dailyId) { saveTableState(dailyId); saveTools(); }
    // A link about a dice box (?set=, the QR insert, ?box) makes sure that box is out.
    const setParam = qp.get('set');
    if (setParam && getToolById(setParam) && !isOut(setParam)) {
      if (ONE_TOOL) {
        if (deckOnTable) deferDeckAway = true;
        tableTools = [];
      }
      const at = ONE_TOOL ? centerSpot(setParam) : findOpenTableSpot(setParam, occupied());
      tableTools.push({ id: setParam, x: at.x, y: at.y });
    }
    if (MIXED && deckOnTable && getToolById(activeDeckId) && sim.setDeckHome) {
      tableTools = tableTools.filter((t) => getToolById(t.id).kind !== 'deck');
      const c = firstSit ? centerSpot(activeDeckId) : deckColumn(activeDeckId); // the first lesson is moving it out of the middle
      sim.setDeckHome(c.x, c.y, true);
    }
    syncProps();
    saveTools();
    // The live deck can only be put away once the whole app has finished setting up
    if (deferDeckAway) {
      setTimeout(() => {
        if (deckOnTable) putAwayDeck();
        syncProps();
        saveTools();
      }, 0);
    }

    // Press & hold (or drag) a resting tool to move it; tap a resting deck to bring it to life;
    // knock twice on a box lid.
    let press = null;
    let lastBoxTap = { id: null, t: 0 };
    let boxOpenTimer = null;

    // Opening a box: the camera glides down over it, the glass lid lifts, and the
    // casting view (the dice page in embed mode) fades in right where the box is.
    let boxView = null;
    let boxFrame = null;
    let boxViewId = null;
    let camBefore = null;
    function ensureBoxView() {
      if (boxView) return;
      boxView = document.createElement('div');
      boxView.id = 'box-view';
      boxView.innerHTML = '<iframe title="Casting box" allow="camera; microphone; clipboard-write; web-share"></iframe>' +
        '<button type="button" class="box-view-close" aria-label="Close the box and go back to the table">' +
        '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>Table</button>' +
        '<button type="button" class="box-view-fav" aria-pressed="false" aria-label="Favorite this dice box">' +
        '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1.1 5.8L12 16.8l-5.3 2.8 1.1-5.8-4.3-4.1 5.9-.8z"/></svg></button>';
      document.body.appendChild(boxView);
      boxFrame = boxView.querySelector('iframe');
      boxView.querySelector('.box-view-close').addEventListener('click', closeBox);
      boxView.querySelector('.box-view-fav').addEventListener('click', (e) => {
        if (boxViewId) e.currentTarget.setAttribute('aria-pressed', String(toggleFavorite(boxViewId)));
      });
    }
    // Launch mode: a box out of the drawer goes straight to casting, no table step in between.
    // (openBox/closeBox with the camera glide stay for when several tools share the table.)
    const BOX_DIRECT = ONE_TOOL;
    // Switching tools: the open box lifts away and fades out first, then the next tool comes in.
    let swapToken = 0;
    function fadeOutBox(then) {
      const token = ++swapToken;
      boxView.classList.remove('is-open');
      boxView.classList.add('is-leaving');
      setTimeout(() => {
        if (token !== swapToken) return;
        boxView.classList.remove('is-leaving');
        if (then) then(token);
      }, 280);
    }
    afterSync = () => {
      updateOpenDrawerCta();
      if (renderer.hiddenProp && boxViewId && !tableTools.some((t) => t.id === boxViewId)) closeBox();
      if (!BOX_DIRECT) return;
      const box = !deckOnTable && tableTools.find((t) => getToolById(t.id).kind === 'dice-box');
      const isOpen = boxView && boxView.classList.contains('is-open');
      if (box) {
        renderer.setProps([]); // the cast view is the box; keep the cloth behind it bare
        if (isOpen && boxViewId === box.id) return;
        if (isOpen) fadeOutBox(() => showBoxDirect(box.id));
        else showBoxDirect(box.id);
      } else if (isOpen) {
        fadeOutBox(() => document.body.classList.remove('box-open'));
      }
    };
    setTimeout(() => afterSync(), 0);
    const paintBoxFav = (id) => boxView.querySelector('.box-view-fav').setAttribute('aria-pressed', String(isFavorite(id)));
    function showBoxDirect(id) {
      ensureBoxView();
      paintBoxFav(id);
      boxView.classList.add('is-direct');
      document.body.classList.add('box-open');
      const token = ++swapToken;
      if (boxViewId !== id) {
        // Stay hidden until the new page has replaced the old one; it then fades its own box in
        boxViewId = id;
        const oldDoc = boxFrame.contentDocument;
        boxFrame.src = '/dice?set=' + encodeURIComponent(id) + '&embed=1';
        const t0 = performance.now();
        const wait = () => {
          if (token !== swapToken) return;
          const d = boxFrame.contentDocument;
          if ((d && d !== oldDoc && d.readyState !== 'uninitialized' && d.body) || performance.now() - t0 > 4000) {
            boxView.classList.add('is-open');
            return;
          }
          requestAnimationFrame(wait);
        };
        requestAnimationFrame(wait);
      } else {
        boxView.classList.add('is-open');
        boxFrame.contentWindow?.mmOpenBox?.();
      }
    }
    openDice = openBox;
    let opening = null, closing = false;
    const BOX_FADE = 380; // matches the #box-view crossfade in table.css
    // where the casting page draws its box, in this page's coordinates
    const boxSeat = () => {
      const fig = boxFrame.contentDocument?.querySelector('.fig');
      if (!fig) return null;
      const f = boxFrame.getBoundingClientRect();
      const r = fig.getBoundingClientRect(); // where it is on screen now: it stays put while the sheet scrolls
      return { left: f.left + r.left, top: f.top + r.top, width: fig.offsetWidth, height: fig.offsetHeight };
    };
    function openBox(t) {
      if (BOX_DIRECT) return showBoxDirect(t.id);
      if (opening || closing) return;
      ensureBoxView();
      paintBoxFav(t.id);
      document.body.classList.add('box-open'); // the card controls step away while the box is in focus
      audio.playDrawer(true);
      const src = '/dice?set=' + encodeURIComponent(t.id) + '&embed=1';
      const again = boxViewId === t.id;
      const oldDoc = again ? null : boxFrame.contentDocument;
      if (!again) {
        boxViewId = t.id;
        boxFrame.src = src;
      }
      if (window.mmTrack) window.mmTrack('openbox', t.id);
      // The box on the mat stays put until the casting page can take it over, lid and dice as they are
      const token = (opening = {});
      const t0 = performance.now();
      const wait = () => {
        if (opening !== token) return;
        const d = boxFrame.contentDocument;
        const ready = d && d !== oldDoc && d.documentElement?.classList.contains('lidReady');
        if (!ready && performance.now() - t0 < 12000) return void requestAnimationFrame(wait);
        // lean in over the box on the mat, then let the casting page take it over right where it is
        renderer.focusBox(t.id, boxSeat()).then((there) => {
          if (!there || opening !== token) return;
          opening = null;
          // the casting page dissolves in over the box on the mat; the mat's copy goes once it is covered
          boxFrame.contentWindow?.mmOpenBox?.(null);
          boxView.classList.add('is-open');
          setTimeout(() => {
            if (!closing && boxViewId === t.id && boxView.classList.contains('is-open')) renderer.hiddenProp = t.id;
          }, BOX_FADE);
        });
      };
      requestAnimationFrame(wait);
    }
    function closeBox() {
      if (!boxView || closing) return;
      opening = null;
      const id = boxViewId, frame = boxFrame.contentWindow;
      let handed = false;
      const done = () => {
        if (handed) return;
        handed = true;
        // the mat's box is back underneath while the casting page dissolves away, then the camera eases back
        renderer.hiddenProp = null;
        boxView.classList.remove('is-open');
        setTimeout(() => {
          closing = false;
          document.body.classList.remove('box-open');
          document.body.classList.add('box-returning');
          setTimeout(() => document.body.classList.remove('box-returning'), 600);
          renderer.unfocusBox();
        }, BOX_FADE);
      };
      closing = true;
      audio.playWoodSet(true);
      frame?.mmSaveBox?.();
      if (id) refreshDiceBox(id); // the box on the mat shows the dice where they were left
      const back = renderer.hiddenProp && frame?.mmCloseBox?.(null);
      if (!back) return done();
      back.then(done);
      setTimeout(done, 2000);
    }
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && boxView && boxView.classList.contains('is-open')) closeBox();
    });
    propAt = (cx, cy) => hitProp(cx, cy);
    const hitProp = (cx, cy) => {
      if (parked.size && !(deckOnTable && renderer.hitTestCard(cx, cy))) {
        const pt = renderer.screenToTable(cx, cy, 0);
        for (const t of tableTools) {
          const d = parked.get(t.id);
          if (!d || !pt) continue;
          for (const id of d.model.tableIds) {
            const b = d.sim.bodies.get(id);
            if (b && Math.abs(pt.x - b.x) <= d.sim.cardW * 0.5 && Math.abs(pt.y - b.y) <= d.sim.cardH * 0.5) return { t, pt };
          }
        }
      }
      for (let i = tableTools.length - 1; i >= 0; i--) {
        const t = tableTools[i];
        const p = propFor(t);
        const pt = renderer.screenToTable(cx, cy, p.d);
        if (pt && Math.abs(pt.x - t.x) <= p.w * 0.5 && Math.abs(pt.y - t.y) <= p.h * 0.5) return { t, pt };
      }
      return null;
    };
    const beginMove = () => {
      if (!press || press.moving) return;
      press.moving = true;
      press.t.lift = 0.42;
      audio.playWoodSet(false);
      try { if (navigator.vibrate) navigator.vibrate(14); } catch (_) {}
      // Move it to the top of the pile while carried
      tableTools = tableTools.filter((x) => x !== press.t).concat(press.t);
      syncProps();
    };
    // The bird's open book, out by his lantern. A tap opens it; a drag still moves the table.
    const onBook = (e) => {
      const crow = renderer.crow;
      if (e.target !== canvasEl || !crow?.lantern || document.body.classList.contains('deck-up') || hitProp(e.clientX, e.clientY)) return false;
      const b = openBookSpot(crow.lantern, crow.side), pt = renderer.screenToTable(e.clientX, e.clientY, b.z);
      return Boolean(pt) && Math.abs(pt.x - b.x) <= b.w / 2 && Math.abs(pt.y - b.y) <= b.h / 2;
    };
    let bookPress = null;
    window.addEventListener('pointerdown', (e) => { bookPress = e.isPrimary && onBook(e) ? { x: e.clientX, y: e.clientY, at: Date.now() } : null; }, true);
    window.addEventListener('pointerup', (e) => {
      const from = bookPress;
      bookPress = null;
      if (!from || Date.now() - from.at > 500 || Math.hypot(e.clientX - from.x, e.clientY - from.y) > 10) return;
      import('../table/bird-book.js?v=2').then((m) => m.showBirdBook('contents'));
    }, true);
    window.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse' && !e.buttons && onBook(e)) canvasEl.style.cursor = 'pointer'; });
    window.addEventListener('pointerdown', (e) => {
      if (e.target !== canvasEl || !e.isPrimary) return;
      gestures.selectOnly = false;
      if (document.body.classList.contains('deck-up')) return;
      const hit = hitProp(e.clientX, e.clientY);
      if (!hit) return;
      if (parked.has(hit.t.id)) {
        // switch first and let the touch through to the card gestures
        activateParked(hit.t.id);
        gestures.selectOnly = true;
        return;
      }
      e.stopPropagation();
      canvasEl.style.cursor = 'pointer';
      press = { t: hit.t, pid: e.pointerId, sx: e.clientX, sy: e.clientY, ox: hit.pt.x - hit.t.x, oy: hit.pt.y - hit.t.y, moving: false, timer: setTimeout(beginMove, 300) };
    }, true);
    // with a mouse, the hand shows over anything on the table that can be opened or picked up
    window.addEventListener('pointermove', (e) => {
      if (press || e.pointerType !== 'mouse' || e.buttons) return;
      const over = e.target === canvasEl && !document.body.classList.contains('deck-up') && hitProp(e.clientX, e.clientY);
      canvasEl.style.cursor = over ? 'pointer' : '';
    });
    window.addEventListener('pointermove', (e) => {
      if (!press || e.pointerId !== press.pid) return;
      e.stopPropagation();
      if (!press.moving && Math.hypot(e.clientX - press.sx, e.clientY - press.sy) > 10) {
        clearTimeout(press.timer);
        beginMove();
      }
      if (press.moving) {
        const pt = renderer.screenToTable(e.clientX, e.clientY, 0);
        if (pt) {
          const c = clampToCloth(press.t.id, pt.x - press.ox, pt.y - press.oy);
          press.t.x = c.x;
          press.t.y = c.y;
          syncProps();
        }
        if (tableDrawer) tableDrawer.updatePutAwayDropZone(true, e.clientY, press.t.id);
      }
    }, true);
    const endPress = (e) => {
      if (!press || e.pointerId !== press.pid) return;
      e.stopPropagation();
      clearTimeout(press.timer);
      const st = press;
      canvasEl.style.cursor = '';
      press = null;
      if (st.moving) {
        st.t.lift = 0;
        if (tableDrawer?.finishPutAwayDrag(e.clientY, { cancelled: e.type === 'pointercancel', toolId: st.t.id })) {
          putAwayTool(st.t.id);
          return;
        }
        if (tableDrawer) tableDrawer.updatePutAwayDropZone(false);
        audio.playWoodSet(getToolById(st.t.id).kind !== 'deck');
        syncProps();
        saveTools();
        return;
      }
      if (e.type === 'pointercancel') return;
      const tool = getToolById(st.t.id);
      if (tool.kind === 'deck') {
        makeDeckLive(tool.id, { x: st.t.x, y: st.t.y });
        return;
      }
      const now = performance.now();
      if (lastBoxTap.id === tool.id && now - lastBoxTap.t < 420) {
        audio.playKnock();
        lastBoxTap = { id: null, t: 0 };
        return;
      }
      lastBoxTap = { id: tool.id, t: now };
      clearTimeout(boxOpenTimer);
      boxOpenTimer = setTimeout(() => {
        if (lastBoxTap.id === tool.id) openBox(st.t);
      }, 300);
    };
    window.addEventListener('pointerup', endPress, true);
    window.addEventListener('pointercancel', endPress, true);
  }

  function bindHoldTrayFab({ buttonEl, trayName, trayEl, holdMs = 190, allowHold = () => true, onQuickTap }) {
    let holdTimer = null;
    let activePointerId = null;
    let openedByHold = false;
    let startY = 0;
    let hoveredItem = null;
    let suppressNextClick = false;

    const clearTimer = () => {
      if (holdTimer) {
        clearTimeout(holdTimer);
        holdTimer = null;
      }
    };

    const setHovered = (item) => {
      if (hoveredItem === item) return;
      if (hoveredItem) hoveredItem.classList.remove('is-hovered');
      hoveredItem = item;
      if (hoveredItem) hoveredItem.classList.add('is-hovered');
    };

    buttonEl.addEventListener('pointerdown', (e) => {
      if (e.button === 2) return;
      e.preventDefault();
      audio.unlock();
      activePointerId = e.pointerId;
      openedByHold = false;
      startY = e.clientY;
      setHovered(null);
      try {
        buttonEl.setPointerCapture(e.pointerId);
      } catch {
        // ignore
      }

      if (allowHold()) {
        clearTimer();
        holdTimer = setTimeout(() => {
          holdTimer = null;
          if (activePointerId === e.pointerId) {
            openedByHold = true;
            dispatchEvent(new CustomEvent('mm:gesture', { detail: 'hold' }));
            setOpenTray(trayName);
          }
        }, holdMs);
      }
    });

    buttonEl.addEventListener('pointermove', (e) => {
      if (e.pointerId !== activePointerId) return;
      if (!openedByHold && allowHold() && startY - e.clientY > 18) {
        clearTimer();
        openedByHold = true;
        setOpenTray(trayName);
      }
      if (openTray === trayName) {
        const hitEl = document.elementFromPoint(e.clientX, e.clientY);
        const item = hitEl && hitEl.closest ? hitEl.closest('.tray-item') : null;
        setHovered(item && trayEl.contains(item) ? item : null);
      }
    });

    const finishPointer = (e, cancelled) => {
      if (e.pointerId !== activePointerId) return;
      clearTimer();
      activePointerId = null;
      suppressNextClick = true;
      setTimeout(() => {
        suppressNextClick = false;
      }, 320);

      const chosen = !cancelled ? hoveredItem : null;
      setHovered(null);

      if (cancelled) return;

      if (openedByHold) {
        if (chosen) {
          chosen.click();
        }
        return;
      }

      onQuickTap();
    };

    buttonEl.addEventListener('pointerup', (e) => finishPointer(e, false));
    buttonEl.addEventListener('pointercancel', (e) => finishPointer(e, true));

    buttonEl.addEventListener('click', (e) => {
      if (suppressNextClick) {
        e.preventDefault();
        return;
      }
      onQuickTap();
    });
  }

  {
    const touches = new Map();
    let pair = null;
    const deckAt = (cx, cy) => {
      const pt = renderer.screenToTable(cx, cy, 0.2);
      if (!pt) return null;
      const on = (s, b, grow = 0.75) => b && Math.abs(pt.x - b.x) <= s.cardW * grow && Math.abs(pt.y - b.y) <= s.cardH * grow;
      const decks = [...(deckOnTable ? [[activeDeckId, { model, sim }]] : []), ...parked];
      for (const [id, d] of decks) {
        const home = d.sim.getDeckHome?.();
        if (on(d.sim, home) || d.model.tableIds.some((c) => on(d.sim, d.sim.bodies.get(c), 0.55))) return id;
      }
      return null;
    };

    window.addEventListener('pointerdown', (e) => {
      if (e.pointerType !== 'touch' || e.target.closest('button, a, input, dialog, .tool-drawer, .sitebar, .sheet')) return;
      touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (touches.size === 2) pair = { at: e.timeStamp, points: [...touches.values()].map((p) => ({ ...p })), moved: false };
      else if (touches.size > 2) pair = null;
    }, true);
    window.addEventListener('pointermove', (e) => {
      const start = touches.get(e.pointerId);
      if (pair && start && Math.hypot(e.clientX - start.x, e.clientY - start.y) > 18) pair.moved = true;
    }, true);
    const lift = (e) => {
      if (!touches.delete(e.pointerId) || touches.size) return;
      const two = pair; pair = null;
      if (!two || two.moved || e.type !== 'pointerup' || e.timeStamp - two.at > 350) return;
      const [a, b] = two.points;
      const id = deckAt((a.x + b.x) / 2, (a.y + b.y) / 2) || deckAt(a.x, a.y) || deckAt(b.x, b.y);
      if (id) { dispatchEvent(new CustomEvent('mm:gesture', { detail: 'gatherOne' })); setTimeout(() => gatherOne(id), 0); }
    };
    window.addEventListener('pointerup', lift, true);
    window.addEventListener('pointercancel', lift, true);

    // Hold the bare cloth and every deck lifts; flick up and they all go back to the drawer.
    let hold = null;
    const setDown = () => {
      if (!hold) return;
      clearTimeout(hold.timer);
      if (hold.lifted) { sweep.want = 0; audio.playDeckPickOrSet(true); }
      hold = null;
    };
    const fling = () => {
      hold = null;
      const h = canvas.getBoundingClientRect(), x = h.left + h.width / 2;
      const low = renderer.screenToTable(x, h.top + h.height * 0.7, 0), high = renderer.screenToTable(x, h.top + h.height * 0.3, 0);
      const far = Math.hypot(high.x - low.x, high.y - low.y) || 1;
      sweep.dir = { x: (high.x - low.x) / far, y: (high.y - low.y) / far };
      sweep.then = () => {
        const out = [...parked.keys(), ...(deckOnTable ? [activeDeckId] : [])];
        for (const id of out) putAwayTool(id);
        syncResting();
      };
      audio.playFanSweep(false);
      dispatchEvent(new CustomEvent('mm:gesture', { detail: 'sweep' }));
      if (reducedMotion) sweep.away = 99;
    };
    canvas.addEventListener('pointerdown', (e) => {
      if (hold) { setDown(); return; } // a second finger means something else
      if (!e.isPrimary || e.button !== 0 || sweep.then || guideStep !== 'done' || gestures.selectOnly) return;
      if (!allDecks().length || document.body.classList.contains('deck-up') || sim.isInHand || sim.isInspectingCard) return;
      if (renderer.hitTestCard(e.clientX, e.clientY) || deckAt(e.clientX, e.clientY)) return;
      hold = { id: e.pointerId, x: e.clientX, y: e.clientY, lifted: false };
      hold.timer = setTimeout(() => {
        if (!hold) return;
        hold.lifted = true;
        hold.y = hold.lastY ?? hold.y;
        gestures.gesture = null; // this finger no longer pans or taps the table
        sweep.want = 1;
        audio.playDeckPickOrSet(false);
        try { if (navigator.vibrate) navigator.vibrate(18); } catch (_) {}
        showToast('Flick up to put the decks away', 2200);
      }, 600);
    });
    window.addEventListener('pointermove', (e) => {
      if (!hold || e.pointerId !== hold.id) return;
      hold.lastY = e.clientY;
      if (!hold.lifted) {
        if (Math.hypot(e.clientX - hold.x, e.clientY - hold.y) > 10) setDown();
      } else if (hold.y - e.clientY > 70) fling();
    }, true);
    const release = (e) => {
      if (!hold || e.pointerId !== hold.id) return;
      if (hold.lifted && e.type === 'pointerup' && hold.y - e.clientY > 40) fling();
      else setDown();
    };
    window.addEventListener('pointerup', release, true);
    window.addEventListener('pointercancel', release, true);
  }

  bindHoldTrayFab({
    buttonEl: btnDraw,
    trayName: 'spreads',
    trayEl: traySpreads,
    holdMs: 190,
    allowHold: () => true,
    onQuickTap: () => {
      if (openTray === 'spreads') {
        setOpenTray(null);
      } else {
        setOpenTray(null);
        drawFromEvery();
      }
    },
  });

  bindHoldTrayFab({
    buttonEl: btnFabActions,
    trayName: 'actions',
    trayEl: trayActions,
    holdMs: 190,
    allowHold: () => true,
    onQuickTap: () => {
      if (openTray === 'actions') {
        setOpenTray(null);
      } else {
        setOpenTray(null);
        shuffleEvery('gentleShuffle');
      }
    },
  });

  bindHoldTrayFab({
    buttonEl: btnGather,
    trayName: 'gather',
    trayEl: trayGather,
    holdMs: 280,
    allowHold: () => !sim.isInHand,
    onQuickTap: () => {
      setOpenTray(null);
      if (sim.isInHand) {
        actions.setViewMode('table');
      } else {
        actions.gatherAll();
      }
    },
  });

  window.addEventListener('pointerdown', (e) => {
    if (openTray && !fabCluster.contains(e.target)) {
      setOpenTray(null);
    }
    if (!settingsPopover.hidden && !settingsPopover.contains(e.target) && !btnSettings.contains(e.target)) {
      setSettingsOpen(false);
    }
  });

  const runTrayAction = (fn) => () => {
    setOpenTray(null);
    fn();
  };

  btnActiveSpread.addEventListener('click', () => {
    setOpenTray(null);
    dayWanted = false;
    actions.selectSpread('free');
  });

  // The drawer's Today column starts the card of the day the same way the spread menu does.
  let freshPull = false; // a first visitor's pull: the day's deck takes the other's place, up out of the card's way
  window.addEventListener('mm:daycard', () => {
    // A first visitor who goes straight for the day's card gets the card. The walkthrough waits for their next visit.
    if (firstSit) { firstSit = false; finishGuide(); freshPull = true; }
    tableDrawer?.close();
    document.querySelector('[data-spread="daily"]')?.click();
  });

  for (const btn of spreadButtons) {
    btn.addEventListener('click', runTrayAction(async () => {
      if (btn.dataset.spread === 'twelve-nights') { await openTwelve(); return; }
      // The day's card always comes from the day's featured deck, so bring that out first.
      // Once pulled, go back to the deck it came from.
      const id = btn.dataset.spread === 'daily' && guideStep === 'done' && (dayCard()?.deck || featuredDeck(TABLE_TOOLS));
      if (freshPull && btn.dataset.spread === 'daily') {
        freshPull = false;
        if (id && ALLOWED_DECK_IDS.has(id) && activeDeckId !== id) {
          const was = activeDeckId;
          await switchDeck(id, { trackDrawer: false });
          putAwayTool(was);
        }
        const c = deckColumn(activeDeckId);
        sim.setDeckHome(c.x, c.y, false);
        syncProps();
        saveTools();
      } else if (id && ALLOWED_DECK_IDS.has(id) && !(deckOnTable && activeDeckId === id)) {
        quietTable = true; // no tips over the day's card
        try { if (isOut(id)) await makeDeckLive(id); else await placeTool(id); } finally { quietTable = false; }
      }
      dayWanted = btn.dataset.spread === 'daily' && !dayCard();
      if (btn.dataset.spread !== 'daily') { actions.selectSpread(btn.dataset.spread); return; }
      // Start from a clear cloth, so an older card is never mistaken for today's.
      if (model.tableIds.length || model.isFanned || model.isCutOpen) actions.gatherCards();
      actions.selectSpread('daily');
      layDayCard();
      updateHud();
      dayWanted = !dayCard();
    }));
  }

  btnHand.addEventListener('click', runTrayAction(() =>
    actions.setViewMode(sim.isInHand ? 'table' : 'in-hand')
  ));
  btnBridge.addEventListener('click', runTrayAction(() => shuffleEvery('bridgeShuffle')));
  btnAgitate.addEventListener('click', runTrayAction(() => shuffleEvery('aggressiveShuffle', 0.88)));
  btnCut.addEventListener('click', runTrayAction(() => actions.cutOrRejoin(0.5)));
  btnFan.addEventListener('click', runTrayAction(() => actions.toggleFan()));
  btnReset.addEventListener('click', runTrayAction(() => actions.resetDeck()));
  btnGatherAll.addEventListener('click', runTrayAction(() => actions.gatherAll()));
  // Brings the table up to three decks. What is already out stays, cards and all.
  let dealingDecks = false;
  document.getElementById('btn-random').addEventListener('click', runTrayAction(async () => {
    if (dealingDecks || guideStep !== 'done') return;
    // cards only: the rune bag and the tile sets aren't decks to them
    const isCards = (t) => t.kind === 'deck' && !['elder-futhark', 'celestial-tiles', 'animal-arcana'].includes(t.id);
    const decks = TABLE_TOOLS.filter((t) => isCards(t) && ALLOWED_DECK_IDS.has(t.id));
    const need = MAX_DECKS - TABLE_TOOLS.filter((t) => isCards(t) && isOut(t.id)).length;
    if (need <= 0) { showToast('Three decks are already out. Put one away first.', 2600); return; }
    dealingDecks = true;
    try {
      const pool = decks.filter((t) => !isOut(t.id));
      const picks = [];
      while (picks.length < need && pool.length) picks.push(...pool.splice(Math.floor(Math.random() * pool.length), 1));
      if (sim.isInHand) actions.setViewMode('table');
      dayWanted = false;
      if (activeSpreadId === 'daily') actions.selectSpread('free'); // so a new deck doesn't take over the day's card
      for (const tool of picks) await placeTool(tool.id);
      showToast(picks.map((t) => t.label).join(' · '), 4200);
    } finally {
      dealingDecks = false;
    }
  }));

  btnSound.addEventListener('click', () => {
    const on = audio.toggle();
    btnSound.setAttribute('aria-pressed', String(on));
    btnSound.textContent = on ? 'On' : 'Muted';
  });

  btnMotion.addEventListener('click', () => {
    motion.toggle();
    if (
      typeof window.DeviceOrientationEvent !== 'undefined' &&
      typeof window.DeviceOrientationEvent.requestPermission === 'function'
    ) {
      window.DeviceOrientationEvent.requestPermission().catch(() => {});
    }
  });
  btnReducedMotion.addEventListener('click', () => {
    reducedMotion = !reducedMotion;
    syncReducedMotion();
  });

  // Guided readings and the tour, from Settings. They need a deck out.
  async function sitFromSettings(kind) {
    setSettingsOpen(false);
    setHelpOpen(false);
    closeCardMeaning();
    closeTableReading();
    if (sim.isInHand) sim.setViewMode('table');
    if (!deckOnTable) {
      placeTool(activeDeckId);
      for (let i = 0; i < 50 && (!deckOnTable || deckLoading); i++) await new Promise((ok) => setTimeout(ok, 150));
    }
    renderer.resetCamera();
    hideToast();
    updateHud();
    wick?.sit(kind, { full: true });
  }
  for (const b of document.querySelectorAll('[data-sit]')) b.addEventListener('click', () => sitFromSettings(b.dataset.sit));
  // The first visit's walkthrough, again, whenever they ask for it
  document.querySelector('[data-walk]')?.addEventListener('click', () => {
    setSettingsOpen(false);
    setHelpOpen(false);
    closeCardMeaning();
    closeTableReading();
    hideToast();
    startGuide();
  });

  // ---------- Tactile Peeking Meaning Card (free, no AI, no limit) ----------
  var deckDetour = false; // reading about the deck, by way of the link on a card's meaning (var: the HUD can update before this line)
  let sheetMode = 'card'; // 'card' meaning, or 'deck' info while the deck is held
  function measureMeaningOffsets() {
    const sheetH = meaningSheetEl.offsetHeight || 320;
    const peekH = meaningHandleEl.offsetHeight || 88;
    const peekY = Math.max(0, sheetH - peekH);
    const hiddenY = sheetH + 28;
    return { sheetH, peekH, peekY, hiddenY };
  }

  // The meaning, read out
  const meaningRead = document.getElementById('meaning-read');
  meaningRead.innerHTML = reader.speakerIcon;
  meaningRead.addEventListener('pointerdown', (e) => e.stopPropagation()); // not a pull on the sheet
  meaningRead.addEventListener('keydown', (e) => e.stopPropagation());
  meaningRead.addEventListener('click', (e) => {
    e.stopPropagation();
    if (meaningRead.getAttribute('aria-pressed') === 'true') { reader.stop(); return; }
    reader.wake();
    const words = [...document.querySelectorAll('#meaning-title, #meaning-orient-tag, #meaning-keywords, #meaning-source, #meaning-quote, #meaning-context, #meaning-text, #meaning-advice')]
      .filter((el) => !el.hidden && el.textContent.trim()).map((el) => el.textContent.trim().replace(/([^.!?”"])$/, '$1.')).join(' ');
    reader.read(words, () => meaningRead.setAttribute('aria-pressed', 'false'));
    meaningRead.setAttribute('aria-pressed', 'true');
  });

  function applyMeaningState(nextState) {
    if (nextState === 'hidden' && meaningRead.getAttribute('aria-pressed') === 'true') reader.stop();
    // Folding the sheet away ends the look at the deck: what peeks is the card again.
    if (deckDetour && nextState !== 'expanded') { deckDetour = false; renderCardMeaningView(); }
    meaningState = nextState;
    if (nextState === 'expanded' && (sheetMode === 'deck' || deckDetour)) dispatchEvent(new CustomEvent('mm:did', { detail: 'info' }));
    const deckPeek = sheetMode === 'deck' && nextState !== 'hidden';
    stageEl.classList.toggle('deck-info-peek', deckPeek);
    if (deckPeek) stageEl.style.setProperty('--deck-peek-h', (meaningHandleEl.offsetHeight || 88) + 'px');
    meaningSheetEl.dataset.state = nextState;
    meaningSheetEl.classList.remove('is-dragging');
    meaningHandleEl.setAttribute('aria-expanded', String(nextState === 'expanded'));
    meaningScrimEl.style.opacity = '';

    const { peekY, hiddenY } = measureMeaningOffsets();
    if (nextState === 'expanded') {
      meaningSheetEl.style.transform = 'translate3d(-50%, 0px, 0)';
      meaningScrimEl.hidden = false;
      requestAnimationFrame(() => {
        if (meaningState === 'expanded') meaningScrimEl.classList.add('is-visible');
      });
    } else if (nextState === 'peek') {
      meaningSheetEl.style.transform = `translate3d(-50%, ${Math.round(peekY)}px, 0)`;
      meaningScrimEl.classList.remove('is-visible');
      meaningScrimEl.hidden = true;
      meaningBodyEl.scrollTop = 0;
    } else {
      meaningSheetEl.style.transform = `translate3d(-50%, ${Math.round(hiddenY)}px, 0)`;
      meaningScrimEl.classList.remove('is-visible');
      meaningScrimEl.hidden = true;
      meaningGuideNoteEl.hidden = true;
      meaningBodyEl.scrollTop = 0;
    }
  }

  const meaningFavBtn = document.getElementById('meaning-fav');
  const paintFavorite = () => meaningFavBtn.setAttribute('aria-pressed', String(isFavorite(activeDeckId)));
  // Its own control: a press here must not drag or toggle the sheet underneath.
  for (const type of ['pointerdown', 'keydown']) meaningFavBtn.addEventListener(type, (e) => e.stopPropagation());
  meaningFavBtn.addEventListener('click', (e) => { e.stopPropagation(); toggleFavorite(activeDeckId); paintFavorite(); });

  // From a card's meaning to its deck's info card and back, on the same open sheet.
  const meaningBackBtn = document.getElementById('meaning-back');
  let cardScroll = 0;
  function openDeckFromCard() {
    cardScroll = meaningBodyEl.scrollTop;
    if (!renderDeckInfoView()) return;
    sheetMode = 'card'; // the deck is not in hand; only the sheet's text has changed
    deckDetour = true;
    meaningBackBtn.hidden = false;
    applyMeaningState('expanded');
    meaningBodyEl.scrollTop = 0;
    meaningBackBtn.focus({ preventScroll: true });
  }
  function backToCard() {
    if (!deckDetour) return;
    deckDetour = false;
    renderCardMeaningView();
    applyMeaningState('expanded');
    meaningBodyEl.scrollTop = cardScroll;
    meaningSubtitleEl.querySelector('.meaning-deck-link')?.focus({ preventScroll: true });
  }
  for (const type of ['pointerdown', 'keydown']) meaningBackBtn.addEventListener(type, (e) => e.stopPropagation());
  meaningBackBtn.addEventListener('click', (e) => { e.stopPropagation(); backToCard(); });

  // The same bottom sheet doubles as the deck's own info card while the deck is held.
  function renderDeckInfoView() {
    const about = deckManifest && deckManifest.about;
    if (!about) return false;
    sheetMode = 'deck';
    deckDetour = false;
    meaningBackBtn.hidden = true;
    meaningFavBtn.hidden = false;
    paintFavorite();
    document.querySelector('.deck-buy')?.remove();
    const buy = globalThis.mmDraws?.buyButton(activeDeckId, deckManifest.name);
    if (buy) meaningTextEl.before(buy);
    meaningTitleEl.textContent = deckManifest.name || 'This deck';
    meaningOrientTagEl.hidden = true;
    meaningPosTagEl.hidden = true;
    meaningKeywordsEl.textContent = [bagged() ? `About these ${noun()}` : 'About this deck', about.byline].filter(Boolean).join(' · ');
    const srcEl = document.getElementById('meaning-source');
    const quoteEl = document.getElementById('meaning-quote');
    srcEl.hidden = true;
    quoteEl.hidden = true;
    const ctxEl = document.getElementById('meaning-context');
    if (ctxEl) ctxEl.hidden = true;
    meaningTextEl.textContent = (about.history || []).join('\n\n');
    meaningTextEl.classList.add('is-deck-history');
    meaningAdviceEl.textContent = '';
    meaningAdviceEl.hidden = true;
    const n = (deckManifest.cards || []).length;
    meaningSubtitleEl.textContent = [n ? `${n} ${bagged() ? noun() : 'cards'}` : '', deckManifest.artworkLicense || ''].filter(Boolean).join(' · ');
    renderDeckShop(document.getElementById('meaning-shop'), activeDeckId, './decks/' + activeDeckId + '/');
    return true;
  }

  function renderCardMeaningView() {
    sheetMode = 'card';
    document.querySelector('.deck-buy')?.remove();
    meaningBackBtn.hidden = true;
    meaningFavBtn.hidden = true;
    meaningTextEl.classList.remove('is-deck-history');
    const card = activeMeaningCardId ? model.getCard(activeMeaningCardId) : null;
    const meaning = getCardMeaning(card);
    if (!card || !meaning) return;

    const isRev = Boolean(card.reversed);
    meaningTitleEl.textContent = card.name;
    meaningOrientTagEl.hidden = !isRev;

    const posLabel = sim.getCardSpreadLabel(card.id);
    if (posLabel) {
      meaningPosTagEl.textContent = posLabel;
      meaningPosTagEl.hidden = false;
    } else {
      meaningPosTagEl.hidden = true;
    }

    const kws = isRev ? meaning.keywordsRev : meaning.keywordsUp;
    meaningKeywordsEl.textContent = Array.isArray(kws) && kws.length ? kws.join(' · ') : '';

    const fromGuide = activeDeckId.startsWith('jtow-');
    const srcEl = document.getElementById('meaning-source');
    const quoteEl = document.getElementById('meaning-quote');
    srcEl.textContent = fromGuide ? 'From the Journey to Oz & Wonderland guidebook' : '';
    srcEl.hidden = !fromGuide;
    quoteEl.textContent = fromGuide && meaning.quote ? meaning.quote : '';
    quoteEl.hidden = !quoteEl.textContent;
    const ctxEl = document.getElementById('meaning-context');
    if (ctxEl) { ctxEl.textContent = meaning.context || ''; ctxEl.hidden = !meaning.context; }
    renderDeckShop(document.getElementById('meaning-shop'), activeDeckId, './decks/' + activeDeckId + '/');
    meaningTextEl.textContent = isRev ? meaning.reversed : meaning.upright;
    if (meaning.advice) {
      meaningAdviceEl.textContent = meaning.advice;
      meaningAdviceEl.hidden = false;
    } else {
      meaningAdviceEl.textContent = '';
      meaningAdviceEl.hidden = true;
    }

    const arcanaLabel =
      card.arcana === 'major'
        ? `Major Arcana ${card.shortLabel}`
        : card.arcana === 'minor'
          ? `Minor Arcana · ${card.suitName || ''}`
          : card.arcana === 'oracle'
            ? `${card.suitName || "Oracle"} · No. ${card.shortLabel}`
            : card.suitName || '';
    const deckLabel =
      (deckManifest && deckManifest.name) || 'Rider-Waite-Smith';
    const metaParts = [];
    if (meaning.archetype && activeDeckId.startsWith('jtow-')) {
      metaParts.push(meaning.archetype);
    }
    metaParts.push(arcanaLabel);
    if (meaning.element) metaParts.push(meaning.element);
    meaningSubtitleEl.textContent = metaParts.filter(Boolean).join(' · ') + ' · ';
    if (deckManifest?.about) {
      const link = document.createElement('button');
      link.type = 'button';
      link.className = 'meaning-deck-link';
      link.textContent = deckLabel;
      link.setAttribute('aria-label', `About this deck: ${deckLabel}`);
      link.addEventListener('click', openDeckFromCard);
      meaningSubtitleEl.append(link);
    } else meaningSubtitleEl.append(deckLabel);
  }

  function openCardMeaning(cardId, { showGuideNote = false } = {}) {
    const card = model.getCard(cardId);
    if (!card || !getCardMeaning(card)) return;
    activeMeaningCardId = cardId;
    deckDetour = false;
    meaningStandalone = !(sim.isInspectingCard && sim.inspectedCardId === cardId);
    meaningGuideNoteEl.hidden = !showGuideNote;

    setOpenTray(null);
    setSettingsOpen(false);
    setHelpOpen(false);

    renderCardMeaningView();
    applyMeaningState('expanded');
    updateOnboardingUi();
  }

  function closeCardMeaning() {
    meaningStandalone = false;
    if (sim.isInspectingCard && activeMeaningCardId === sim.inspectedCardId) {
      applyMeaningState('peek');
    } else {
      activeMeaningCardId = null;
      applyMeaningState('hidden');
      // A deck held in focus keeps its title and keywords showing; only putting it down clears them.
      if (sim.isInHand) updateHud();
    }
    updateOnboardingUi();
  }

  // Tactile pull-up / swipe-up / tap gestures on the peeking Meaning Card
  (() => {
    let drag = null;

    const startSheetDrag = (e, fromBody = false) => {
      if (meaningState === 'hidden') return;
      if (e.button === 2) return;
      if (fromBody && meaningState === 'expanded' && meaningBodyEl.scrollTop > 2) return;

      const { peekY, hiddenY } = measureMeaningOffsets();
      const startOffset = meaningState === 'expanded' ? 0 : peekY;
      drag = {
        pointerId: e.pointerId,
        fromBody,
        startState: meaningState,
        startX: e.clientX,
        startY: e.clientY,
        lastY: e.clientY,
        lastTs: performance.now(),
        vy: 0,
        startOffset,
        peekY,
        hiddenY,
        currentY: startOffset,
        dragging: false,
      };
      if (!fromBody) {
        try {
          meaningHandleEl.setPointerCapture(e.pointerId);
        } catch {
          // ignore
        }
      }
    };

    const moveSheetDrag = (e) => {
      if (!drag || e.pointerId !== drag.pointerId) return;
      const dx = e.clientX - drag.startX;
      const dy = e.clientY - drag.startY;

      if (!drag.dragging) {
        if (Math.abs(dy) < 6 && Math.abs(dx) < 6) return;
        if (drag.fromBody) {
          if (dy <= 0 || Math.abs(dx) > Math.abs(dy)) {
            drag = null;
            return;
          }
        }
        drag.dragging = true;
        meaningSheetEl.classList.add('is-dragging');
      }

      e.preventDefault();
      const now = performance.now();
      const dt = Math.max(1, now - drag.lastTs);
      drag.vy = (e.clientY - drag.lastY) / dt;
      drag.lastY = e.clientY;
      drag.lastTs = now;

      const rawY = drag.startOffset + dy;
      const maxY = drag.startState === 'expanded' && !meaningStandalone ? drag.peekY + 32 : drag.hiddenY;
      const clampedY = rawY < 0 ? rawY * 0.2 : Math.min(rawY, maxY);
      drag.currentY = clampedY;
      meaningSheetEl.style.transform = `translate3d(-50%, ${clampedY.toFixed(1)}px, 0)`;

      const progress = drag.peekY > 0 ? Math.max(0, Math.min(1, 1 - clampedY / drag.peekY)) : 1;
      if (progress > 0.03) {
        meaningScrimEl.hidden = false;
        meaningScrimEl.style.opacity = progress.toFixed(3);
      } else {
        meaningScrimEl.hidden = true;
        meaningScrimEl.style.opacity = '';
      }
    };

    const endSheetDrag = (e) => {
      if (!drag || e.pointerId !== drag.pointerId) return;
      const d = drag;
      drag = null;

      if (!d.dragging) {
        if (!d.fromBody) {
          if (d.startState === 'peek') {
            applyMeaningState('expanded');
          } else if (d.startState === 'expanded') {
            if (meaningStandalone) {
              closeCardMeaning();
            } else {
              applyMeaningState('peek');
            }
          }
          updateOnboardingUi();
        }
        return;
      }

      const wantExpand = d.vy < -0.32 || (d.vy <= 0.32 && d.currentY < d.peekY * 0.62);
      if (wantExpand) {
        applyMeaningState('expanded');
      } else if (d.startState === 'peek' && !meaningStandalone && sheetMode !== 'deck' && (d.vy > 0.55 || d.currentY > d.peekY + 46)) {
        actions.inspectCard(null);
      } else if (meaningStandalone) {
        closeCardMeaning();
      } else {
        applyMeaningState('peek');
      }
      updateOnboardingUi();
    };

    meaningHandleEl.addEventListener('pointerdown', (e) => startSheetDrag(e, false));
    meaningBodyEl.addEventListener('pointerdown', (e) => startSheetDrag(e, true));
    window.addEventListener('pointermove', moveSheetDrag, { passive: false });
    window.addEventListener('pointerup', endSheetDrag);
    window.addEventListener('pointercancel', endSheetDrag);

    meaningHandleEl.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        if (meaningState === 'peek') {
          applyMeaningState('expanded');
        } else if (meaningState === 'expanded') {
          if (meaningStandalone) closeCardMeaning();
          else applyMeaningState('peek');
        }
        updateOnboardingUi();
      }
    });

    meaningHandleEl.addEventListener(
      'wheel',
      (e) => {
        if (meaningState === 'peek' && e.deltaY > 12) {
          e.preventDefault();
          applyMeaningState('expanded');
          updateOnboardingUi();
        } else if (meaningState === 'expanded' && e.deltaY < -12) {
          e.preventDefault();
          if (meaningStandalone) closeCardMeaning();
          else applyMeaningState('peek');
          updateOnboardingUi();
        }
      },
      { passive: false }
    );
  })();

  // ---------- Part 2: Shared Reading Flow (matches Mystic Dice /api/reading + Voice) ----------
  let frameIndex = GENERAL_READING_FRAME;
  try {
    const saved = window.localStorage.getItem('mmtc-card-frame');
    const storedFrame = saved === null ? GENERAL_READING_FRAME : Number(saved);
    if (READING_FRAMES[storedFrame]) frameIndex = storedFrame;
  } catch {
    // ignore
  }
  lensSel.value = String(frameIndex);

  try {
    qIn.value = window.localStorage.getItem('mmtc-q') || '';
  } catch {
    // ignore
  }
  const syncQuestionClear = () => {
    qClr.hidden = !qIn.value;
  };
  syncQuestionClear();

  qIn.addEventListener('input', () => {
    syncQuestionClear();
    try {
      window.localStorage.setItem('mmtc-q', qIn.value);
    } catch {
      // ignore
    }
  });
  qIn.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      qIn.blur();
    }
  });
  qIn.addEventListener('change', () => {
    tryOwnerUnlockFromQuestion(qIn.value.trim());
  });
  window.addEventListener(
    'pointerdown',
    (e) => {
      if (document.activeElement === qIn && !e.target.closest('.qbox')) {
        qIn.blur();
      }
    },
    { capture: true }
  );
  qClr.addEventListener('click', () => {
    qIn.value = '';
    syncQuestionClear();
    try {
      window.localStorage.setItem('mmtc-q', '');
    } catch {
      // ignore
    }
    qIn.focus();
  });

  // Voice dictation for question input (same as dice)
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (SR && qMic) {
    qMic.hidden = false;
    let rec = null;
    qMic.addEventListener('click', () => {
      if (rec) {
        rec.stop();
        return;
      }
      try {
        rec = new SR();
        rec.lang = navigator.language || 'en-US';
        rec.interimResults = true;
        rec.maxAlternatives = 1;
        rec.onresult = (e) => {
          let t = '';
          for (let i = 0; i < e.results.length; i++) t += e.results[i][0].transcript;
          qIn.value = t.slice(0, 200);
          qIn.dispatchEvent(new Event('input'));
        };
        rec.onend = () => {
          rec = null;
          qMic.classList.remove('on');
          qMic.setAttribute('aria-label', 'Speak your question');
        };
        rec.onerror = () => {};
        qMic.classList.add('on');
        qMic.setAttribute('aria-label', 'Stop listening');
        rec.start();
      } catch {
        rec = null;
        qMic.classList.remove('on');
      }
    });
  }

  // Listen button (Google /api/voice with Web Speech API fallback — matches dice exactly)
  const PLAY_I = '<svg viewBox="0 0 24 24"><path d="M7 4.5v15l12.5-7.5z" fill="currentColor"/></svg>';
  const STOP_I = '<svg viewBox="0 0 24 24"><rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor"/></svg>';
  const SS = window.speechSynthesis;
  let voiceCtx = null;
  let voiceBus = null;
  let gSrc = null;
  let gTok = 0;
  let gVoiceFailed = false;
  let voicePlaying = false;
  let voiceLock = null;

  function wakeVoiceAudio() {
    try {
      if (!voiceCtx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        voiceCtx = new AC();
        const comp = voiceCtx.createDynamicsCompressor();
        comp.threshold.value = -20;
        comp.knee.value = 12;
        comp.ratio.value = 4;
        comp.connect(voiceCtx.destination);
        voiceBus = voiceCtx.createGain();
        voiceBus.gain.value = 2;
        voiceBus.connect(comp);
      }
      if (voiceCtx.state === 'suspended') voiceCtx.resume();
    } catch {
      // ignore
    }
  }

  function pickLocalVoice() {
    if (!SS) return null;
    if (!voiceLock) {
      const vs = SS.getVoices().filter((v) => /^en/i.test(v.lang));
      const sc = (v) =>
        (/(premium|enhanced|natural|neural)/i.test(v.name) ? 10 : 0) +
        (/(Daniel|Arthur|Google UK English Male|Guy|Davis|Evan|Aaron|Reed)/.test(v.name) ? 6 : 0) +
        (/en-GB/i.test(v.lang) ? 1 : 0);
      voiceLock = vs.sort((a, b) => sc(b) - sc(a))[0] || null;
    }
    return voiceLock;
  }

  function setVoicePlaying(on) {
    voicePlaying = Boolean(on);
    voiceBtn.classList.remove('vload');
    voiceBtn.setAttribute('aria-pressed', String(voicePlaying));
    voiceBtn.setAttribute('aria-label', voicePlaying ? 'Stop reading aloud' : 'Listen to the summary');
    voiceBtn.innerHTML = `${voicePlaying ? STOP_I : PLAY_I}<span>${voicePlaying ? 'Stop' : 'Listen'}</span>`;
  }

  function stopSpeak() {
    gTok += 1;
    if (gSrc) {
      try {
        gSrc.onended = null;
        gSrc.stop();
      } catch {
        // ignore
      }
      gSrc = null;
    }
    try {
      if (SS) SS.cancel();
    } catch {
      // ignore
    }
    setVoicePlaying(false);
  }

  async function googleSpeak(text, done, onStart) {
    const my = gTok;
    const r = await fetch('/api/voice', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ text, voice: '' }),
    });
    if (!r.ok) throw new Error(`voice ${r.status}`);
    const { audio: audioB64 } = await r.json();
    const bin = atob(audioB64);
    const u8 = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
    wakeVoiceAudio();
    if (!voiceCtx) throw new Error('no audio');
    const ab = await voiceCtx.decodeAudioData(u8.buffer);
    if (my !== gTok) return;
    const s = voiceCtx.createBufferSource();
    s.buffer = ab;
    s.connect(voiceBus);
    s.onended = done;
    if (onStart) onStart();
    s.start();
    gSrc = s;
  }

  const EMO_RE = /(\p{Extended_Pictographic}(?:\uFE0F|\u200D\p{Extended_Pictographic})*)/gu;
  const EMO_ONE = /(\p{Extended_Pictographic}(?:\uFE0F|\u200D\p{Extended_Pictographic})*)/u;

  function speakSummary() {
    const text = (mOutEl.textContent || '').replace(EMO_RE, '').replace(/\s+/g, ' ').trim();
    if (!text) return;
    stopSpeak();
    setVoicePlaying(true);
    const done = () => {
      if (voicePlaying) setVoicePlaying(false);
    };
    if (!gVoiceFailed) {
      wakeVoiceAudio();
      voiceBtn.classList.add('vload');
      voiceBtn.innerHTML = '<span class="vspin" aria-hidden="true"></span><span>Loading…</span>';
      voiceBtn.setAttribute('aria-label', 'Loading the voice, tap to stop');
      googleSpeak(text, done, () => {
        if (voicePlaying) setVoicePlaying(true);
      }).catch(() => {
        gVoiceFailed = true;
        if (voicePlaying) {
          if (!SS) {
            setVoicePlaying(false);
            return;
          }
          setVoicePlaying(true);
          const u = new SpeechSynthesisUtterance(text);
          const v = pickLocalVoice();
          if (v) {
            u.voice = v;
            u.lang = v.lang;
          }
          u.rate = 0.86;
          u.pitch = 0.82;
          u.onend = done;
          u.onerror = done;
          SS.speak(u);
        }
      });
      return;
    }
    if (!SS) {
      setVoicePlaying(false);
      return;
    }
    const u = new SpeechSynthesisUtterance(text);
    const v = pickLocalVoice();
    if (v) {
      u.voice = v;
      u.lang = v.lang;
    }
    u.rate = 0.86;
    u.pitch = 0.82;
    u.onend = done;
    u.onerror = done;
    SS.speak(u);
  }

  setVoicePlaying(false);
  voiceBtn.addEventListener('click', () => {
    if (voicePlaying) {
      stopSpeak();
      return;
    }
    speakSummary();
  });

  // Shared daily reading allowance (3 deep readings/day across dice & cards)
  let readingBudget = null;
  let readingAbort = null;
  let loaderTimer = null;
  let ownerNoticeTimer = null;

  function ownerFeedback(msg) {
    if (!ownerNoticeEl) return;
    ownerNoticeEl.textContent = msg;
    ownerNoticeEl.hidden = false;
    clearTimeout(ownerNoticeTimer);
    ownerNoticeTimer = setTimeout(() => {
      ownerNoticeEl.hidden = true;
    }, 2200);
  }

  async function ownerRequest(body) {
    const r = await fetch(window.mmtcReadingUrl || '/api/reading', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    });
    const j = await r.json().catch(() => ({}));
    return { ok: r.ok, ...j };
  }

  const looksLikeOwnerPass = (v) => /^(?=.*[a-zA-Z])(?=.*\d)\S{8,64}$/.test(v) && !v.includes('@');

  async function tryOwnerUnlockFromQuestion(val) {
    if (!looksLikeOwnerPass(val)) return false;
    try {
      const j = await ownerRequest({ action: 'claim-welcome-bonus', email: val, optin: false });
      if (j && j.ok && j.owner === true) {
        // the passcode is asked for when readings have run out, so give them straight back
        const fresh = await ownerRequest({ action: 'owner-reset' }).catch(() => null);
        aiOut(false);
        qIn.value = '';
        syncQuestionClear();
        try {
          window.localStorage.removeItem('mmtc-q');
        } catch {
          // ignore
        }
        paintBudget(fresh?.ok ? fresh : j);
        syncReadButton();
        readingBudgetEl.textContent = fresh?.ok ? 'Passcode accepted. Readings reset.' : 'Passcode accepted.';
        return true;
      }
      // say so, where they are looking: it used to fail without a word
      readingBudgetEl.textContent = /too many/i.test(j?.error || '') ? 'Too many passcode tries today. Try again tomorrow.' : 'That passcode was not accepted here.';
    } catch {
      readingBudgetEl.textContent = 'Could not check the passcode. Please try again.';
    }
    return false;
  }

  if (ownerResetEl) {
    ownerResetEl.addEventListener('click', async () => {
      if (ownerResetEl.disabled) return;
      ownerResetEl.disabled = true;
      try {
        const j = await ownerRequest({ action: 'owner-reset' });
        if (!j.ok) throw new Error(j.error || 'Reset failed.');
        paintBudget(j);
        ownerFeedback('Readings reset');
      } catch (err) {
        ownerFeedback((err && err.message) || 'Reset failed');
      } finally {
        ownerResetEl.disabled = false;
      }
    });
  }

  const LD_LINES = [
    'Reading the cards…',
    'Listening to the pattern…',
    'Gathering the threads…',
    'Noticing the connections…',
    'Looking at the cards together…',
  ];

  function aiOut(set) {
    const today = new Date().toISOString().slice(0, 10);
    try {
      if (set === true) window.localStorage.setItem('mmtc-ai-out', today);
      if (set === false) window.localStorage.removeItem('mmtc-ai-out');
      return window.localStorage.getItem('mmtc-ai-out') === today;
    } catch {
      return false;
    }
  }

  function syncReadButton() {
    const join = Boolean(readingBudget?.signin && readingBudget.left <= 0);
    const out = !join && ((readingBudget && readingBudget.left <= 0) || aiOut());
    const empty = cardsOnTable() === 0;
    readBtn.disabled = empty || Boolean(out);
    readBtn.textContent = empty ? 'Draw a card to begin' : join ? 'Create a free account' : out ? 'Daily reading limit reached' : 'Read my cards';
  }

  function paintBudget(j) {
    if (j && typeof j.owner === 'boolean' && ownerResetEl) {
      ownerResetEl.hidden = !j.owner;
    }
    if (j && Number.isFinite(j.left) && Number.isFinite(j.limit)) {
      readingBudget = j;
    }
    const b = readingBudget;
    const out = b && b.left <= 0;
    readingBudgetEl.textContent = mmReadingCopy.allowanceText(b);
    if (b) aiOut(Boolean(out && !b.signin));
    syncReadButton();
  }

  async function refreshBudget() {
    try {
      if (window.mmtcReadingCount) {
        const pending = window.mmtcReadingCount;
        window.mmtcReadingCount = null;
        paintBudget(await pending);
      } else {
        const r = await fetch(window.mmtcReadingUrl || '/api/reading', { cache: 'no-store' });
        if (r.ok) paintBudget(await r.json());
      }
    } catch {
      paintBudget(null);
    }
  }

  refreshBudget();
  window.addEventListener('focus', refreshBudget);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) refreshBudget();
  });

  function emojiText(el, text) {
    el.textContent = '';
    String(text || '')
      .split(EMO_RE)
      .forEach((part) => {
        if (!part) return;
        if (EMO_ONE.test(part)) {
          const sp = document.createElement('span');
          sp.className = 'emo';
          sp.textContent = part;
          el.appendChild(sp);
        } else {
          el.appendChild(document.createTextNode(part));
        }
      });
  }

  function setReadingLoading(on) {
    readingLensEl.classList.toggle('is-loading', on);
    lensSel.disabled = on;
    loaderEl.hidden = !on;
    voiceBarEl.hidden = on || !mOutEl.textContent.trim();
    clearInterval(loaderTimer);
    loaderTimer = null;
    if (on) {
      let i = 0;
      ldTxtEl.textContent = LD_LINES[0];
      loaderTimer = setInterval(() => {
        i = (i + 1) % LD_LINES.length;
        ldTxtEl.textContent = LD_LINES[i];
      }, 2200);
    }
  }

  function resetReadingView() {
    if (readingAbort) {
      readingAbort.abort();
      readingAbort = null;
    }
    stopSpeak();
    setReadingLoading(false);
    readingLensEl.classList.remove('is-complete', 'is-loading');
    readingTitleEl.hidden = true;
    readingTitleEl.textContent = '';
    meaningSummaryBox.hidden = true;
    mOutEl.textContent = '';
    mErrEl.hidden = true;
    storyBodyEl.innerHTML = '';
    storyEl.hidden = true;
    voiceBarEl.hidden = true;
    syncReadButton();
  }

  function showReadingOutMsg(code) {
    setReadingLoading(false);
    readingLensEl.classList.remove('is-complete');
    meaningSummaryBox.hidden = true;
    voiceBarEl.hidden = true;
    storyEl.hidden = false;
    storyBodyEl.hidden = false;
    const limit = (readingBudget && readingBudget.limit) || 3;
    storyBodyEl.innerHTML =
      code === 'signin'
        ? '<p class="outmsg"><b>That was your free reading.</b> Create a free account for 3 readings a day. You can keep shuffling and exploring card meanings without one.</p>'
        : code === 'limit'
        ? `<p class="outmsg"><b>You’ve used your ${limit} daily AI readings.</b> ${mmReadingCopy.resetLabel(readingBudget)}. You can keep shuffling and exploring card meanings anytime.</p>`
        : `<p class="outmsg"><b>The reading didn't come through.</b> The reading service may be temporarily unavailable. Give it a moment, then try again.</p>`;
  }

  // The deck in use plus any resting beside it: a reading covers every card on the table.
  function cardsOnTable() {
    return [...parked.values()].reduce((n, d) => n + d.model.tableIds.length, model.tableIds.length);
  }

  function collectTableEntriesForReading() {
    const spreadState = sim.getSpreadRenderState();
    const spread = spreadState ? spreadState.spread : getSpreadById(activeSpreadId);
    const decks = [{ manifest: deckManifest, model, sim }, ...parked.values()];
    const mixed = decks.filter((d) => d.model.tableIds.length).length > 1;
    const entries = [];
    const loose = [];

    for (const d of decks) {
      const slotOf = new Map();
      if (spreadState && spreadState.slots.length > 0) {
        if (d.sim === sim) {
          for (const [i, id] of spreadState.occupied) slotOf.set(id, i);
        } else if (d.sim.activeSpread?.id === spread.id) {
          d.sim.syncSpreadAssignments();
          for (const [i, id] of d.sim.spreadAssignments) slotOf.set(id, i);
        }
      }
      for (const cardId of d.model.tableIds) {
        const card = d.model.getCard(cardId);
        if (!card) continue;
        const body = d.sim.bodies.get(cardId);
        const slot = slotOf.has(cardId) ? slotOf.get(cardId) : -1;
        (slot < 0 ? loose : entries).push({
          card,
          x: body ? body.tableX : 0,
          y: body ? body.tableY : 0,
          slotIndex: slot,
          slotLabel: slot < 0 ? null : spreadState.slots[slot].label,
          faceUp: Boolean(card.faceUp),
          reversed: Boolean(card.reversed),
          jumperOrigin: Boolean(card.jumperOrigin),
          deckName: mixed ? d.manifest.name : '',
          manifest: d.manifest,
        });
      }
    }

    entries.sort((a, b) => a.slotIndex - b.slotIndex);
    loose.sort((a, b) => (a.card.tableOrder || 0) - (b.card.tableOrder || 0));
    return { entries: [...entries, ...loose], spread };
  }

  function revealAllTableCards() {
    let flipped = 0;
    for (const d of [{ model, sim }, ...parked.values()]) {
      let turned = 0;
      for (const id of d.model.tableIds) {
        const card = d.model.getCard(id);
        if (card && !card.faceUp) {
          d.model.flipCard(id);
          d.sim.triggerFlipAnimation(id, 1);
          turned += 1;
        }
      }
      // resting decks are not stepped each frame, so settle their flips now
      if (turned && d.sim !== sim) for (let i = 0; i < 120; i++) d.sim.step(1 / 60);
      flipped += turned;
    }
    if (flipped > 0) {
      audio.playCardFlip();
      updateHud();
    }
    return flipped;
  }

  const shareSpread = initShareSpread({
    after: readingLensEl,
    layer: readingBackdrop,
    collect: collectTableEntriesForReading,
    question: () => qIn.value.trim(),
    summary: () => (readingLensEl.classList.contains('is-complete') ? mOutEl.textContent.trim() : ''),
  });

  // On this device, and with their account once they sign in (public/journal/)
  let account = null;
  const journalSync = initJournalSync({ changed: () => { if (journalReady) readingJournal.refresh(); } });
  const readingJournal = initJournal({
    after: readingLensEl,
    layer: readingBackdrop,
    question: qIn,
    collect: collectTableEntriesForReading,
    hasDeck: (id) => DECK_CATALOG.some((d) => d.id === id),
    findImage: async (deckId, cardId) => (await loadDeckManifest(deckId)).cards.find((c) => c.id === cardId)?.imageUrl || '',
    openers: [document.getElementById('btn-journal'), document.getElementById('btn-fab-journal')],
    notify: (text) => showToast(text, 2800),
    // The sheet comes up over the table, so whatever else is up goes away first
    beforeOpen() {
      if (!readingBackdrop.hidden) closeTableReading();
      setSettingsOpen(false);
      if (tableDrawer?.isOpen) tableDrawer.close();
    },
    twelve: () => { const s = twelveStatus(); if (!s) return null; const { deck, nights } = loadNights(s.year); return { ...s, months: MONTHS, deck, nights }; },
    keeping: () => ({ who: journalSync.state.who, able: journalSync.state.able, saved: journalSync.state.saved, offered: Boolean(account?.offered) }),
    dayCard: () => { const c = dayCard(); return c && { ...c, image: c.image ? `/cards/decks/${c.deck}/${c.image}` : '' }; },
    // The words for a card opened from the journal, whichever deck it came from
    async dayMeaning(deck, id) { const found = (await loadDeckManifest(deck)).cards.find((c) => c.id === id); return found ? getCardMeaning(found) : null; },
    signIn: () => { readingJournal.close(); if (tableDrawer?.isOpen) tableDrawer.close(); account?.open(); },
    // A line on the day's sky opens the tool it comes from, set to that day
    openSky(what, day, flat) {
      const [y, m, d] = day.split('-').map(Number), noon = new Date(y, m - 1, d, 12);
      const leave = () => {
        const shut = () => { readingJournal.close(); if (tableDrawer?.isOpen) tableDrawer.close(); };
        // from the journal chart the page stays up until the night has faded in over it, so the table never shows through
        if (flat) flat.covered = shut; else shut(); // the sky view says when it has covered the page
        if (noon.toDateString() === new Date().toDateString()) resetSkyMoment('journal'); else setSkyMoment(noon, 'journal');
      };
      leave();
      // The chart and the forecast go from the table straight up to the sky; nothing is set down on the cloth
      if (what === 'wheel' || what === 'forecast') { window.__MM_ORRERY__?.place({ openNow: true, loose: true, flat, forecast: what === 'forecast', back: () => readingJournal.back(day, flat?.scroll) }); return; }
      if (what === 'moon') { window.__MM_VOLVELLE__?.place({ openNow: true }); return; }
      window.__MM_ORRERY__?.place({ openNow: true, loose: what === 'you', chart: what === 'you', back: () => readingJournal.back(day) });
    },
  });
  journalReady = true;
  const bellBtn = document.getElementById('btn-crow');
  bellBtn?.addEventListener('click', () => {
    audio.playBell();
    bellBtn.classList.remove('is-ringing');
    void bellBtn.offsetWidth; // start the swing again on a second ring
    bellBtn.classList.add('is-ringing');
    wick?.call();
  });
  bellBtn?.addEventListener('animationend', () => bellBtn.classList.remove('is-ringing'));

  // One clear way to start over once a reading is done. An unsaved one asks for a second tap.
  const newReadingBtn = document.createElement('button');
  newReadingBtn.type = 'button';
  newReadingBtn.className = 'journal-new';
  newReadingBtn.textContent = 'New reading';
  const journalRow = readingLensEl.parentElement.querySelector('.journal-row');
  if (journalRow) {
    newReadingBtn.className = `${journalRow.firstElementChild.className} journal-new`.trim();
    journalRow.append(newReadingBtn);
  }
  let newReadingArmed = 0;
  newReadingBtn.addEventListener('click', () => {
    const keepBtn = journalRow.firstElementChild;
    if (!keepBtn.disabled && !newReadingArmed) {
      newReadingBtn.textContent = 'Not saved. Tap to clear';
      newReadingArmed = setTimeout(() => { newReadingArmed = 0; newReadingBtn.textContent = 'New reading'; }, 3500);
      return;
    }
    clearTimeout(newReadingArmed);
    newReadingArmed = 0;
    newReadingBtn.textContent = 'New reading';
    actions.gatherAll();
    qIn.value = '';
    qIn.dispatchEvent(new Event('input'));
    closeTableReading();
  });

  // The crow stays out of the way of anything being read or chosen
  let wickCandle = null;
  let deckMoves = 0; // times a deck has been carried across the cloth
  // Every card on the cloth, whichever deck it came from, in the order they were drawn
  const tableCards = () => [{ id: activeDeckId, manifest: deckManifest, model, sim }, ...parked.values()]
    .flatMap((d) => [...d.model.tableIds, ...(d.model.getCard(d.model.heldCardId)?.heldFrom === 'on-table' ? [d.model.heldCardId] : [])].map((id) => ({ card: d.model.getCard(id), body: d.sim.bodies.get(id), deck: d.manifest?.name || '', deckId: d.id || d.manifest?.id || '', sim: d.sim })))
    .filter((t) => t.card && t.body).sort((a, b) => (a.card.drawnAt || 0) - (b.card.drawnAt || 0));
  // 'card' is the last one laid; 'card:0' the first, and so on
  // Cards that have been picked up and looked at during a sitting
  const looked = new Set();
  // Something else has the reader's attention, so he keeps out of it
  const busy = (touring = false) => Boolean(deckLoading || isGuideActive() || (!touring && tableDrawer?.isOpen) || sim.isInspectingCard || document.body.classList.contains('box-open') || document.querySelector('body > .sky') ||
      meaningState !== 'hidden' || !readingBackdrop.hidden || openTray || !settingsPopover.hidden || !helpPopover.hidden ||
      document.querySelector('.sheet-backdrop:not([hidden]), #hsSheet:not([hidden]), .candle-sheet'));
  function limitCards(kind) {
    looked.clear();
    const n = LIMITS[kind] || 0;
    for (const m of [model, ...[...parked.values()].map((d) => d.model)]) {
      m.limit = n;
      m.onFull = (most) => showToast(most === 1 ? 'This reading uses one card.' : `This reading uses ${most === 3 ? 'three' : most} cards.`, 2600);
    }
  }
  // Three cards side by side across the open cloth, in the order they were drawn
  function rowOf(n, wide = CARD_W) {
    const r = renderer.canvas.getBoundingClientRect(), up = renderer.isPortrait;
    const at = (x) => renderer.screenToTable(x, r.top + r.height * (up ? 0.515 : 0.52), 0);
    const inner = up ? 8 : Math.max(24, (r.width - 760) / 2);
    const lo = at(r.left + inner).x + wide / 2, hi = at(r.right - inner).x - wide / 2;
    const gap = Math.min(wide * 1.09, (hi - lo) / Math.max(1, n - 1)), mid = (lo + hi) / 2, y = at(r.left + r.width / 2).y;
    return Array.from({ length: n }, (_, i) => ({ x: mid + (i - (n - 1) / 2) * gap, y }));
  }
  // Where the next card of a guided reading goes: in its own place in front of the reader, unless the deck is there
  function sittingSpot() {
    const n = isGuideActive() ? 1 : wick?.sitting && model.limit;
    if (!n || activeSpreadId !== 'free') return null;
    const home = sim.getDeckHome?.() || { x: 0, y: 0 };
    const spot = rowOf(n)[Math.max(0, Math.min(n, model.tableIds.length) - 1)];
    return Math.abs(home.x - spot.x) < CARD_W && Math.abs(home.y - spot.y) < CARD_H * 0.94 ? null : spot;
  }
  function layInOrder() {
    const laid = tableCards(), row = rowOf(laid.length, laid.some((t) => t.card.sideways) ? CARD_H : CARD_W);
    laid.forEach((t, i) => {
      t.body.tableX = row[i].x;
      t.body.tableY = row[i].y;
      t.card.tableRotation = t.card.reversed ? Math.PI : 0;
      model.bringToTop(t.card.id);
    });
    audio.playCardSlide(0.6);
    updateHud();
  }
  const diceOut = () => tableTools.find((t) => getToolById(t.id)?.kind === 'dice-box');
  const cardNamed = (name) => { const all = tableCards(); return all[name === 'card' ? all.length - 1 : Number(name.slice(5))]?.body; };
  // Where the deck goes in his first lesson: up out of the way, between the candle and the crow
  const upTop = () => { const r = renderer.canvas.getBoundingClientRect(); return renderer.isPortrait ? renderer.screenToTable(r.left + r.width * 0.47, r.top + 165) : renderer.screenToTable(r.left + r.width / 2, r.top + 120); };
  // Bringing a card closer while he talks about it. Moving the view by hand always wins.
  const leaning = { to: null, back: 0 };
  for (const name of ['zoomBy', 'setTargetZoom', 'panByScreenDelta', 'togglePrimaryTableZoom', 'resetCamera', 'frameSpread']) {
    const move = renderer[name].bind(renderer);
    renderer[name] = (...args) => { leaning.to = null; leaning.back = 0; return move(...args); };
  }
  // The candle stands behind the cards of a sitting, never in front of the art
  // Any other time it only gives way to a card that has just been drawn, so it stays where someone puts it.
  let aside = null, dealt = 0, dealtAt = -1e9;
  function stepAside(dt) {
    const now = performance.now();
    if (model.tableIds.length > dealt) dealtAt = now;
    dealt = model.tableIds.length;
    const c = (wick?.sitting || aside || now - dealtAt < 2000) && candleApi?.state;
    if (!c) { aside = null; return; }
    if (!aside) {
      const under = model.tableIds.map((id) => sim.bodies.get(id)).filter((b) => b && Math.abs(b.tableX - c.x) < CARD_W / 2 + 0.75 && c.y - 0.75 < b.tableY + CARD_H / 2 && c.y + 4 > b.tableY - CARD_H / 2);
      if (!under.length) return;
      const y = Math.min(sim.tableSurface.maxY - 0.9, Math.max(...under.map((b) => b.tableY)) + CARD_H / 2 + 0.85);
      // A lit flame stays in view, even if the foot of the holder then touches a card's corner
      const head = Math.max(document.querySelector('.sitebar')?.getBoundingClientRect().bottom || 0, renderer.canvas.getBoundingClientRect().top) + 14;
      let up = y;
      if (c.lit) while (up > c.y && renderer.projectWorldToScreen(c.x, up, 6.2).y < head) up -= 0.1;
      if (up - c.y < 0.05) return;
      aside = up;
    }
    const gap = aside - c.y;
    if (Math.abs(gap) < 0.02) { candleApi.slideTo(c.x, aside); candleApi.save(); aside = null; return; }
    candleApi.slideTo(c.x, c.y + gap * (reducedMotion ? 1 : 1 - Math.exp(-6 * Math.min(dt, 0.1))));
  }
  // On the twelve nights mat the candle takes the empty middle, and goes back where it was afterwards.
  let candleWas = null;
  function mindCandle() {
    const c = candleApi?.state, inRing = activeSpreadId === 'twelve-nights';
    if (!c) return;
    if (inRing) {
      if (!candleWas) candleWas = { x: c.x, y: c.y };
      if (Math.hypot(c.x, c.y + 4.9) > 0.02 && !c.lift) candleApi.slideTo(c.x * 0.85, c.y + (-4.9 - c.y) * 0.15);
    } else if (candleWas) { candleApi.slideTo(candleWas.x, candleWas.y); candleWas = null; }
  }
  function lean(dt) {
    if (activeSpreadId !== 'twelve-nights') stepAside(dt);
    mindCandle();
    syncEventObject();
    mindLeft();
    if (!leaning.to && !leaning.back) return;
    const cam = renderer.camera, k = 1 - Math.exp(-(reducedMotion ? 30 : 3) * Math.min(dt, 0.3));
    const b = leaning.to && cardNamed(leaning.to);
    if (!b) {
      if (Math.hypot(cam.targetZoom - 1, cam.targetPanX, cam.targetPanY) < 0.01) leaning.back = 0;
      cam.targetZoom += (1 - cam.targetZoom) * k;
      cam.targetPanX -= cam.targetPanX * k;
      cam.targetPanY -= cam.targetPanY * k;
      return;
    }
    const r = renderer.canvas.getBoundingClientRect(), up = renderer.isPortrait;
    const p = renderer.screenToTable(r.left + r.width * (up ? 0.41 : 0.5), r.top + r.height * 0.37); // the card sits away from him
    cam.targetZoom += ((up ? Math.min(1.75, Math.max(1.25, r.height / 415)) : 1.4) - cam.targetZoom) * k; // short screens lean in less
    cam.targetPanX += (b.tableX - p.x) * k;
    cam.targetPanY += (b.tableY - p.y) * k;
  }
  setTimeout(() => {
    tableCandle?.then((c) => { wickCandle = c; });
    wick = initWick({
      host: stageEl,
      // lights the cloth under the thing he is talking about
      under(name) {
        renderer.hintGlow = !name ? null : () => {
          if (name.startsWith('card')) {
            const b = cardNamed(name);
            return b ? { x: b.x, y: b.y, rz: b.rz, w: CARD_W, h: CARD_H } : null;
          }
          if (name === 'deck') {
            const b = deckOnTable && sim.bodies.get(model.deckIds[0]);
            return b ? { x: b.x, y: b.y, rz: b.rz, w: CARD_W, h: CARD_H } : null;
          }
          if (name === 'dice') { const t = diceOut(), z = t && getToolWorldSize(getToolById(t.id)); return t ? { x: t.x, y: t.y, rz: 0, w: z.w, h: z.h } : null; }
          if (name === 'spot') { const p = upTop(); return { x: p.x, y: p.y, rz: 0, w: CARD_W, h: CARD_H, soft: 0.4 }; }
          const c = name === 'candle' && wickCandle?.state;
          return c ? { x: c.x, y: c.y, rz: 0, w: 1.3, h: 1.3 } : null;
        };
      },
      lean(name) {
        if (!name && leaning.to) leaning.back = 1;
        leaning.to = name;
      },
      canTalk: Boolean(window.mmDev), // the AI conversation: dev copies only for now
      seasonal: twelveNudge,
      // Sets the cloth for a sitting. Until they've done one, every card comes out the right way up.
      begin(kind, first, fresh) {
        firstSit = false;
        saveGuideDone();
        if (sim.isInspectingCard) sim.setInspectedCard(null);
        if (['welcome', 'book', 'around', 'tour'].includes(kind)) return false;
        if (!deckOnTable) placeTool(activeDeckId || 'rws-1909'); // he needs a deck to read from
        limitCards(kind);
        const down = cardsOnTable();
        if (kind === 'talk' && down && !fresh) { model.upright = false; return false; }
        if (down) actions.gatherAll();
        if (activeSpreadId !== 'free') actions.selectSpread('free');
        // the cards go where a deck in the middle would be, so he moves it up
        renderer.resetCamera();
        const up = upTop(), home = sim.getDeckHome();
        if (home.y < up.y - 0.4 && Math.abs(home.x - up.x) < 3) sim.setDeckHome(up.x, up.y, false);
        model.upright = first && kind !== 'talk';
        if (model.upright) for (const id of model.deckIds) model.getCard(id).reversed = false;
        return true;
      },
      reversals(on) {
        model.upright = !on;
        if (!on) for (const id of model.deckIds) model.getCard(id).reversed = false;
      },
      ended(kind) {
        model.upright = false;
        limitCards();
        updateHud();
        if (kind === 'tour') setTimeout(() => { if (tableDrawer?.isOpen) showOneTimeTip('holdDeck', `${desktopInput ? 'Click' : 'Press'} and hold a deck to look inside it.`, 5200); }, 900);
      },
      hand: showHand,
      // What a line does on the table as he says it
      run: {
        lay: layInOrder,
        drawer(page) { if (!tableDrawer?.isOpen) tableDrawer?.open(); tableDrawer?.showPage(page); },
        turn(i) {
          const t = tableCards()[i];
          if (t && !t.card.faceUp) setTimeout(() => { if (!t.card.faceUp && wick?.sitting) actions.flipCard(t.card.id); }, 450);
        },
        // The reading is over, so he clears it before he sets the dice down
        dice() {
          if (cardsOnTable()) actions.gatherAll();
          setTimeout(() => { if (!diceOut()) placeTool('tarot', { quiet: true }); }, 700);
        },
      },
      act: {
        walk: startGuide,
        decks() { tableDrawer?.open(); tableDrawer?.showDecksPage(); },
        dice() {
          if (!diceOut()) placeTool('tarot', { quiet: true });
          setTimeout(() => { const t = diceOut(); if (t) openDice?.(t); }, 350);
        },
        journal: () => readingJournal.open(),
        sheet: () => openTableReading(),
        share: () => shareSpread.open(),
        async passcode(val) { await tryOwnerUnlockFromQuestion(val); return readingBudgetEl.textContent; },
        // A talk goes into the journal with what each of them said
        keep(sit) {
          const turns = [];
          for (const t of sit?.said || []) { if (turns.at(-1)?.who === t.who) turns.at(-1).text += ` ${t.text}`; else turns.push({ ...t }); }
          // the talk comes written into the entry, theirs to trim or add to before saving
          const asked = sit?.asked ?? sit?.question;
          if (asked) turns.unshift({ who: 'asked', text: asked });
          const who = { asked: 'I asked', reader: 'Me', crow: 'The bird' };
          if (sit?.tellingText) { readingJournal.write({ title: 'The bird’s telling', question: asked, note: sit.tellingText }); return; }
          readingJournal.write(turns.length ? {
            title: 'Talked through with the bird', question: asked,
            note: turns.map((t) => `${who[t.who]}: ${t.text}`).join('\n\n'),
          } : null);
        },
        left: (j) => paintBudget(j),
        // Limits are always the app's own voice, never the crow's (docs/VOICE.md)
        limit: (j) => { if (j.reason !== 'limit') showToast('The reading service isn’t answering right now.', 5200); }, // a used-up day is said under the crow
      },
      // where the card or candle is on screen, for his pointing
      spot(name) {
        const host = stageEl.getBoundingClientRect();
        const around = (points) => {
          const at = points.map(([x, y, z]) => renderer.projectWorldToScreen(x, y, z));
          const xs = at.map((p) => p.x - host.left), ys = at.map((p) => p.y - host.top);
          return { left: Math.min(...xs), top: Math.min(...ys), width: Math.max(...xs) - Math.min(...xs), height: Math.max(...ys) - Math.min(...ys) };
        };
        if (name === 'deck') {
          const s = sim.getDeckHome?.();
          return s ? around([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => [s.x + i * CARD_W / 2, s.y + j * CARD_H / 2, 0.8])) : null;
        }
        if (name.startsWith('card')) {
          const b = cardNamed(name);
          return b ? around([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => [b.tableX + i * CARD_W / 2, b.tableY + j * CARD_H / 2, 0.1])) : null;
        }
        if (name === 'shelf') return { left: host.width * 0.4, top: host.height * 0.12, width: host.width * 0.2, height: 40 }; // up into the open drawer
        if (name === 'dice') {
          const t = diceOut(), z = t && getToolWorldSize(getToolById(t.id));
          return t ? around([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => [t.x + i * z.w / 2, t.y + j * z.h / 2, 0.8])) : null;
        }
        const c = wickCandle?.state;
        return name === 'candle' && c ? { ...around([[c.x - 0.6, c.y, 0], [c.x + 0.6, c.y, 0], [c.x, c.y, 4.4]]), round: '999px' } : null;
      },
      crow: createCrowProp(renderer).then((crow) => {
        renderer.crow = crow;
        // He looks in from an upper corner of whatever the reader is looking at, below the settings button
        let low = false, back = 0, resting = true;
        const side = 1; // always from the right (Matthew)
        crow.home = () => {
          const r = renderer.canvas.getBoundingClientRect(), w = Math.min(r.width, 700);
          const z = Math.min(3, renderer.eyePos[2] * 0.4);
          // Leaning in brings the card closer, not him: he keeps his size and gives the art some room
          crow.size = Math.min(1, Math.max(1, renderer.camera.zoom) ** -1.2);
          // Showing them the drawer, he stands in the bottom corner and looks up into it
          const shelf = wick?.sitting === 'tour' && tableDrawer?.isOpen ? tableDrawer.drawerEl.getBoundingClientRect().bottom : 0;
          crow.face = shelf ? -1.35 : 0;
          if (shelf) {
            const p = renderer.screenToTable(r.right - (r.width < 700 ? 50 : 84), shelf + (r.bottom - shelf) * (r.width < 700 ? 0.52 : 0.6), z);
            return { x: p.x, y: p.y, z };
          }
          const near = Math.min(1, Math.max(0, (renderer.camera.zoom - 1) / 0.6));
          // He comes in low, by his words, then walks up to his usual place
          const paper = low && document.querySelector('#wick .wick-say:not([hidden])')?.getBoundingClientRect();
          const y = low ? (paper?.top || r.bottom - 215) - 62 : r.top + 150 - 20 * near;
          back += ((resting ? 1 : 0) - back) * 0.06; // eases in and out of the edge of the view
          const p = renderer.screenToTable((side > 0 ? r.right : r.left) - side * w * (low ? 0.2 : 0.14 - 0.06 * near - 0.105 * back), y + 26 * back, z);
          return { x: p.x, y: p.y, z };
        };
        return {
          crow,
          place(isLow) { low = isLow; },
          rest(on) { resting = on; },
          show() {
            crow.visible = !firstSit; // the first time, he comes in once they've had a go at the table
            // His lantern stands out in the far upper corner of the table on his side, as far as the view will wander
            const edge = sim.tableSurface;
            crow.lantern = { x: side > 0 ? edge.maxX - 1.6 : edge.minX + 1.6, y: edge.maxY - 1.2 };
          },
          sayTop() { return renderer.canvas.getBoundingClientRect().top - stageEl.getBoundingClientRect().top + 218; },
          box() {
            if (!crow.visible || !crow.at) return null;
            const host = stageEl.getBoundingClientRect();
            const pts = crow.points().map(([x, y, z]) => renderer.projectWorldToScreen(x, y, z));
            const xs = pts.map((p) => p.x - host.left), ys = pts.map((p) => p.y - host.top);
            const left = Math.max(0, Math.min(...xs)), top = Math.max(0, Math.min(...ys));
            return { left, top, width: Math.max(...xs) - left, height: Math.max(...ys) - top };
          },
        };
      }),
      state: () => {
        if (busy(wick?.sitting === 'tour')) return null;
        const laid = deckOnTable || parked.size ? tableCards() : [], cards = laid.map((t) => t.card), up = cards.filter((c) => c.faceUp), several = new Set(laid.map((t) => t.deck)).size > 1;
        const c = wickCandle?.state;
        return {
          deck: activeDeckId, deckName: deckManifest?.name || '', inHand: sim.isInHand, shuffles: model.shuffleCount, moves: deckMoves,
          cards: laid.map(({ card, deck, deckId, body, sim: s }) => ({ at: { x: body.x, y: body.y, rz: body.rz, w: s.cardW, h: s.cardH }, name: card.name, faceUp: card.faceUp, reversed: card.reversed, jumped: card.jumperOrigin, image: card.image ? `/cards/decks/${deckId}/${card.image}` : '', meaning: getCardMeaning(card), deckName: several ? deck : '', deckId })),
          onTable: cards.length,
          reads: readingBudget && !readingBudget.signin ? { left: readingBudget.left, limit: readingBudget.limit } : null, faceUp: up.length, reversed: up.filter((x) => x.reversed).length,
          decks: allDecks().length, touch: !desktopInput, fanned: model.isFanned,
          candleUnlit: Boolean(c && !c.lit), candleLit: Boolean(c?.lit), dice: Boolean(diceOut()), drawer: Boolean(tableDrawer?.isOpen), walked: guideStep === 'done',
          looked: cards.filter((x) => looked.has(x.id)).length,
        };
      },
    });
    // What this place is, said once over the settled table
    function arrive(then) {
      const words = document.createElement('div');
      words.className = 'arrival';
      words.setAttribute('role', 'status');
      words.innerHTML = '<img src="/logo.svg?v=tile1" alt="Divinary"><p class="is-lead"><em>The table is yours.</em></p><p>Explore tarot, divination, astrology and ritual.</p>';
      document.body.append(words);
      requestAnimationFrame(() => requestAnimationFrame(() => words.classList.add('is-in')));
      let gone = false;
      const go = () => {
        if (gone) return;
        gone = true;
        removeEventListener('pointerdown', go, true);
        removeEventListener('keydown', go, true);
        words.classList.remove('is-in');
        setTimeout(() => { words.remove(); then(); }, 650);
      };
      setTimeout(() => { addEventListener('pointerdown', go, true); addEventListener('keydown', go, true); }, 700);
      setTimeout(go, 6200);
    }
    // Once a new reader's table has settled: what this is, how it works, and then he sits down with them
    if (firstSit) {
      const wait = setInterval(() => {
        if (!firstSit) { clearInterval(wait); return; }
        if (!deckOnTable || deckLoading || document.body.classList.contains('table-arriving') || document.body.classList.contains('table-intro')) return;
        clearInterval(wait);
        if (cardsOnTable()) { firstSit = false; saveGuideDone(); return; }
        arrive(() => {
          const free = setInterval(() => {
            if (firstSit && busy()) return;
            clearInterval(free);
            if (firstSit) startGuide();
          }, 200);
        });
      }, 300);
    }
  }, 0);

  function syncReadingSheetControls() {
    const { entries, spread } = collectTableEntriesForReading();
    const isSpread = Boolean(spread && spread.id !== 'free' && spread.slots.length > 0);
    readingLensEl.classList.toggle('is-spread', isSpread);
    readingDrawerTitle.textContent = isSpread ? spread.name : 'Read your cards';

    const hiddenCount = entries.filter((e) => !e.faceUp).length;
    if (entries.length > 0 && hiddenCount > 0) {
      readingFacedownBanner.hidden = false;
      readingFacedownText.textContent =
        hiddenCount === entries.length
          ? 'Turn your cards face-up to read them.'
          : `${hiddenCount} ${hiddenCount === 1 ? 'card is' : 'cards are'} still face-down.`;
    } else {
      readingFacedownBanner.hidden = true;
    }

    shareSpread.sync(entries);
    readingJournal.sync();
    syncReadButton();
  }

  async function requestCardReading() {
    if (await tryOwnerUnlockFromQuestion(qIn.value.trim())) return;
    if (readBtn.disabled) return;
    if (aiOut() || (readingBudget && readingBudget.left <= 0)) {
      syncReadButton();
      showReadingOutMsg('limit');
      return;
    }

    let { entries, spread } = collectTableEntriesForReading();
    if (entries.length === 0) {
      showReadingOutMsg('unavailable');
      return;
    }

    // If all cards are face-down, turn them over cleanly before requesting the reading
    if (!entries.some((e) => e.faceUp)) {
      revealAllTableCards();
      ({ entries, spread } = collectTableEntriesForReading());
      syncReadingSheetControls();
    }

    let pass = '';
    try {
      pass = window.localStorage.getItem('mmtc-email') || '';
    } catch {
      pass = '';
    }

    const built = buildCardReadingRequest({
      entries,
      spread,
      frameIndex,
      question: qIn.value,
      deckId: activeDeckId,
      pass,
    });

    if (built.revealedCount === 0) {
      showReadingOutMsg('unavailable');
      return;
    }

    resetReadingView();
    storyEl.hidden = false;
    setReadingLoading(true);
    readingAbort = new AbortController();
    const sig = readingAbort.signal;

    // Cards by themselves, or with the reader's birth chart if they asked for it
    built.payload = await addChart(built.payload, entries.filter((e) => e.faceUp).map((e) => e.card));
    if (sig.aborted) return;

    try {
      if (window.mmTrack) window.mmTrack('cardReading', activeDeckId);
      if (window.mmOfferHome) setTimeout(window.mmOfferHome, 2500);
      const resp = await fetch(window.mmtcReadingUrl || '/api/reading', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(built.payload),
        signal: sig,
      });

      let j = null;
      try {
        j = await resp.json();
      } catch {
        j = null;
      }

      if (sig.aborted) return;

      if (j && Number.isFinite(j.left) && Number.isFinite(j.limit)) {
        paintBudget(j);
      }

      if (j && j.signin && j.reason === 'limit') {
        syncReadButton();
        showReadingOutMsg('signin');
        return;
      }

      if (resp.status === 429 || (j && j.reason === 'limit')) {
        aiOut(true);
        syncReadButton();
        showReadingOutMsg('limit');
        return;
      }

      if (!resp.ok || !j || j.mode !== 'ai' || !j.reading) {
        showReadingOutMsg('unavailable');
        return;
      }

      const v = j.reading;
      setReadingLoading(false);

      if (v.care) {
        readingTitleEl.textContent = 'A moment to pause';
        readingTitleEl.hidden = false;
        readingLensEl.classList.add('is-complete');
        meaningSummaryBox.hidden = true;
        voiceBarEl.hidden = true;
        const shop = document.getElementById('reading-shop');
        if (shop) shop.hidden = true;
        const message = document.createElement('p');
        message.className = 'outmsg';
        message.textContent = String(v.care);
        storyBodyEl.replaceChildren(message);
        storyBodyEl.hidden = false;
        storyEl.hidden = false;
        return;
      }
      readingTitleEl.textContent = built.title;
      readingTitleEl.hidden = false;
      readingLensEl.classList.add('is-complete');
      shareSpread.readingDone(entries, built.payload.chart);

      const summary = String(v.summary || '').trim();
      if (summary) {
        emojiText(mOutEl, summary);
        meaningSummaryBox.hidden = false;
        voiceBarEl.hidden = false;
      } else {
        meaningSummaryBox.hidden = true;
        voiceBarEl.hidden = true;
      }

      const secMap = v.sections && typeof v.sections === 'object' ? v.sections : {};
      renderDeckShop(document.getElementById('reading-shop'), activeDeckId, './decks/' + activeDeckId + '/');
      storyBodyEl.innerHTML = built.payload.sections
        .map((s) => {
          const text = String(secMap[s.id] || '').trim();
          if (!text) return '';
          return `<div class="sec"><div class="sech"><h3>${escapeHtml(s.title)}</h3></div><p class="dl">${escapeHtml(s.plain)}</p><p class="ai">${escapeHtml(text)}</p></div>`;
        })
        .filter(Boolean)
        .join('');
      readingJournal.readingDone(entries, { title: built.title, summary, sections: built.payload.sections, texts: secMap, chart: built.payload.chart, question: built.payload.q });

      [meaningSummaryBox, storyBodyEl].forEach((el) => {
        el.classList.remove('fadein');
        void el.offsetWidth;
        el.classList.add('fadein');
      });
    } catch (err) {
      if (sig.aborted) return;
      showReadingOutMsg('unavailable');
    } finally {
      if (readingAbort && readingAbort.signal === sig) {
        readingAbort = null;
      }
    }
  }

  let paintChartRow = null;
  function openTableReading() {
    setOpenTray(null);
    setSettingsOpen(false);
    setHelpOpen(false);
    if (meaningState !== 'hidden') {
      meaningStandalone = false;
      applyMeaningState('hidden');
    }
    if (cardsOnTable() === 0) resetReadingView();
    readingBackdrop.hidden = false;
    btnRead.setAttribute('aria-expanded', 'true');
    syncReadingSheetControls();
    paintChartRow ||= initChartRow(document.getElementById('reading-chart'));
    paintChartRow();
    refreshBudget();
    updateOnboardingUi();
  }

  function closeTableReading() {
    stopSpeak();
    if (readingAbort) {
      readingAbort.abort();
      readingAbort = null;
    }
    readingBackdrop.hidden = true;
    if (sim.isInHand) requestAnimationFrame(updateHud);
    btnRead.setAttribute('aria-expanded', 'false');
    updateOnboardingUi();
  }

  lensSel.addEventListener('change', () => {
    const next = Number(lensSel.value);
    frameIndex = READING_FRAMES[next] ? next : GENERAL_READING_FRAME;
    try {
      window.localStorage.setItem('mmtc-card-frame', String(frameIndex));
    } catch {
      // ignore
    }
    resetReadingView();
    syncReadingSheetControls();
  });

  btnRevealAll.addEventListener('click', () => {
    revealAllTableCards();
    syncReadingSheetControls();
  });

  window.addEventListener('mm:account', refreshBudget);
  readBtn.addEventListener('click', () => {
    if (readingBudget?.signin && readingBudget.left <= 0) { window.dispatchEvent(new Event('mm:signin')); return; }
    requestCardReading();
  });

  // On an empty cloth, Read calls the crow over. With cards down it opens the reading (on dev, he offers to talk it through).
  btnRead.addEventListener('click', () => { if (wick && (window.mmDev || !cardsOnTable())) wick.sit(window.mmDev && cardsOnTable() ? 'talk' : undefined); else openTableReading(); });
  btnReadingClose.addEventListener('click', () => closeTableReading());
  readingBackdrop.addEventListener('click', (e) => {
    if (e.target === readingBackdrop) closeTableReading();
  });

  meaningScrimEl.addEventListener('click', () => {
    const finishSetcard = guideStep === 'setcard' && meaningState === 'expanded';
    closeCardMeaning();
    if (finishSetcard && sim.isInspectingCard) {
      sim.setInspectedCard(null);
      updateHud();
      guideWatch();
    }
  });

  const setSettingsOpen = (open) => {
    settingsPopover.hidden = !open;
    btnSettings.setAttribute('aria-expanded', String(open));
    if (open) setHelpOpen(false);
    updateOnboardingUi();
  };
  const setHelpOpen = (open) => {
    helpPopover.hidden = !open;
    btnHelp.setAttribute('aria-expanded', String(open));
    if (open) {
      settingsPopover.hidden = true;
      btnSettings.setAttribute('aria-expanded', 'false');
    }
    updateOnboardingUi();
  };
  btnSettings.addEventListener('click', () => setSettingsOpen(settingsPopover.hidden));
  initMembership();
  account = initAccount(TABLE_TOOLS, { beforeSignOut: () => journalSync.sync() });
  btnSettingsClose.addEventListener('click', () => setSettingsOpen(false));
  btnHelp.addEventListener('click', () => { if (helpPopover.hidden) wick?.tried('lost'); setHelpOpen(helpPopover.hidden); });
  btnHelpClose.addEventListener('click', () => setHelpOpen(false));
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (meaningState === 'expanded') {
        closeCardMeaning();
      } else if (!readingBackdrop.hidden) {
        closeTableReading();
      } else if (openTray) {
        setOpenTray(null);
      } else if (!settingsPopover.hidden) {
        setSettingsOpen(false);
      } else if (!helpPopover.hidden) {
        setHelpOpen(false);
      } else if (sim.isInspectingCard) {
        actions.inspectCard(null);
      } else if (sim.isInHand) {
        actions.setViewMode('table');
      }
    }
  });

  window.addEventListener('resize', () => {
    renderer.resize();
    updateHud();
  });

  window.__CARD_ENGINE__ = {
    manifest: deckManifest,
    model,
    sim,
    renderer,
    actions,
    get gestures() { return gestures; },
    get drawer() { return tableDrawer; },
    placeTool: (id) => placeTool(id), putAwayTool: (id) => putAwayTool(id),
    get parked() { return parked; }, get live() { return { id: activeDeckId, model, sim }; },
    motion,
    getCardMeaning,
    buildCardReadingRequest,
    getGuideStep: () => guideStep,
    openTableReading,
    openCardMeaning,
  };

  updateHud();
  if (MIXED) setTimeout(startMixTable, 0);
  else showTableButtons();
  setTimeout(showTableButtons, 6000); // whatever happens to a saved table, never leave them hidden

  let lastTs = performance.now();
  let lastJumperAirCount = 0;

  // Nothing on the table sits on top of anything else: what is already there slides aside.
  const upright = (x, y, z) => { // how far up the cloth something this tall reaches, seen from here
    const s = renderer.projectWorldToScreen(x, y, z);
    const p = renderer.screenToTable(s.x, s.y, 0);
    return p ? Math.max(0, p.y - y) : 0;
  };
  let moonRite = null;
  const room = {
    reducedMotion: () => reducedMotion,
    read() {
      if (!MIXED || guideStep !== 'done' || deckLoading || sim.isInHand || document.body.classList.contains('box-open')) return null;
      const fanned = deckOnTable && model.isFanned;
      const items = occupied().filter((o) => !(fanned && o.id === activeDeckId)).map(({ id, x, y }) => {
        const sz = getToolWorldSize(getToolById(id));
        return { id, x, y, box: { l: sz.w / 2, r: sz.w / 2, b: sz.h / 2 + 0.35, t: sz.h / 2 } }; // the stack's near edge shows below its top card
      });
      const candle = candleApi?.state, coins = coinsApi?.state, orrery = window.__MM_ORRERY__?.spot, astrolabe = window.__MM_ASTROLABE__?.spot, volvelle = window.__MM_VOLVELLE__?.spot;
      if (candle) items.push({ id: 'candle', x: candle.x, y: candle.y, box: { l: 0.7, r: 0.7, b: 0.7, t: 0.9 } });
      if (coins) items.push({ id: 'coins', x: coins.x, y: coins.y, box: { l: 1.25, r: 1.25, b: 1.3, t: 0.9 } });
      if (orrery) items.push({ id: 'orrery', x: orrery.x, y: orrery.y, box: { l: 2.3, r: 2.3, b: 1.0, t: Math.min(5.2, upright(orrery.x, orrery.y, 3.6)) } });
      if (astrolabe) items.push({ id: 'astrolabe', x: astrolabe.x, y: astrolabe.y, box: { l: 0.72, r: 1.25, b: 0.72, t: 1.0 } });
      if (volvelle) items.push({ id: 'volvelle', x: volvelle.x, y: volvelle.y, box: { l: 0.68, r: 1.2, b: 0.68, t: 0.95 } });
      if (moonRite) items.push(...moonRite.items);
      const bd = sim.bounds;
      const card = { l: sim.cardW / 2, r: sim.cardW / 2, b: sim.cardH / 2, t: sim.cardH / 2 };
      const keepClear = allDecks().flatMap((d) => d.model.tableIds.map((c) => d.sim.bodies.get(c)).filter(Boolean).map((b) => ({ x: b.tableX, y: b.tableY, box: card })));
      for (const slot of sim.activeSpread?.slots || []) keepClear.push({ x: slot.x, y: slot.y, box: card });
      const fixed = [];
      if (fanned) {
        const n = model.fannedIds.length;
        for (let k = 0; k <= 24; k++) {
          const p = sim.getBaseFanCardPose(Math.round((k / 24) * (n - 1)), n);
          const c = Math.abs(Math.cos(p.angle)), s = Math.abs(Math.sin(p.angle));
          const w = (c * sim.cardW + s * sim.cardH) / 2, h = (s * sim.cardW + c * sim.cardH) / 2;
          fixed.push({ x: p.x, y: p.y, box: { l: w, r: w, b: h, t: h } });
        }
      }
      return { items, fixed, keepClear, surface: sim.tableSurface, view: { minX: -bd.halfW, maxX: bd.halfW, minY: bd.minY, maxY: bd.maxY } };
    },
    move(id, x, y) {
      if (moonRite?.move(id, x, y)) return;
      if (id === 'candle') candleApi?.slideTo(x, y);
      else if (id === 'coins') coinsApi?.slideTo(x, y);
      else if (id === 'orrery') window.__MM_ORRERY__?.slideTo(x, y);
      else if (id === 'astrolabe') window.__MM_ASTROLABE__?.slideTo(x, y);
      else if (id === 'volvelle') window.__MM_VOLVELLE__?.slideTo(x, y);
      else if (deckOnTable && id === activeDeckId) sim.setDeckHome(x, y, true);
      else {
        const t = tableTools.find((o) => o.id === id);
        if (!t) return;
        t.x = x; t.y = y;
        if (parked.has(id)) parked.get(id).sim.setDeckHome(x, y, true);
        else syncProps();
      }
    },
    done() { syncProps(); saveTools(); candleApi?.save(); coinsApi?.save(); moonRite?.keep(); },
  };
  const makeRoom = initMakeRoom(room);
  // New and full Moon days: a small Moon waits at the edge of the table (ritual/moon.js).
  moonRite = initMoonRitual({
    renderer, read: room.read, reducedMotion: () => reducedMotion, candleApi: () => candleApi, drawer: () => tableDrawer,
    canDraw: () => deckOnTable && !parked.size && !sim.isInHand && model.deckIds.length > 0 && model.tableIds.length < (sim.activeSpread?.slots.length ?? Infinity),
    draw: () => drawFromEvery(),
  });

  let boxOpenSince = 0;
  let drawerSince = 0, drawerShows = '', drawerWakeUntil = 0;
  function frame(now) {
    const dt = (now - lastTs) / 1000;
    lastTs = now;

    // The open drawer covers the table, and redrawing the table behind it made the drawer stutter:
    // hold its last frame. It wakes while a deck is being dragged out, or when what is out changes.
    if (tableDrawer?.isOpen && !tableDrawer.drawerEl.matches('.is-dragging, .is-dragging-out')) {
      const shows = [...tableDrawer.onTable].join();
      if (!drawerSince) { drawerSince = now; drawerShows = shows; }
      if (shows !== drawerShows) { drawerShows = shows; drawerWakeUntil = now + 3000; }
      if (now - drawerSince > 700 && now > drawerWakeUntil) {
        requestAnimationFrame(frame);
        return;
      }
    } else {
      drawerSince = 0;
    }

    // A dice box covers the table: once the bare cloth has been drawn, stop rendering the
    // card table (the canvas keeps its last frame) so the phone isn't running two 3D scenes.
    if (document.body.classList.contains('box-open')) {
      if (!boxOpenSince) boxOpenSince = now;
      if (now - boxOpenSince > 800 && renderer.clearedFrame) {
        requestAnimationFrame(frame);
        return;
      }
    } else {
      boxOpenSince = 0;
    }

    sim.step(dt);
    lean(dt);
    renderer.stepCamera(dt);
    makeRoom(now);
    btnGatherAll.hidden = true; // Gather itself takes back every deck now
    if (now < restingSettleUntil) for (const d of parked.values()) d.sim.step(Math.min(dt, 1 / 30));
    // Held or flung decks are only drawn out of place; the cards themselves never move.
    const held = [];
    if (sweep.want || sweep.up > 0.002 || sweep.then) {
      sweep.up += (sweep.want - sweep.up) * (1 - Math.exp(-Math.min(dt, 0.05) * 9));
      if (sweep.then) sweep.away += Math.min(dt, 0.05) * (8 + sweep.away * 9);
      for (const d of allDecks()) {
        for (const b of d.sim.bodies.values()) {
          held.push([b, b.x, b.y, b.z]);
          b.z += sweep.up * 1.1;
          if (sweep.dir) { b.x += sweep.dir.x * sweep.away; b.y += sweep.dir.y * sweep.away; }
        }
      }
    }
    renderer.render();
    for (const [b, x, y, z] of held) { b.x = x; b.y = y; b.z = z; }
    if (sweep.then && sweep.away > 16) {
      const then = sweep.then;
      Object.assign(sweep, { want: 0, up: 0, away: 0, dir: null, then: null });
      then();
    }
    dispatchEvent(new Event('mm:frame')); // for things drawn over the table with the same camera
    updateDesktopCardControls();

    if (!gestureCoach.hidden && coachAnchor.dataset.anchor) {
      positionCoachAnchor(coachAnchor.dataset.anchor);
    }

    const energy = sim.getShuffleIntensity();
    const jumperZone = sim.shuffleAnim.jumperZone || 0;
    const auroraPulse = sim.shuffleAnim.auroraPulse || 0;
    const inJumperState = (sim.isInHand && jumperZone >= 0.08) || auroraPulse > 0.05;
    const showCalmShuffleCue =
      sim.isInHand &&
      sim.shuffleAnim.calmInHandScrub &&
      sim.shuffleAnim.liveScrubEnergy > 0.07 &&
      !inJumperState;

    intensityFill.style.width = `${Math.round(energy * 100)}%`;
    intensityFill.style.opacity = energy > 0.04 ? '1' : '0';
    intensityFill.style.boxShadow = inJumperState
      ? '0 0 14px rgba(132, 232, 216, 0.85)'
      : '0 0 6px rgba(255, 255, 255, 0.35)';

    shuffleCueEl.classList.toggle('is-visible', showCalmShuffleCue);

    const auroraOpacity = inJumperState
      ? Math.min(1, 0.38 + jumperZone * 0.56 + auroraPulse * 0.35)
      : 0;
    auroraFrameEl.style.opacity = auroraOpacity > 0.01 ? auroraOpacity.toFixed(3) : '0';

    // Subtle papery scrub foley while continuously shuffling
    if (sim.shuffleAnim.liveScrubEnergy > 0.08) {
      audio.playShuffleScrub(sim.shuffleAnim.liveScrubEnergy);
    }

    if (model.jumperAirIds.length !== lastJumperAirCount) {
      if (model.jumperAirIds.length < lastJumperAirCount) {
        audio.playCardLand(false);
      }
      lastJumperAirCount = model.jumperAirIds.length;
      updateHud();
    }

    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

initTarotCards();
