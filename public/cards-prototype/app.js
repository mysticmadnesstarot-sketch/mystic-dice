import { loadDeckManifest } from './data/deck-registry.js?v=43';
import { createPlaceholderTarotDeck } from './data/deck-tarot-78.js?v=43';
import { getSpreadById } from './data/spreads.js?v=43';
import { getCardMeaning } from './data/rws-meanings.js?v=43';
import { DeckModel, CARD_ZONES } from './engine/deck-model.js?v=43';
import { DeckPhysicsSim } from './engine/physics-sim.js?v=43';
import { generateTarotReading } from './engine/tarot-reader.js?v=43';
import { WebGLDeckRenderer } from './render/webgl-renderer.js?v=43';
import { DeckGestureController } from './input/gesture-controller.js?v=43';
import { MotionShakeController } from './input/motion-sensor.js?v=43';
import { CardAudioEngine } from './audio/card-audio.js?v=43';

async function initPrototype() {
  const stageEl = document.getElementById('stage');
  const canvas = document.getElementById('deck-canvas');
  const fallbackEl = document.getElementById('webgl-fallback');
  const deckSelect = document.getElementById('deck-select');
  const spreadCounterEl = document.getElementById('spread-counter');
  const btnRead = document.getElementById('btn-read');
  const btnReadLabel = document.getElementById('btn-read-label');
  const intensityFill = document.getElementById('intensity-fill');
  const shuffleCueEl = document.getElementById('shuffle-cue');
  const auroraFrameEl = document.getElementById('aurora-frame');
  const toastEl = document.getElementById('toast-hint');
  const selectionBar = document.getElementById('selection-bar');
  const selectionLabel = document.getElementById('selection-label');

  const fabCluster = document.getElementById('fab-cluster');
  const btnActiveSpread = document.getElementById('btn-active-spread');
  const activeSpreadNameEl = document.getElementById('active-spread-name');
  const btnFabActions = document.getElementById('btn-fab-actions');
  const traySpreads = document.getElementById('tray-spreads');
  const spreadButtons = Array.from(traySpreads.querySelectorAll('[data-spread]'));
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
  const btnReset = document.getElementById('btn-reset');
  const btnSettings = document.getElementById('btn-settings');
  const btnSettingsClose = document.getElementById('btn-settings-close');
  const settingsPopover = document.getElementById('settings-popover');
  const btnSound = document.getElementById('btn-sound');
  const btnMotion = document.getElementById('btn-motion');
  const btnReducedMotion = document.getElementById('btn-reduced-motion');
  const btnOnboardingToggle = document.getElementById('btn-onboarding-toggle');
  const btnHelp = document.getElementById('btn-help');
  const btnHelpClose = document.getElementById('btn-help-close');
  const helpPopover = document.getElementById('gesture-help');

  const gestureCoach = document.getElementById('gesture-coach');
  const coachAnchor = document.getElementById('coach-anchor');
  const coachScenes = Array.from(gestureCoach.querySelectorAll('.coach-scene'));
  const onboardText = document.getElementById('onboard-text');
  const onboardStep = document.getElementById('onboard-step');

  const btnSelMeaning = document.getElementById('btn-sel-meaning');
  const btnSelHold = document.getElementById('btn-sel-hold');
  const btnSelCross = document.getElementById('btn-sel-cross');

  // Card Meaning & AI Reading drawers
  const meaningBackdrop = document.getElementById('meaning-backdrop');
  const btnMeaningBack = document.getElementById('btn-meaning-back');
  const btnMeaningClose = document.getElementById('btn-meaning-close');
  const meaningTitleEl = document.getElementById('meaning-title');
  const meaningSubtitleEl = document.getElementById('meaning-subtitle');
  const meaningBadgesEl = document.getElementById('meaning-badges');
  const tabOrientUp = document.getElementById('tab-orient-up');
  const tabOrientRev = document.getElementById('tab-orient-rev');
  const meaningKeywordsEl = document.getElementById('meaning-keywords');
  const meaningTextEl = document.getElementById('meaning-text');
  const meaningImageryWrap = document.getElementById('meaning-imagery-wrap');
  const meaningImageryEl = document.getElementById('meaning-imagery');
  const meaningAdviceEl = document.getElementById('meaning-advice');

  const readingBackdrop = document.getElementById('reading-backdrop');
  const btnReadingClose = document.getElementById('btn-reading-close');
  const readingTitleEl = document.getElementById('reading-title');
  const readingSubtitleEl = document.getElementById('reading-subtitle');
  const readingFocusForm = document.getElementById('reading-focus-form');
  const readingQuestionInput = document.getElementById('reading-question');
  const readingBodyEl = document.getElementById('reading-body');

  // Calm, live-animated branching Guided First Pull (no Skip button):
  // 1. Opening table carousel demonstrates all 3 avenues live on the 3D deck (each x2):
  //    Fan open/close, Rub to lift & shuffle / stop to set down, Drag a card & place back.
  // 2. First card pulled by ANY avenue triggers the Table Card -> Held Card walkthrough.
  // 3. After putting that card down, moves straight into remaining unexplored avenues
  //    (Fan, Shuffle/Jumpers + Double-Tap Bridge, Grab & Pull), resuming if bailed early.
  // 4. Once ALL 3 avenues are explored, introduces Table Zoom (double-tap cloth) and
  //    Rearranging Cards (drag any card), then finally Gather (refresh deck) and Spreads!
  // 5. Calm free-roam breathing delay: never interrupts active play; waits gently until the
  //    reader pauses before fading in the next cue.
  const ONBOARD_KEY = 'mm_tarot_guide_v5';
  const ONBOARD_MILESTONES = [
    'firstPull',
    'tableFlip',
    'tableReverse',
    'cardPickUp',
    'heldFlip',
    'heldReverse',
    'heldSpin',
    'heldPutDown',
    'dragPull',
    'fanPick',
    'fanScoop',
    'inhandJumper',
    'inhandFlick',
    'inhandBridge',
    'tableZoom',
    'tableArrange',
    'gather',
    'spreads',
  ];
  let onboardState = {
    dismissed: false,
    done: Object.fromEntries(ONBOARD_MILESTONES.map((k) => [k, false])),
  };
  try {
    const raw = window.localStorage.getItem(ONBOARD_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        onboardState.dismissed = Boolean(parsed.dismissed);
        if (parsed.done && typeof parsed.done === 'object') {
          for (const k of ONBOARD_MILESTONES) {
            onboardState.done[k] = Boolean(parsed.done[k]);
          }
        }
      }
    }
  } catch {
    // ignore storage errors in private mode
  }

  let coachQueueKey = '';
  let coachQueueIndex = 0;
  let coachCycleTimer = null;
  let coachSettleUntil = 0;
  let coachSettleTimer = null;
  let pointerDownOnCanvas = false;
  let lastActiveCoachScene = null;

  function areAllPullAvenuesExplored() {
    const d = onboardState.done;
    const fanDone = d.fanPick && d.fanScoop;
    const shuffleDone = d.inhandJumper && d.inhandFlick && d.inhandBridge;
    const grabDone = d.dragPull;
    return fanDone && shuffleDone && grabDone;
  }

  function areTableSpaceStepsDone() {
    const d = onboardState.done;
    return d.tableZoom && d.tableArrange;
  }

  function holdCoachDuringMotion(ms = 900) {
    coachSettleUntil = Math.max(coachSettleUntil, performance.now() + ms);
    if (coachSettleTimer) clearTimeout(coachSettleTimer);
    coachSettleTimer = setTimeout(() => {
      coachSettleTimer = null;
      updateOnboardingUi();
    }, Math.max(40, coachSettleUntil - performance.now() + 30));
  }

  function clearCoachCycleTimer() {
    if (coachCycleTimer) {
      clearTimeout(coachCycleTimer);
      coachCycleTimer = null;
    }
  }

  function saveOnboarding() {
    try {
      window.localStorage.setItem(ONBOARD_KEY, JSON.stringify(onboardState));
    } catch {
      // ignore storage errors
    }
  }

  function isOnboardingActive() {
    if (onboardState.dismissed) return false;
    return ONBOARD_MILESTONES.some((k) => !onboardState.done[k]);
  }

  function completeOnboarding(key) {
    if (!onboardState.done[key]) {
      const wasActive = isOnboardingActive();
      onboardState.done[key] = true;
      saveOnboarding();
      // Give the reader a calm ~1.5s free-roam breath after completing any step so the next
      // cue never feels rushed or thrown into their face!
      holdCoachDuringMotion(1500);
      if (wasActive && !isOnboardingActive()) {
        clearCoachCycleTimer();
        setTimeout(() => {
          showToast("You're ready — enjoy your reading.", 3000);
        }, 160);
      }
    }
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
    if (spreadsOpen && onboardState.done.heldPutDown && areAllPullAvenuesExplored() && areTableSpaceStepsDone()) {
      completeOnboarding('spreads');
    }
    if (which) hideToast();
    updateOnboardingUi();
  }

  let deckManifest;
  let activeDeckId = 'rws-1909';
  try {
    deckManifest = await loadDeckManifest('rws-1909');
  } catch (err) {
    console.warn('Falling back to placeholder deck:', err);
    activeDeckId = 'placeholder';
    deckSelect.value = 'placeholder';
    deckManifest = { ...createPlaceholderTarotDeck(), backImageUrl: null, edgeRgb: [0.87, 0.79, 0.61] };
  }

  let model = new DeckModel(deckManifest);
  let sim = new DeckPhysicsSim(model);
  const audio = new CardAudioEngine();

  // Unlock iOS Safari Web Audio cleanly on first pointer interaction
  window.addEventListener('pointerdown', () => audio.unlock(), { once: true, passive: true });

  let renderer;
  try {
    renderer = new WebGLDeckRenderer(canvas, model, sim);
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

  let toastTimer = null;
  let toastVisible = false;

  function getCoachCandidates() {
    const s = model.getSummary();
    const tableTotal = s.onTable + s.jumperAir;
    const d = onboardState.done;

    // 1. HELD-CARD PATH (resumes with remaining cues if the reader bailed early!)
    if (sim.isInspectingCard) {
      const heldStepsDone =
        (d.heldFlip ? 1 : 0) + (d.heldReverse ? 1 : 0) + (d.heldSpin ? 1 : 0) + (d.heldPutDown ? 1 : 0);
      if (!d.heldFlip) {
        return [
          {
            scene: 'card-flip-double',
            anchor: 'inspect',
            text: 'Tap or swipe sideways to flip',
            stepLabel: `Viewing card · ${heldStepsDone + 1} of 4`,
            twoBeatMs: 4000,
          },
        ];
      }
      if (!d.heldReverse) {
        return [
          {
            scene: 'card-reverse-double',
            anchor: 'inspect',
            text: 'Swipe up or down to reverse 180°',
            stepLabel: `Viewing card · ${heldStepsDone + 1} of 4`,
            twoBeatMs: 4000,
          },
        ];
      }
      if (!d.heldSpin) {
        return [
          {
            scene: 'card-spin',
            anchor: 'inspect',
            text: 'Drag in a circle to rotate freely',
            stepLabel: `Viewing card · ${heldStepsDone + 1} of 4`,
            twoBeatMs: 4400,
          },
        ];
      }
      if (!d.heldPutDown) {
        return [
          {
            scene: 'set-down',
            anchor: 'setdown',
            text: 'Tap outside the card to put it down',
            stepLabel: 'Viewing card · 4 of 4',
            twoBeatMs: 3400,
          },
        ];
      }
      return [];
    }

    // 2. FAN MODE PATH (triggers first time opening fan; resumes with remaining cues if bailed!)
    if (s.isFanned) {
      const fanDone = (d.fanPick ? 1 : 0) + (d.fanScoop ? 1 : 0);
      if (!d.fanPick) {
        return [
          {
            scene: 'fan-pick',
            anchor: 'fan',
            text: 'Slide to peek · Pull down or tap a card',
            stepLabel: `Fan guide · ${fanDone + 1} of 2`,
            twoBeatMs: 4000,
          },
        ];
      }
      if (!d.fanScoop) {
        return [
          {
            scene: 'fan-scoop',
            anchor: 'fan',
            text: 'Fast swipe across to scoop the fan closed',
            stepLabel: 'Fan guide · 2 of 2',
            twoBeatMs: 3800,
          },
        ];
      }
      return [];
    }

    // 3. IN-HAND SHUFFLE PATH (triggers first time holding deck; resumes with remaining cues if bailed!)
    if (sim.isInHand) {
      const inhandDone = (d.inhandJumper ? 1 : 0) + (d.inhandFlick ? 1 : 0) + (d.inhandBridge ? 1 : 0);
      if (!d.inhandJumper) {
        return [
          {
            scene: 'inhand-jumper',
            anchor: 'inhand',
            text: 'Swipe fast & loose for jumping cards',
            stepLabel: `In hand · ${inhandDone + 1} of 3`,
            twoBeatMs: 3000,
          },
        ];
      }
      if (!d.inhandFlick) {
        return [
          {
            scene: 'inhand-flick',
            anchor: 'inhand',
            text: 'Quick flick in any direction to throw a card',
            stepLabel: `In hand · ${inhandDone + 1} of 3`,
            twoBeatMs: 3400,
          },
        ];
      }
      if (!d.inhandBridge) {
        return [
          {
            scene: 'inhand-bridge',
            anchor: 'inhand',
            text: 'Double-tap the deck to bridge shuffle',
            stepLabel: 'In hand · 3 of 3',
            twoBeatMs: 4200,
          },
        ];
      }
      if (d.firstPull && tableTotal > 0 && !d.heldPutDown) {
        return [
          {
            scene: 'set-down',
            anchor: 'setdown',
            text: 'Tap outside to set the deck down',
            stepLabel: 'Return to your card',
            twoBeatMs: 3400,
          },
        ];
      }
      return [];
    }

    // 4. TABLE VIEW — FIRST-PULL CARD WALKTHROUGH (triggers after pulling first card by ANY means!)
    if (d.firstPull && tableTotal > 0 && !d.heldPutDown) {
      const tableDone = (d.tableFlip ? 1 : 0) + (d.tableReverse ? 1 : 0) + (d.cardPickUp ? 1 : 0);
      if (!d.tableFlip) {
        return [
          {
            scene: 'card-flip-double',
            anchor: 'tableCard',
            text: 'Swipe sideways on your card to flip it',
            stepLabel: `Table card · ${tableDone + 1} of 3`,
            twoBeatMs: 4000,
          },
        ];
      }
      if (!d.tableReverse) {
        return [
          {
            scene: 'card-reverse-double',
            anchor: 'tableCard',
            text: 'Swipe up or down to turn reversed',
            stepLabel: `Table card · ${tableDone + 1} of 3`,
            twoBeatMs: 4000,
          },
        ];
      }
      return [
        {
          scene: 'card-tap-hold',
          anchor: 'tableCard',
          text: 'Tap your card to pick it up & view it',
          stepLabel: 'Table card · 3 of 3',
          twoBeatMs: 3400,
        },
      ];
    }

    // 5. TABLE VIEW — REMAINING CARD-PICKING AVENUES, THEN GATHER & SPREADS!
    //    After handling the first pulled card, guide the reader straight into any remaining
    //    unexplored avenues (Fan, Shuffle/Jumpers, Grab & Pull). Only once ALL 3 avenues have
    //    been explored do we introduce Gather (refresh deck) and Spreads!
    if (d.heldPutDown) {
      const fanDone = d.fanPick && d.fanScoop;
      const shuffleDone = d.inhandJumper && d.inhandFlick && d.inhandBridge;
      const grabDone = d.dragPull;

      const remainingAvenues = [];
      if (!fanDone) {
        remainingAvenues.push({
          scene: 'open-fan-close',
          anchor: 'deck',
          text: d.fanPick
            ? 'Sweep to fan · Scoop back to finish Fan'
            : 'Now try fanning · Sweep across the deck',
          stepLabel: 'Remaining path · Fan',
          twoBeatMs: 4400,
        });
      }
      if (!shuffleDone) {
        if (!d.inhandJumper) {
          remainingAvenues.push({
            scene: 'rub-lift-set',
            anchor: 'deck',
            text: 'Now try shuffling · Rub deck fast for jumpers',
            stepLabel: 'Remaining path · Shuffle & Jumpers',
            twoBeatMs: 4800,
          });
        } else if (!d.inhandFlick) {
          remainingAvenues.push({
            scene: 'tap-deck',
            anchor: 'deck',
            text: 'Tap deck to pick up · Flick a card down',
            stepLabel: 'Remaining path · In Hand',
            twoBeatMs: 3600,
          });
        } else {
          remainingAvenues.push({
            scene: 'inhand-bridge',
            anchor: 'deck',
            text: 'Double-tap the deck to bridge shuffle',
            stepLabel: 'Remaining path · Bridge',
            twoBeatMs: 4200,
          });
        }
      }
      if (!grabDone) {
        remainingAvenues.push({
          scene: 'drag-card-return',
          anchor: 'deck',
          text: 'Now try grabbing · Drag a card off the deck',
          stepLabel: 'Remaining path · Grab & Pull',
          twoBeatMs: 5200,
        });
      }

      if (remainingAvenues.length > 0) {
        return remainingAvenues;
      }

      // All 3 picking avenues explored! Now introduce Table Space (zoom & rearrange cards):
      if (!d.tableZoom) {
        return [
          {
            scene: 'cloth-zoom',
            anchor: 'cloth',
            text: 'Double-tap empty cloth to zoom out & in',
            stepLabel: 'Table space · 1 of 2',
            twoBeatMs: 4200,
          },
        ];
      }
      if (!d.tableArrange && tableTotal > 0) {
        return [
          {
            scene: 'card-arrange',
            anchor: 'tableCard',
            text: 'Drag any card to rearrange your reading',
            stepLabel: 'Table space · 2 of 2',
            twoBeatMs: 5200,
          },
        ];
      }

      // Now introduce clean up (Gather) and Spreads:
      if (!d.gather && tableTotal > 0) {
        return [
          {
            scene: 'point-gather',
            anchor: 'gather',
            coachTarget: 'gather',
            text: 'Tap Gather to restack the deck',
            stepLabel: 'Refresh the deck',
            twoBeatMs: 4200,
          },
        ];
      }
      if (!d.spreads) {
        return [
          {
            scene: 'point-spreads',
            anchor: 'spreads',
            coachTarget: 'draw',
            text: 'Press & hold Pull to choose a spread',
            stepLabel: 'Explore spreads',
            twoBeatMs: 4200,
          },
        ];
      }
      return [];
    }

    // 6. OPENING TABLE CAROUSEL (before first card is pulled onto the table):
    //    Shows each deck interaction live on the 3D cards in pairs (x2 each), unhurried.
    return [
      {
        scene: 'open-fan-close',
        anchor: 'deck',
        text: 'Sweep across to fan · Scoop back to close',
        stepLabel: 'Ways to begin · 1 of 3',
        twoBeatMs: 4800,
      },
      {
        scene: 'rub-lift-set',
        anchor: 'deck',
        text: 'Rub deck to lift & shuffle · Stop to set down',
        stepLabel: 'Ways to begin · 2 of 3',
        twoBeatMs: 5200,
      },
      {
        scene: 'drag-card-return',
        anchor: 'deck',
        text: 'Drag a card from the deck · Place it back',
        stepLabel: 'Ways to begin · 3 of 3',
        twoBeatMs: 5000,
      },
    ];
  }

  /**
   * Aligns #coach-anchor directly over the exact 3D projected deck/card OR right above
   * the exact top-center pixel of #btn-gather / #btn-draw so every arrow lands dead-on!
   */
  function positionCoachAnchor(anchor) {
    const stageRect = stageEl.getBoundingClientRect();
    const w = stageRect.width || window.innerWidth;
    const h = stageRect.height || window.innerHeight;
    let x = w * 0.5;
    let y = h * 0.28;

    if (anchor === 'gather') {
      const r = btnGather.getBoundingClientRect();
      x = r.left - stageRect.left + r.width * 0.5;
      y = r.top - stageRect.top - 6;
    } else if (anchor === 'spreads') {
      const r = btnDraw.getBoundingClientRect();
      x = r.left - stageRect.left + r.width * 0.5;
      y = r.top - stageRect.top - 6;
    } else if (anchor === 'deck') {
      const da = sim.getDeckAnchor();
      const deckMidZ = Math.max(0.2, model.deckIds.length * 0.0115 * 0.65);
      const pt = renderer.projectWorldToScreen(da.x, da.y, deckMidZ);
      x = pt.x - stageRect.left;
      y = pt.y - stageRect.top;
    } else if (anchor === 'fan') {
      const { halfH, isPortrait } = sim.bounds;
      const pt = renderer.projectWorldToScreen(0, isPortrait ? halfH * 0.44 : halfH * 0.36, 0.25);
      x = pt.x - stageRect.left;
      y = pt.y - stageRect.top;
    } else if (anchor === 'inhand') {
      const hp = sim.getInHandPose();
      const pt = renderer.projectWorldToScreen(hp.x, hp.y, hp.z);
      x = pt.x - stageRect.left;
      y = pt.y - stageRect.top;
    } else if (anchor === 'tableCard') {
      const lastId = model.tableIds[model.tableIds.length - 1];
      const b = lastId ? sim.bodies.get(lastId) : null;
      if (b) {
        const pt = renderer.projectWorldToScreen(b.tableX, b.tableY, 0.25);
        x = pt.x - stageRect.left;
        y = pt.y - stageRect.top;
      } else {
        x = w * 0.5;
        y = h * 0.55;
      }
    } else if (anchor === 'inspect') {
      const ip = sim.getInspectCardPose();
      const pt = renderer.projectWorldToScreen(ip.x, ip.y, ip.z);
      x = pt.x - stageRect.left;
      y = pt.y - stageRect.top;
    } else if (anchor === 'cloth') {
      // Clear open velvet spot beside the cards so double-tapping doesn't hit a card
      x = w * 0.22;
      y = h * 0.60;
    } else if (anchor === 'setdown') {
      x = w * 0.5;
      y = h * 0.72;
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

  function restartSceneCssAnimation(sceneEl) {
    if (!sceneEl) return;
    const svg = sceneEl.querySelector('.coach-svg');
    if (!svg) return;
    svg.style.display = 'none';
    void svg.getBoundingClientRect();
    svg.style.display = '';
  }

  function updateOnboardingUi() {
    const active = isOnboardingActive();
    btnOnboardingToggle.setAttribute('aria-pressed', String(active));
    btnOnboardingToggle.textContent = active ? 'On' : 'Replay';

    if (!active) {
      clearCoachCycleTimer();
      coachQueueKey = '';
      lastActiveCoachScene = null;
      gestureCoach.hidden = true;
      btnGather.classList.remove('is-coached');
      btnDraw.classList.remove('is-coached');
      sim.setCoachDemo(null);
      return;
    }

    const candidates = getCoachCandidates();
    if (candidates.length === 0) {
      clearCoachCycleTimer();
      coachQueueKey = '';
      lastActiveCoachScene = null;
      gestureCoach.hidden = true;
      btnGather.classList.remove('is-coached');
      btnDraw.classList.remove('is-coached');
      sim.setCoachDemo(null);
      return;
    }

    const nextKey = candidates.map((c) => `${c.scene || 'none'}:${c.anchor || ''}`).join('|');
    if (nextKey !== coachQueueKey) {
      clearCoachCycleTimer();
      coachQueueKey = nextKey;
      coachQueueIndex = 0;
    }
    if (coachQueueIndex >= candidates.length) {
      coachQueueIndex = 0;
    }

    const current = candidates[coachQueueIndex];
    const anchor = current.anchor || 'deck';
    onboardText.textContent = current.text;
    onboardStep.textContent = current.stepLabel || '';
    onboardStep.hidden = !current.stepLabel;
    coachAnchor.dataset.anchor = anchor;
    gestureCoach.dataset.anchor = anchor;
    positionCoachAnchor(anchor);

    const motionBusy =
      pointerDownOnCanvas ||
      sim.shuffleAnim.active ||
      sim.shuffleAnim.liveScrubEnergy > 0.12 ||
      model.jumperAirIds.length > 0 ||
      performance.now() < coachSettleUntil;

    const paused =
      motionBusy ||
      toastVisible ||
      Boolean(openTray) ||
      !settingsPopover.hidden ||
      !helpPopover.hidden ||
      !meaningBackdrop.hidden ||
      !readingBackdrop.hidden;

    gestureCoach.hidden = false;
    gestureCoach.classList.toggle('is-paused', paused);

    let activeSceneEl = null;
    for (const sceneEl of coachScenes) {
      const show = Boolean(current.scene) && sceneEl.dataset.scene === current.scene;
      sceneEl.hidden = !show;
      if (show) activeSceneEl = sceneEl;
    }

    btnGather.classList.toggle('is-coached', current.coachTarget === 'gather' && !paused);
    btnDraw.classList.toggle('is-coached', current.coachTarget === 'draw' && !paused);

    // Sync live 3D card choreography 1:1 with the animated hand (pauses immediately on touch!)
    const liveDemoScene = !paused && current.scene ? current.scene : null;
    if (liveDemoScene !== lastActiveCoachScene) {
      lastActiveCoachScene = liveDemoScene;
      if (liveDemoScene && activeSceneEl) {
        restartSceneCssAnimation(activeSceneEl);
      }
      sim.setCoachDemo(liveDemoScene);
    }

    // Repeat each suggested motion cleanly twice before rotating to the next option!
    if (candidates.length > 1 && !coachCycleTimer && !paused) {
      coachCycleTimer = setTimeout(() => {
        coachCycleTimer = null;
        coachQueueIndex = (coachQueueIndex + 1) % candidates.length;
        updateOnboardingUi();
      }, current.twoBeatMs || 4400);
    } else if (paused && coachCycleTimer) {
      clearCoachCycleTimer();
    }
  }

  function hideToast() {
    clearTimeout(toastTimer);
    toastTimer = null;
    toastEl.classList.add('faded');
    toastVisible = false;
  }

  function showToast(msg, durationMs = 2600) {
    const effectiveMs = isOnboardingActive() ? Math.min(durationMs, 1150) : durationMs;
    toastEl.textContent = msg;
    toastEl.classList.remove('faded');
    toastVisible = true;
    updateOnboardingUi();
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.classList.add('faded');
      toastVisible = false;
      updateOnboardingUi();
    }, effectiveMs);
  }

  function updateHud() {
    const s = model.getSummary();
    stageEl.classList.toggle('mode-in-hand', sim.isInHand);
    stageEl.classList.toggle('mode-inspect-card', sim.isInspectingCard);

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

    for (const btn of spreadButtons) {
      btn.classList.toggle('is-active', btn.dataset.spread === activeSpreadId);
    }

    const spreadState = sim.getSpreadRenderState();
    const spreadFull = Boolean(
      spreadState && spreadState.slots.length > 0 && spreadState.occupied.size >= spreadState.slots.length
    );
    if (spreadState && spreadState.slots.length > 0) {
      const filled = spreadState.occupied.size;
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

    // Show clean Read pill top-left whenever cards are present on the velvet in Table View
    const canReadTable = !sim.isInHand && !sim.isInspectingCard && model.tableIds.length > 0;
    btnRead.hidden = !canReadTable;
    btnRead.classList.toggle('is-ready', spreadFull);
    btnReadLabel.textContent = spreadFull ? 'Read Spread' : 'Read';

    btnDraw.setAttribute(
      'aria-label',
      sim.isInHand ? 'Throw top card down (hold for Spreads)' : 'Draw top card (press and hold for Spreads)'
    );
    btnDraw.title = sim.isInHand
      ? 'Tap to throw card — press & hold for Spreads (T)'
      : 'Tap to pull card — press & hold for Spreads (D)';

    btnGather.setAttribute(
      'aria-label',
      sim.isInHand ? 'Set deck down onto table' : 'Gather cards back into deck (hold for Reset)'
    );
    btnGather.title = sim.isInHand
      ? 'Set deck back down onto table (H)'
      : 'Gather table cards back into deck (G) — hold for Reset';

    // Keep the table 100% gesture-first: only show the minimal card pill while actively holding a card in 3D
    const inspected = sim.isInspectingCard ? model.getCard(sim.inspectedCardId) : null;
    if (inspected && inspected.zone === CARD_ZONES.ON_TABLE) {
      selectionBar.hidden = false;
      const posLabel = sim.getCardSpreadLabel(inspected.id);
      const posTag = posLabel ? ` · ${posLabel}` : '';
      const orient = inspected.faceUp ? (inspected.reversed ? ' · Reversed' : '') : ' · Face-down';
      const jumpTag = inspected.jumperOrigin ? ' ★' : '';
      selectionLabel.textContent = inspected.faceUp
        ? `${inspected.name}${orient}${posTag}${jumpTag}`
        : `Face-down card${posTag}${jumpTag}`;
      btnSelMeaning.hidden = !inspected.faceUp;
      btnSelHold.textContent = 'Put Down';
      hideToast();
    } else {
      selectionBar.hidden = true;
      btnSelMeaning.hidden = true;
    }

    updateOnboardingUi();
  }

  let gestures;

  async function switchDeck(deckId) {
    if (deckId === activeDeckId) return;
    try {
      const nextManifest = await loadDeckManifest(deckId);
      const wasInHand = sim.isInHand;
      deckManifest = nextManifest;
      activeDeckId = deckId;
      model = new DeckModel(deckManifest);
      sim = new DeckPhysicsSim(model);
      sim.setReducedMotion(reducedMotion);
      if (activeSpreadId !== 'free') {
        sim.setActiveSpread(getSpreadById(activeSpreadId));
      }
      if (wasInHand) sim.setViewMode('in-hand');

      renderer.setDeck(model, sim);
      renderer.frameSpread(getSpreadById(activeSpreadId));
      gestures.setDeck(model, sim);

      window.__CARD_ENGINE__.manifest = deckManifest;
      window.__CARD_ENGINE__.model = model;
      window.__CARD_ENGINE__.sim = sim;

      showToast(`Loaded ${deckManifest.name} (${model.totalCards} cards)`, 2800);
      updateHud();
    } catch (err) {
      console.error(err);
      deckSelect.value = activeDeckId;
      showToast('Could not load selected deck', 2600);
    }
  }

  const actions = {
    switchDeck,

    selectSpread(spreadId) {
      const spread = getSpreadById(spreadId);
      activeSpreadId = spread.id;
      sim.setActiveSpread(spread);
      if (!sim.isInHand) {
        renderer.frameSpread(spread);
      }
      if (spread.slots.length > 0 && onboardState.done.heldPutDown && areAllPullAvenuesExplored() && areTableSpaceStepsDone()) {
        completeOnboarding('spreads');
      }
      audio.playCardSlide(0.4);
      const hint =
        spread.slots.length > 0
          ? `${spread.name} (${spread.slots.length} cards) — pull, flick, or shuffle jumpers to fill`
          : 'Free Table — place cards anywhere on the velvet';
      showToast(hint, 2800);
      updateHud();
    },

    setViewMode(mode) {
      if (mode === 'in-hand') {
        if (model.getRemainingDeckCount() === 0) {
          showToast('No cards left in deck to pick up');
          return;
        }
        if (model.isFanned) model.unfanDeck();
        sim.setViewMode('in-hand');
        holdCoachDuringMotion(460);
        audio.playDeckPickOrSet(true);
        if (!isOnboardingActive()) {
          showToast('Deck in hand — swipe to shuffle, flick to throw a card down', 2400);
        }
      } else {
        sim.setViewMode('table');
        if (activeSpreadId !== 'free') {
          renderer.frameSpread(getSpreadById(activeSpreadId));
        }
        holdCoachDuringMotion(420);
        audio.playDeckPickOrSet(false);
        if (!isOnboardingActive()) {
          showToast('Deck set down', 1400);
        }
      }
      updateHud();
    },

    enterInHandFromRub() {
      if (model.getRemainingDeckCount() === 0) return;
      if (model.isFanned) model.unfanDeck();
      sim.setViewMode('in-hand');
      holdCoachDuringMotion(560);
      audio.playDeckPickOrSet(true);
      updateHud();
    },

    inspectCard(cardId) {
      if (!cardId || sim.inspectedCardId === cardId) {
        const wasInspecting = Boolean(sim.inspectedCardId);
        sim.setInspectedCard(null);
        if (wasInspecting) {
          completeOnboarding('heldPutDown');
        }
        holdCoachDuringMotion(420);
        audio.playCardLand(true);
        if (!isOnboardingActive()) {
          showToast('Card set back down', 1400);
        }
      } else {
        model.selectedCardId = cardId;
        sim.setInspectedCard(cardId);
        completeOnboarding('cardPickUp');
        holdCoachDuringMotion(380);
        audio.playCardSlide(0.5);
        if (!isOnboardingActive()) {
          showToast('Tap or swipe to flip · Up/down to reverse · Circle to rotate', 2400);
        }
      }
      updateHud();
    },

    flipInspectedCard(dirSign = 1) {
      const id = sim.inspectedCardId;
      if (!id) return;
      const card = model.flipCard(id);
      if (!card) return;
      sim.triggerInspectSnap('flip', dirSign);
      completeOnboarding('heldFlip');
      holdCoachDuringMotion(420);
      audio.playCardFlip();
      if (card.faceUp) {
        showToast(`${card.name}${card.reversed ? ' (Reversed)' : ''}`, 2000);
      } else {
        showToast('Turned card face-down', 1400);
      }
      updateHud();
    },

    rotateInspectedCard180(dirSign = 1) {
      const id = sim.inspectedCardId;
      if (!id) return;
      const card = model.rotateCard(id, Math.PI);
      if (!card) return;
      sim.triggerInspectSnap('rotate180', dirSign);
      completeOnboarding('heldReverse');
      holdCoachDuringMotion(420);
      audio.playCardSlide(0.45);
      if (card.faceUp) {
        showToast(`${card.name}${card.reversed ? ' (Reversed)' : ' (Upright)'}`, 2000);
      } else {
        showToast(card.reversed ? 'Turned card reversed' : 'Turned card upright', 1400);
      }
      updateHud();
    },

    resetInspectedCardPose() {
      const card = sim.snapInspectToClosestFace();
      if (!card) return;
      audio.playCardSlide(0.35);
      if (card.faceUp) {
        showToast(`Squared ${card.name}${card.reversed ? ' (Reversed)' : ''}`, 1600);
      } else {
        showToast('Squared card back', 1400);
      }
      updateHud();
    },

    onInspectCardSpun() {
      completeOnboarding('heldSpin');
      holdCoachDuringMotion(360);
      updateHud();
    },

    gentleShuffle({ silent = false, axisX = null, axisY = null } = {}) {
      const res = model.shuffleDeck({ allowReversals: true });
      sim.triggerShuffleAnimation('gentle', 0.44, { axisX, axisY });
      holdCoachDuringMotion(720);
      if (!silent) {
        audio.playGentleShuffleBurst();
        if (!isOnboardingActive()) {
          showToast(`Gentle shuffle (${res.shuffledCount} cards in deck)`);
        }
      }
      updateHud();
    },

    bridgeShuffle() {
      if (model.isFanned) model.unfanDeck();
      const res = model.shuffleDeck({ allowReversals: true });
      sim.triggerShuffleAnimation('bridge', 0.72);
      completeOnboarding('inhandBridge');
      holdCoachDuringMotion(1650);
      audio.playBridgeShuffle();
      if (!isOnboardingActive()) {
        showToast(`Bridge shuffle (${res.shuffledCount} cards)`);
      }
      updateHud();
    },

    aggressiveShuffle(intensity = 0.86, { fromContinuous = false } = {}) {
      const maxJumpers = fromContinuous ? (intensity > 0.85 ? 2 : 1) : 3;
      const res = model.aggressiveShuffleBurst(intensity, { maxJumpers });
      if (!fromContinuous) {
        sim.triggerShuffleAnimation('aggressive', res.intensity);
        audio.playGentleShuffleBurst();
      }
      if (res.jumperIds.length > 0) {
        sim.launchJumpers(res.jumperIds, res.intensity);
        sim.pulseJumperAurora();
        completeOnboarding('firstPull');
        completeOnboarding('inhandJumper');
        audio.playCardThrow();
        const label =
          res.jumperIds.length === 1
            ? '1 jumper card flew onto the table!'
            : `${res.jumperIds.length} jumper cards flew onto the table!`;
        showToast(label, 2800);
      } else if (!fromContinuous) {
        showToast('Vigorous shuffle — deck held tight (no jumper this time)', 2200);
      }
      updateHud();
    },

    organicJumper(count = 1, intensity = 0.65) {
      model.shuffleDeck({ allowReversals: true });
      const jumperIds = model.popOrganicJumpers(count);
      if (jumperIds.length > 0) {
        sim.launchJumpers(jumperIds, intensity);
        sim.pulseJumperAurora();
        completeOnboarding('firstPull');
        completeOnboarding('inhandJumper');
        holdCoachDuringMotion(750);
        audio.playCardThrow();
        const label =
          jumperIds.length === 1
            ? 'A jumper slipped out onto the table'
            : `${jumperIds.length} jumpers slipped out together!`;
        showToast(label, 2200);
        updateHud();
      }
    },

    throwTopCard({ dirX = 0, dirY = -1 } = {}) {
      const card = model.throwTopCard({ faceUp: false });
      if (!card) {
        showToast('No cards left in deck');
        return;
      }
      sim.launchThrownCard(card.id, { dirX, dirY });
      completeOnboarding('firstPull');
      completeOnboarding('inhandFlick');
      holdCoachDuringMotion(720);
      audio.playCardThrow();
      if (!isOnboardingActive()) {
        showToast('Threw top card down onto table', 1800);
      }
      updateHud();
    },

    cutAtIndex(splitIndex) {
      const res = model.cutDeckAtIndex(splitIndex);
      if (res.action === 'cut') {
        audio.playCut(false);
        showToast(`Cut deck (${res.topCount} top / ${res.bottomCount} bottom) — tap a pile or Rejoin to combine`);
      }
      updateHud();
    },

    cutOrRejoin(fraction = 0.5) {
      const res = model.cutDeck(fraction);
      if (res.action === 'cut') {
        audio.playCut(false);
        showToast(`Deck cut (${res.topCount} / ${res.bottomCount}) — tap Rejoin or a pile to combine`);
      } else if (res.action === 'rejoined-swapped' || res.action === 'rejoined') {
        audio.playCut(true);
        showToast('Cut completed and deck rejoined');
      }
      updateHud();
    },

    onCutDepthPreview(splitIndex, total) {
      const topCount = total - splitIndex;
      showToast(`Grab depth: ${topCount} top / ${splitIndex} bottom — slide sideways to cut`, 4000);
    },

    toggleFan(forceState) {
      const wantFan = typeof forceState === 'boolean' ? forceState : !model.isFanned;
      if (wantFan) {
        if (sim.isInHand) sim.setViewMode('table');
        const res = model.fanDeck();
        if (res.action === 'fanned') {
          holdCoachDuringMotion(420);
          audio.playFanSweep(true);
          if (!isOnboardingActive()) {
            showToast(`Fanned ${res.count} cards — slide to peek, fast scoop to stack`, 2400);
          }
        } else {
          showToast('No cards left in deck to fan');
        }
      } else {
        const wasFanned = model.isFanned;
        model.unfanDeck();
        sim.setHoveredFanIndex(-1);
        if (wasFanned) {
          completeOnboarding('fanScoop');
        }
        holdCoachDuringMotion(420);
        audio.playFanSweep(false);
        if (!isOnboardingActive()) {
          showToast('Gathered fan back into deck stack');
        }
      }
      updateHud();
    },

    drawTopCard() {
      if (sim.isInHand) {
        actions.throwTopCard({ dirX: 0, dirY: -1 });
        return;
      }
      const card = model.drawTopCard({ fromCutPile: model.isCutOpen, faceUp: false });
      if (!card) {
        showToast('No cards left in deck');
        return;
      }
      sim.placeDrawnCard(card.id);
      completeOnboarding('firstPull');
      completeOnboarding('dragPull');
      holdCoachDuringMotion(450);
      audio.playCardSlide(0.7);
      if (!isOnboardingActive()) {
        showToast('Drew card — tap to inspect, sideways flick to flip', 2400);
      }
      updateHud();
    },

    pickCardFromFan(cardId) {
      const card = model.pickFromFan(cardId, { hold: false, faceUp: false });
      if (!card) return;
      sim.placeDrawnCard(card.id);
      completeOnboarding('firstPull');
      completeOnboarding('fanPick');
      holdCoachDuringMotion(450);
      audio.playCardSlide(0.65);
      if (!isOnboardingActive()) {
        showToast('Picked card from fan — tap to inspect, sideways flick to flip', 2400);
      }
      updateHud();
    },

    flipCard(cardId, dirSign = 1) {
      const card = model.flipCard(cardId);
      if (!card) return;
      sim.triggerFlipAnimation(card.id, dirSign);
      completeOnboarding('tableFlip');
      holdCoachDuringMotion(560);
      audio.playCardFlip();
      if (card.faceUp) {
        showToast(`${card.name}${card.reversed ? ' (Reversed)' : ''}`, 2200);
      } else {
        showToast('Turned card face-down', 1400);
      }
      updateHud();
    },

    rotateCard(cardId, deltaRad) {
      const card = model.rotateCard(cardId, deltaRad);
      if (!card) return;
      if (Math.abs(deltaRad) >= Math.PI * 0.9) {
        sim.triggerTableSpinAnimation(card.id, deltaRad);
        completeOnboarding('tableReverse');
        holdCoachDuringMotion(520);
        audio.playCardSlide(0.42);
      }
      updateHud();
    },

    crossCard90(cardId) {
      const card = model.rotateCard(cardId, Math.PI / 2);
      if (!card) return;
      if (card.zone === CARD_ZONES.ON_TABLE) {
        card.tableOrder = ++model.tableZCounter;
      }
      if (sim.inspectedCardId === cardId) {
        sim.triggerInspectSnap('rotate90', 1);
      }
      audio.playCardSlide(0.45);
      showToast('Crossed card 90°', 1600);
      updateHud();
    },

    returnCardToDeck(cardId) {
      if (sim.inspectedCardId === cardId) sim.setInspectedCard(null);
      if (model.returnCardToDeck(cardId)) {
        if (
          onboardState.done.heldPutDown &&
          areAllPullAvenuesExplored() &&
          areTableSpaceStepsDone() &&
          model.tableIds.length === 0 &&
          model.jumperAirIds.length === 0
        ) {
          completeOnboarding('gather');
        }
        audio.playCardSlide(0.45);
        if (!isOnboardingActive()) {
          showToast('Returned card to deck', 1600);
        }
        updateHud();
      }
    },

    gatherCards() {
      const hadLooseCards =
        model.tableIds.length > 0 ||
        model.jumperAirIds.length > 0 ||
        model.isFanned ||
        model.isCutOpen ||
        Boolean(model.heldCardId);
      sim.setInspectedCard(null);
      const count = model.gatherAllToDeck();
      sim.setHoveredFanIndex(-1);
      sim.syncSpreadAssignments();
      if (onboardState.done.heldPutDown && areAllPullAvenuesExplored() && areTableSpaceStepsDone()) {
        completeOnboarding('gather');
      }
      holdCoachDuringMotion(520);
      if (hadLooseCards) {
        audio.playFanSweep(false);
      }
      if (!isOnboardingActive()) {
        showToast(`Gathered all ${count} cards into the deck`, 1800);
      }
      updateHud();
    },

    resetDeck() {
      const count = model.resetDeck();
      sim.resetBodies();
      sim.syncSpreadAssignments();
      renderer.frameSpread(getSpreadById(activeSpreadId));
      if (onboardState.done.heldPutDown && areAllPullAvenuesExplored() && areTableSpaceStepsDone()) {
        completeOnboarding('gather');
      }
      audio.playFanSweep(false);
      showToast(`Reset and reassembled full ${count}-card deck`);
      updateHud();
    },

    recenterCamera() {
      renderer.resetCamera();
      showToast('Table view recentered', 1600);
      updateHud();
    },

    toggleTableZoom() {
      const dir = renderer.togglePrimaryTableZoom();
      if (onboardState.done.heldPutDown && areAllPullAvenuesExplored()) {
        completeOnboarding('tableZoom');
      }
      if (!isOnboardingActive()) {
        showToast(dir === 'out' ? 'Wide spread view' : 'Close reading view', 1400);
      }
      updateHud();
    },

    onCameraChange() {
      if (
        onboardState.done.heldPutDown &&
        areAllPullAvenuesExplored() &&
        Math.abs(renderer.camera.targetZoom - 1) > 0.14
      ) {
        completeOnboarding('tableZoom');
      }
    },

    onSelectionChange() {
      updateHud();
    },

    onStateChange(msg) {
      if (msg === 'Picked card from fan' || msg === 'Placed fanned card on table') {
        completeOnboarding('firstPull');
        completeOnboarding('fanPick');
      }
      if (msg === 'Drew card onto table') {
        completeOnboarding('firstPull');
        completeOnboarding('dragPull');
      }
      if (msg === 'Placed card on reading surface') {
        if (onboardState.done.heldPutDown && areAllPullAvenuesExplored()) {
          completeOnboarding('tableArrange');
        }
      }
      if (msg && !isOnboardingActive()) showToast(msg, 2200);
      updateHud();
    },

    nudgeHint(msg) {
      showToast(msg, 3200);
    },
  };

  gestures = new DeckGestureController({ canvas, model, sim, renderer, actions });

  // Immediately release live 3D onboarding card demos the instant the reader touches the canvas!
  canvas.addEventListener('pointerdown', () => {
    pointerDownOnCanvas = true;
    lastActiveCoachScene = null;
    sim.setCoachDemo(null);
    updateOnboardingUi();
  });
  const releaseCanvasPointer = () => {
    if (!pointerDownOnCanvas) return;
    pointerDownOnCanvas = false;
    // Calm free-roam breath after any touch release so onboarding never interrupts active play
    holdCoachDuringMotion(950);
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
        showToast('Phone shake active — pick up deck and shake gently or vigorously', 3400);
      } else if (st.status === 'denied') {
        btnMotion.textContent = 'Denied';
        showToast('Motion permission denied — touch & mouse gestures remain active', 3400);
      } else if (st.status === 'unsupported') {
        btnMotion.textContent = 'N/A';
        showToast('Motion sensors unavailable here — use touch or mouse gestures', 3200);
      } else {
        btnMotion.textContent = 'Off';
      }
    },
  });

  if (!motion.isSupported()) {
    btnMotion.textContent = 'N/A';
  }

  deckSelect.addEventListener('change', () => switchDeck(deckSelect.value));

  /**
   * Attaches press-and-hold unfold + glide-to-select + quick-tap behavior to a circular FAB.
   * - Press & hold (or press & slide upward) unfolds `trayEl` above the button;
   *   gliding onto a `.tray-item` highlights it and releasing triggers it cleanly.
   * - Lifting without picking leaves the tray open for effortless tapping (or runs `onQuickTap`
   *   if released before `holdMs`).
   */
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
        // ignore if unsupported
      }

      if (allowHold()) {
        clearTimer();
        holdTimer = setTimeout(() => {
          holdTimer = null;
          if (activePointerId === e.pointerId) {
            openedByHold = true;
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

    // Keyboard activation (Enter / Space) & synthetic click support
    buttonEl.addEventListener('click', (e) => {
      if (suppressNextClick) {
        e.preventDefault();
        return;
      }
      onQuickTap();
    });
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
        actions.drawTopCard();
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
        actions.gentleShuffle();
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
        actions.gatherCards();
      }
    },
  });

  // Dismiss unfolded trays or Settings popover when tapping outside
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
    actions.selectSpread('free');
  });

  for (const btn of spreadButtons) {
    btn.addEventListener('click', runTrayAction(() => actions.selectSpread(btn.dataset.spread)));
  }

  btnHand.addEventListener('click', runTrayAction(() =>
    actions.setViewMode(sim.isInHand ? 'table' : 'in-hand')
  ));
  btnBridge.addEventListener('click', runTrayAction(() => actions.bridgeShuffle()));
  btnAgitate.addEventListener('click', runTrayAction(() => actions.aggressiveShuffle(0.88)));
  btnCut.addEventListener('click', runTrayAction(() => actions.cutOrRejoin(0.5)));
  btnFan.addEventListener('click', runTrayAction(() => actions.toggleFan()));
  btnReset.addEventListener('click', runTrayAction(() => actions.resetDeck()));

  btnSound.addEventListener('click', () => {
    const on = audio.toggle();
    btnSound.setAttribute('aria-pressed', String(on));
    btnSound.textContent = on ? 'On' : 'Muted';
    showToast(on ? 'Card sounds enabled' : 'Card sounds muted', 1600);
  });

  btnMotion.addEventListener('click', () => motion.toggle());
  btnReducedMotion.addEventListener('click', () => {
    reducedMotion = !reducedMotion;
    syncReducedMotion();
    showToast(reducedMotion ? 'Reduced motion enabled' : 'Full tactile motion enabled', 2000);
  });

  btnOnboardingToggle.addEventListener('click', () => {
    if (isOnboardingActive()) {
      onboardState.dismissed = true;
    } else {
      onboardState.dismissed = false;
      for (const k of ONBOARD_MILESTONES) onboardState.done[k] = false;
    }
    saveOnboarding();
    updateOnboardingUi();
  });

  // ---------- Rider-Waite-Smith Card Definition & AI Spread Reading Drawers ----------
  let activeMeaningCardId = null;
  let activeMeaningReversedTab = false;
  let meaningOpenedFromReading = false;

  function makeChip(text, emphasis = false) {
    const span = document.createElement('span');
    span.className = emphasis ? 'glass-chip is-emphasis' : 'glass-chip';
    span.textContent = text;
    return span;
  }

  function renderCardMeaningView() {
    const card = activeMeaningCardId ? model.getCard(activeMeaningCardId) : null;
    const meaning = getCardMeaning(card);
    if (!card || !meaning) return;

    meaningTitleEl.textContent = card.name;
    const arcanaLabel =
      card.arcana === 'major'
        ? `Major Arcana ${card.shortLabel}`
        : `Minor Arcana · ${card.suitName || ''}`;
    meaningSubtitleEl.textContent = `${arcanaLabel} · ${meaning.element} · Rider-Waite-Smith (1910)`;

    meaningBadgesEl.textContent = '';
    meaningBadgesEl.appendChild(
      makeChip(card.reversed ? 'Drawn Reversed' : 'Drawn Upright', true)
    );
    const posLabel = sim.getCardSpreadLabel(card.id);
    if (posLabel) {
      meaningBadgesEl.appendChild(makeChip(`Position: ${posLabel}`));
    }
    if (card.jumperOrigin) {
      meaningBadgesEl.appendChild(makeChip('★ Jumper'));
    }

    const showRev = activeMeaningReversedTab;
    tabOrientUp.classList.toggle('is-active', !showRev);
    tabOrientUp.setAttribute('aria-selected', String(!showRev));
    tabOrientRev.classList.toggle('is-active', showRev);
    tabOrientRev.setAttribute('aria-selected', String(showRev));

    meaningKeywordsEl.textContent = '';
    const kws = showRev ? meaning.keywordsRev : meaning.keywordsUp;
    for (const kw of kws || []) {
      meaningKeywordsEl.appendChild(makeChip(kw));
    }

    meaningTextEl.textContent = showRev ? meaning.reversed : meaning.upright;
    if (meaning.imagery) {
      meaningImageryWrap.hidden = false;
      meaningImageryEl.textContent = meaning.imagery;
    } else {
      meaningImageryWrap.hidden = true;
    }
    meaningAdviceEl.textContent = meaning.advice || '';
  }

  function openCardMeaning(cardId, { fromReading = false } = {}) {
    const card = model.getCard(cardId);
    if (!card || !getCardMeaning(card)) return;
    activeMeaningCardId = cardId;
    activeMeaningReversedTab = Boolean(card.reversed);
    meaningOpenedFromReading = Boolean(fromReading);
    btnMeaningBack.hidden = !meaningOpenedFromReading;

    if (fromReading) {
      readingBackdrop.hidden = true;
      btnRead.setAttribute('aria-expanded', 'false');
    }
    setOpenTray(null);
    setSettingsOpen(false);
    setHelpOpen(false);

    renderCardMeaningView();
    meaningBackdrop.hidden = false;
    updateOnboardingUi();
  }

  function closeCardMeaning() {
    meaningBackdrop.hidden = true;
    activeMeaningCardId = null;
    updateOnboardingUi();
  }

  function collectTableEntriesForReading() {
    const spreadState = sim.getSpreadRenderState();
    const spread = spreadState ? spreadState.spread : getSpreadById(activeSpreadId);
    const entries = [];
    const seen = new Set();

    // 1. Spread cards in exact slot order (0..N-1)
    if (spreadState && spreadState.slots.length > 0) {
      for (let i = 0; i < spreadState.slots.length; i++) {
        const cardId = spreadState.occupied.get(i);
        if (!cardId) continue;
        const card = model.getCard(cardId);
        if (!card || card.zone !== CARD_ZONES.ON_TABLE) continue;
        seen.add(cardId);
        entries.push({
          card,
          slotIndex: i,
          slotLabel: spreadState.slots[i].label,
          faceUp: Boolean(card.faceUp),
          reversed: Boolean(card.reversed),
          jumperOrigin: Boolean(card.jumperOrigin),
        });
      }
    }

    // 2. Any remaining / free-table cards in reading draw order
    const remaining = [...model.tableIds]
      .filter((id) => !seen.has(id))
      .sort((a, b) => {
        const ca = model.getCard(a);
        const cb = model.getCard(b);
        return (ca ? ca.tableOrder : 0) - (cb ? cb.tableOrder : 0);
      });

    for (const cardId of remaining) {
      const card = model.getCard(cardId);
      if (!card) continue;
      entries.push({
        card,
        slotIndex: -1,
        slotLabel: null,
        faceUp: Boolean(card.faceUp),
        reversed: Boolean(card.reversed),
        jumperOrigin: Boolean(card.jumperOrigin),
      });
    }

    return { entries, spread };
  }

  function revealAllTableCards() {
    let flipped = 0;
    for (const id of model.tableIds) {
      const card = model.getCard(id);
      if (card && !card.faceUp) {
        model.flipCard(id);
        sim.triggerFlipAnimation(id, 1);
        flipped += 1;
      }
    }
    if (flipped > 0) {
      audio.playCardFlip();
      updateHud();
    }
    return flipped;
  }

  async function renderTableReading() {
    const { entries, spread } = collectTableEntriesForReading();
    const reading = await generateTarotReading({
      entries,
      spread,
      question: readingQuestionInput.value,
    });

    readingTitleEl.textContent = reading.spreadName;
    readingSubtitleEl.textContent =
      reading.revealedCount > 0
        ? `${reading.headline} · Rider-Waite-Smith Guide`
        : 'Rider-Waite-Smith Traditional Guide';

    readingBodyEl.textContent = '';

    // Case A: Cards exist on table, but all are currently face-down
    if (reading.revealedCount === 0) {
      const box = document.createElement('div');
      box.className = 'reading-reveal-banner is-centered';
      const msg = document.createElement('p');
      msg.className = 'sheet-copy';
      msg.textContent =
        reading.totalCards === 0
          ? 'Pull or deal at least one card onto the velvet to begin a reading.'
          : `${reading.headline}. Flip cards individually on the table, or reveal them all now for a full Rider-Waite-Smith reading.`;
      box.appendChild(msg);

      if (reading.totalCards > 0) {
        const revealBtn = document.createElement('button');
        revealBtn.type = 'button';
        revealBtn.className = 'util-btn';
        revealBtn.id = 'btn-reveal-all-read';
        revealBtn.textContent = 'Reveal All & Read';
        revealBtn.addEventListener('click', () => {
          revealAllTableCards();
          renderTableReading();
        });
        box.appendChild(revealBtn);
      }
      readingBodyEl.appendChild(box);
      return;
    }

    // Case B: Some cards are still face-down — read revealed cards & offer 1-tap Reveal All
    if (reading.hiddenCount > 0) {
      const banner = document.createElement('div');
      banner.className = 'reading-reveal-banner';
      const note = document.createElement('span');
      note.textContent = `${reading.hiddenCount} face-down ${
        reading.hiddenCount === 1 ? 'card' : 'cards'
      } not yet revealed`;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'mini-btn';
      btn.textContent = 'Reveal All';
      btn.addEventListener('click', () => {
        revealAllTableCards();
        renderTableReading();
      });
      banner.appendChild(note);
      banner.appendChild(btn);
      readingBodyEl.appendChild(banner);
    }

    // Narrative synthesis sections
    for (const sec of reading.sections) {
      const wrap = document.createElement('div');
      wrap.className = 'sheet-section';
      const h = document.createElement('h3');
      h.className = 'sheet-section-title';
      h.textContent = sec.heading;
      const p = document.createElement('p');
      p.className = 'sheet-copy';
      p.textContent = sec.body;
      wrap.appendChild(h);
      wrap.appendChild(p);
      readingBodyEl.appendChild(wrap);
    }

    // Traditional RWS Signals & Patterns (elements, arcana balance, jumpers, multiples)
    if (reading.signals.length > 0) {
      const sigWrap = document.createElement('div');
      sigWrap.className = 'sheet-section';
      const h = document.createElement('h3');
      h.className = 'sheet-section-title';
      h.textContent = 'Traditional Patterns';
      const list = document.createElement('div');
      list.className = 'reading-signal-list';
      for (const sig of reading.signals) {
        const item = document.createElement('div');
        item.className = 'reading-signal-item';
        const strong = document.createElement('strong');
        strong.textContent = `${sig.label}:`;
        item.appendChild(strong);
        item.appendChild(document.createTextNode(sig.text));
        list.appendChild(item);
      }
      sigWrap.appendChild(h);
      sigWrap.appendChild(list);
      readingBodyEl.appendChild(sigWrap);
    }

    // Closing Guidance
    if (reading.guidance) {
      const guideBox = document.createElement('div');
      guideBox.className = 'sheet-guidance-box';
      const lbl = document.createElement('span');
      lbl.className = 'sheet-guidance-label';
      lbl.textContent = 'Guidance';
      const p = document.createElement('p');
      p.className = 'sheet-copy';
      p.textContent = reading.guidance;
      guideBox.appendChild(lbl);
      guideBox.appendChild(p);
      readingBodyEl.appendChild(guideBox);
    }

    // Interactive Card-by-Card Breakdown (tap any card row to inspect its full RWS definition!)
    if (reading.cardNotes.length > 0) {
      const cardsWrap = document.createElement('div');
      cardsWrap.className = 'sheet-section';
      const h = document.createElement('h3');
      h.className = 'sheet-section-title';
      h.textContent = 'Cards Present (Tap for Full Meaning)';
      const list = document.createElement('div');
      list.className = 'reading-card-list';

      for (const cn of reading.cardNotes) {
        const row = document.createElement('button');
        row.type = 'button';
        row.className = 'reading-card-row';

        const top = document.createElement('div');
        top.className = 'reading-card-row-top';
        const nameEl = document.createElement('span');
        nameEl.className = 'reading-card-name';
        nameEl.textContent = `${cn.name}${cn.reversed ? ' (Reversed)' : ''}${cn.jumperOrigin ? ' ★' : ''}`;
        const posEl = document.createElement('span');
        posEl.className = 'reading-card-pos';
        posEl.textContent = `${cn.position} · ${cn.element}`;
        top.appendChild(nameEl);
        top.appendChild(posEl);

        const sumEl = document.createElement('span');
        sumEl.className = 'reading-card-summary';
        sumEl.textContent = cn.summary;

        row.appendChild(top);
        row.appendChild(sumEl);
        row.addEventListener('click', () => openCardMeaning(cn.cardId, { fromReading: true }));
        list.appendChild(row);
      }

      cardsWrap.appendChild(h);
      cardsWrap.appendChild(list);
      readingBodyEl.appendChild(cardsWrap);
    }
  }

  async function openTableReading() {
    setOpenTray(null);
    setSettingsOpen(false);
    setHelpOpen(false);
    meaningBackdrop.hidden = true;
    readingBackdrop.hidden = false;
    btnRead.setAttribute('aria-expanded', 'true');
    updateOnboardingUi();
    await renderTableReading();
  }

  function closeTableReading() {
    readingBackdrop.hidden = true;
    btnRead.setAttribute('aria-expanded', 'false');
    updateOnboardingUi();
  }

  btnRead.addEventListener('click', () => openTableReading());
  btnReadingClose.addEventListener('click', () => closeTableReading());
  readingBackdrop.addEventListener('click', (e) => {
    if (e.target === readingBackdrop) closeTableReading();
  });
  readingFocusForm.addEventListener('submit', (e) => {
    e.preventDefault();
    renderTableReading();
  });

  btnSelMeaning.addEventListener('click', () => {
    const id = sim.inspectedCardId || model.selectedCardId;
    if (id) openCardMeaning(id, { fromReading: false });
  });
  btnMeaningClose.addEventListener('click', () => closeCardMeaning());
  btnMeaningBack.addEventListener('click', () => {
    closeCardMeaning();
    openTableReading();
  });
  meaningBackdrop.addEventListener('click', (e) => {
    if (e.target === meaningBackdrop) closeCardMeaning();
  });
  tabOrientUp.addEventListener('click', () => {
    activeMeaningReversedTab = false;
    renderCardMeaningView();
  });
  tabOrientRev.addEventListener('click', () => {
    activeMeaningReversedTab = true;
    renderCardMeaningView();
  });

  btnSelHold.addEventListener('click', () => {
    if (sim.isInspectingCard) {
      actions.inspectCard(null);
    }
  });
  btnSelCross.addEventListener('click', () => {
    const id = sim.inspectedCardId || model.selectedCardId;
    if (id) actions.crossCard90(id);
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
  btnSettingsClose.addEventListener('click', () => setSettingsOpen(false));
  btnHelp.addEventListener('click', () => setHelpOpen(helpPopover.hidden));
  btnHelpClose.addEventListener('click', () => setHelpOpen(false));
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (!meaningBackdrop.hidden) {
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
    motion,
    getCardMeaning,
    generateTarotReading,
  };

  updateHud();

  let lastTs = performance.now();
  let lastJumperAirCount = 0;

  function frame(now) {
    const dt = (now - lastTs) / 1000;
    lastTs = now;

    sim.step(dt);
    renderer.stepCamera(dt);
    renderer.render();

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
        holdCoachDuringMotion(450);
      }
      lastJumperAirCount = model.jumperAirIds.length;
      updateHud();
    }

    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

initPrototype();
