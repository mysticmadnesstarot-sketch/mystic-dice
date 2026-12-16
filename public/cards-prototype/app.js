import { loadDeckManifest } from './data/deck-registry.js?v=31';
import { createPlaceholderTarotDeck } from './data/deck-tarot-78.js?v=31';
import { getSpreadById } from './data/spreads.js?v=31';
import { DeckModel, CARD_ZONES } from './engine/deck-model.js?v=31';
import { DeckPhysicsSim } from './engine/physics-sim.js?v=31';
import { WebGLDeckRenderer } from './render/webgl-renderer.js?v=31';
import { DeckGestureController } from './input/gesture-controller.js?v=31';
import { MotionShakeController } from './input/motion-sensor.js?v=31';
import { CardAudioEngine } from './audio/card-audio.js?v=31';

async function initPrototype() {
  const stageEl = document.getElementById('stage');
  const canvas = document.getElementById('deck-canvas');
  const fallbackEl = document.getElementById('webgl-fallback');
  const deckSelect = document.getElementById('deck-select');
  const spreadCounterEl = document.getElementById('spread-counter');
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
  const onboardingPill = document.getElementById('onboarding-pill');
  const onboardText = document.getElementById('onboard-text');
  const onboardStep = document.getElementById('onboard-step');
  const btnOnboardDismiss = document.getElementById('btn-onboard-dismiss');

  const btnSelHold = document.getElementById('btn-sel-hold');
  const btnSelCross = document.getElementById('btn-sel-cross');

  // Guided First Pull: calm, linear 6-step reading ritual with settle-pause timing.
  // 1. Rub deck to shuffle -> 2. Flick to pull a card -> 3. Inspect & flip your card ->
  // 4. Restack with Gather (explicit arrow to bottom-right button!) -> 5. Sweep to fan -> 6. Bridge.
  const ONBOARD_KEY = 'mm_tarot_first_pull_v2';
  const ONBOARD_MILESTONES = [
    'shuffle',
    'pullCard',
    'inspectCard',
    'gather',
    'fan',
    'bridge',
  ];
  let onboardState = {
    dismissed: false,
    done: {
      shuffle: false,
      pullCard: false,
      inspectCard: false,
      gather: false,
      fan: false,
      bridge: false,
    },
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

  function holdCoachDuringMotion(ms = 520) {
    coachSettleUntil = Math.max(coachSettleUntil, performance.now() + ms);
    if (coachSettleTimer) clearTimeout(coachSettleTimer);
    coachSettleTimer = setTimeout(() => {
      coachSettleTimer = null;
      updateOnboardingUi();
    }, ms + 30);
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
    if (which) toastEl.classList.add('faded');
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

    // 1. Holding a single card up close: clean tap-to-flip & up/down tilt!
    if (sim.isInspectingCard) {
      if (!d.inspectCard) {
        const heldCard = model.getCard(sim.inspectedCardId);
        if (heldCard && !heldCard.faceUp) {
          return [
            {
              scene: 'card-tap-hold',
              anchor: 'inspect',
              milestone: 'inspectCard',
              text: 'Tap the card to flip it',
              twoBeatMs: 3400,
            },
            {
              scene: 'card-tilt',
              anchor: 'inspect',
              milestone: 'inspectCard',
              text: 'Drag up & down to tilt',
              twoBeatMs: 3600,
            },
          ];
        }
        return [
          {
            scene: 'card-tilt',
            anchor: 'inspect',
            milestone: 'inspectCard',
            text: 'Drag up & down to tilt',
            twoBeatMs: 3600,
          },
          {
            scene: 'card-tap-hold',
            anchor: 'inspect',
            milestone: 'inspectCard',
            text: 'Tap the card to flip it',
            twoBeatMs: 3400,
          },
        ];
      }
      return [];
    }

    // 2. Open Ribbon Fan on Table
    if (s.isFanned) {
      if (!d.fan) {
        return [
          {
            scene: 'fan-pick',
            anchor: 'fan',
            milestone: 'fan',
            text: 'Slide to peek · Pull down to pick',
            twoBeatMs: 4000,
          },
        ];
      }
      return [];
    }

    // 3. Holding the full deck In-Hand
    if (sim.isInHand) {
      if (!d.shuffle) {
        return [
          {
            scene: 'inhand-shuffle',
            anchor: 'inhand',
            milestone: 'shuffle',
            text: 'Swipe up & down to shuffle',
            twoBeatMs: 3400,
          },
        ];
      }
      if (!d.pullCard) {
        return [
          {
            scene: 'inhand-shuffle',
            anchor: 'inhand',
            milestone: 'pullCard',
            text: 'Swipe faster for jumping cards',
            twoBeatMs: 3400,
          },
          {
            scene: 'inhand-flick',
            anchor: 'inhand',
            milestone: 'pullCard',
            text: 'Or flick down to pull a card',
            twoBeatMs: 3400,
          },
        ];
      }
      if (!d.inspectCard || !d.gather || !d.fan) {
        return [
          {
            scene: 'set-down',
            anchor: 'setdown',
            milestone: null,
            text: 'Tap outside to set the deck down',
            twoBeatMs: 3400,
          },
        ];
      }
      if (!d.bridge) {
        return [
          {
            scene: 'inhand-bridge',
            anchor: 'inhand',
            milestone: 'bridge',
            text: 'Two-finger double-tap to bridge',
            twoBeatMs: 3600,
          },
        ];
      }
      return [];
    }

    // 4. Table View — crisp linear ritual sequence:
    //    Step 1: Rub resting deck to shuffle (auto-picks up!)
    if (!d.shuffle) {
      return [
        {
          scene: 'inhand-shuffle',
          anchor: 'deck',
          milestone: 'shuffle',
          text: 'Rub the deck to shuffle',
          twoBeatMs: 3400,
        },
      ];
    }

    //    Step 2: Pull your first card onto the velvet
    if (!d.pullCard && tableTotal === 0) {
      return [
        {
          scene: 'tap-deck',
          anchor: 'deck',
          milestone: 'pullCard',
          text: 'Tap deck to pick up & flick a card',
          twoBeatMs: 3400,
        },
      ];
    }

    //    Step 3: Inspect & see your pulled card!
    if (!d.inspectCard && tableTotal > 0) {
      return [
        {
          scene: 'card-tap-hold',
          anchor: 'tableCard',
          milestone: 'inspectCard',
          text: 'Tap your card to inspect it',
          twoBeatMs: 3400,
        },
      ];
    }

    //    Step 4: Point straight down at Gather to restack right after seeing your first card!
    if (!d.gather && tableTotal > 0) {
      return [
        {
          scene: 'point-gather',
          anchor: 'gather',
          milestone: 'gather',
          coachGather: true,
          text: 'Tap Gather to restack the deck',
          twoBeatMs: 3400,
        },
      ];
    }

    //    Step 5: Sweep horizontally across the freshly stacked deck to fan it
    if (!d.fan) {
      return [
        {
          scene: 'sweep-fan',
          anchor: 'deck',
          milestone: 'fan',
          text: 'Sweep across to fan the deck',
          twoBeatMs: 3800,
        },
      ];
    }

    //    Step 6: Final move — two-finger double-tap Bridge shuffle
    if (!d.bridge) {
      return [
        {
          scene: 'inhand-bridge',
          anchor: 'deck',
          milestone: 'bridge',
          text: 'Two-finger double-tap to bridge',
          twoBeatMs: 3600,
        },
      ];
    }

    return [];
  }

  function updateOnboardingUi() {
    const active = isOnboardingActive();
    btnOnboardingToggle.setAttribute('aria-pressed', String(active));
    btnOnboardingToggle.textContent = active ? 'On' : 'Replay';

    if (!active) {
      clearCoachCycleTimer();
      coachQueueKey = '';
      gestureCoach.hidden = true;
      btnGather.classList.remove('is-coached');
      return;
    }

    const candidates = getCoachCandidates();
    if (candidates.length === 0) {
      clearCoachCycleTimer();
      coachQueueKey = '';
      gestureCoach.hidden = true;
      btnGather.classList.remove('is-coached');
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
    const completedCount = ONBOARD_MILESTONES.filter((k) => onboardState.done[k]).length;
    onboardText.textContent = current.text;
    onboardStep.textContent = `${Math.min(ONBOARD_MILESTONES.length, completedCount + 1)}/${ONBOARD_MILESTONES.length}`;
    coachAnchor.dataset.anchor = current.anchor || 'deck';

    const motionBusy =
      sim.shuffleAnim.active ||
      sim.shuffleAnim.liveScrubEnergy > 0.12 ||
      model.jumperAirIds.length > 0 ||
      performance.now() < coachSettleUntil;

    const paused =
      motionBusy ||
      toastVisible ||
      Boolean(openTray) ||
      !settingsPopover.hidden ||
      !helpPopover.hidden;

    gestureCoach.hidden = false;
    gestureCoach.classList.toggle('is-paused', paused);

    for (const sceneEl of coachScenes) {
      sceneEl.hidden = !current.scene || sceneEl.dataset.scene !== current.scene;
    }

    btnGather.classList.toggle('is-coached', Boolean(current.coachGather) && !paused);

    // Repeat each suggested action cleanly twice before rotating to the next option!
    if (candidates.length > 1 && !coachCycleTimer) {
      coachCycleTimer = setTimeout(() => {
        coachCycleTimer = null;
        coachQueueIndex = (coachQueueIndex + 1) % candidates.length;
        updateOnboardingUi();
      }, current.twoBeatMs || 3600);
    }
  }

  function showToast(msg, durationMs = 2600) {
    toastEl.textContent = msg;
    toastEl.classList.remove('faded');
    toastVisible = true;
    updateOnboardingUi();
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.classList.add('faded');
      toastVisible = false;
      updateOnboardingUi();
    }, durationMs);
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
    btnActiveSpread.addEventListener('click', () => {
    setOpenTray(null);
    actions.selectSpread('free');
  });

  for (const btn of spreadButtons) {
      btn.classList.toggle('is-active', btn.dataset.spread === activeSpreadId);
    }

    const spreadState = sim.getSpreadRenderState();
    if (spreadState && spreadState.slots.length > 0) {
      const filled = spreadState.occupied.size;
      const total = spreadState.slots.length;
      spreadCounterEl.hidden = false;
      spreadCounterEl.textContent = `${filled} / ${total}`;
      spreadCounterEl.setAttribute('aria-label', `${spreadState.spread.name}: ${filled} of ${total} slots filled`);
      spreadCounterEl.classList.toggle('is-complete', filled >= total);

      btnActiveSpread.hidden = false;
      activeSpreadNameEl.textContent = spreadState.spread.name;
      btnActiveSpread.setAttribute('aria-label', `Close ${spreadState.spread.name} spread`);
    } else {
      spreadCounterEl.hidden = true;
      spreadCounterEl.classList.remove('is-complete');
      btnActiveSpread.hidden = true;
    }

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
        : `Held card${posTag}${orient}${jumpTag}`;
      btnSelHold.textContent = 'Put Down';
      toastEl.classList.add('faded');
      toastVisible = false;
    } else {
      selectionBar.hidden = true;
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
      renderer.resetCamera();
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
      completeOnboarding('shuffle');
      holdCoachDuringMotion(560);
      audio.playDeckPickOrSet(true);
      updateHud();
    },

    inspectCard(cardId) {
      if (!cardId || sim.inspectedCardId === cardId) {
        sim.setInspectedCard(null);
        holdCoachDuringMotion(420);
        audio.playCardLand(true);
        if (!isOnboardingActive()) {
          showToast('Card set back down', 1400);
        }
      } else {
        model.selectedCardId = cardId;
        sim.setInspectedCard(cardId);
        holdCoachDuringMotion(380);
        audio.playCardSlide(0.5);
        if (!isOnboardingActive()) {
          showToast('Tap card to flip · Drag up & down to tilt', 2200);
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
      if (card.faceUp) {
        completeOnboarding('inspectCard');
      }
      audio.playCardFlip();
      if (card.faceUp) {
        showToast(`${card.name}${card.reversed ? ' (Reversed)' : ''}`, 2200);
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
      completeOnboarding('inspectCard');
      audio.playCardSlide(0.45);
      if (card.faceUp) {
        showToast(`${card.name}${card.reversed ? ' (Reversed)' : ' (Upright)'}`, 2000);
      }
      updateHud();
    },

    resetInspectedCardPose() {
      const card = sim.snapInspectToClosestFace();
      if (!card) return;
      completeOnboarding('inspectCard');
      audio.playCardSlide(0.35);
      if (card.faceUp) {
        showToast(`Squared ${card.name}${card.reversed ? ' (Reversed)' : ''}`, 1600);
      } else {
        showToast('Squared card back', 1400);
      }
      updateHud();
    },

    onInspectCardExplored() {
      completeOnboarding('inspectCard');
      updateHud();
    },

    gentleShuffle({ silent = false, axisX = null, axisY = null } = {}) {
      const res = model.shuffleDeck({ allowReversals: true });
      sim.triggerShuffleAnimation('gentle', 0.44, { axisX, axisY });
      completeOnboarding('shuffle');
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
      completeOnboarding('shuffle');
      completeOnboarding('bridge');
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
        completeOnboarding('shuffle');
        completeOnboarding('pullCard');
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
      completeOnboarding('pullCard');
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
          audio.playFanSweep(true);
          if (!isOnboardingActive()) {
            showToast(`Fanned ${res.count} cards — slide to peek, fast scoop to stack`, 2400);
          }
        } else {
          showToast('No cards left in deck to fan');
        }
      } else {
        model.unfanDeck();
        sim.setHoveredFanIndex(-1);
        audio.playFanSweep(false);
        showToast('Gathered fan back into deck stack');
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
      completeOnboarding('pullCard');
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
      completeOnboarding('pullCard');
      completeOnboarding('fan');
      holdCoachDuringMotion(450);
      audio.playCardSlide(0.65);
      if (!isOnboardingActive()) {
        showToast('Picked card from fan — tap to inspect, sideways flick to flip', 2400);
      }
      updateHud();
    },

    flipCard(cardId) {
      const card = model.flipCard(cardId);
      if (!card) return;
      sim.triggerFlipAnimation(card.id);
      if (card.faceUp) {
        completeOnboarding('inspectCard');
      }
      audio.playCardFlip();
      if (card.faceUp) {
        showToast(`${card.name}${card.reversed ? ' (Reversed)' : ''}`, 2400);
      } else {
        showToast('Turned card face-down', 1600);
      }
      updateHud();
    },

    rotateCard(cardId, deltaRad) {
      const card = model.rotateCard(cardId, deltaRad);
      if (!card) return;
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
        showToast('Returned card to deck');
        updateHud();
      }
    },

    gatherCards() {
      sim.setInspectedCard(null);
      const count = model.gatherAllToDeck();
      sim.setHoveredFanIndex(-1);
      sim.syncSpreadAssignments();
      completeOnboarding('gather');
      holdCoachDuringMotion(520);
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
      if (!isOnboardingActive()) {
        showToast(dir === 'out' ? 'Wide spread view' : 'Close reading view', 1400);
      }
      updateHud();
    },

    onCameraChange() {
      // Table panning & zooming stay completely chrome-free; double-tap empty velvet recenters.
    },

    onSelectionChange() {
      updateHud();
    },

    onStateChange(msg) {
      if (msg === 'Picked card from fan' || msg === 'Placed fanned card on table') {
        completeOnboarding('pullCard');
        completeOnboarding('fan');
      }
      if (msg === 'Drew card onto table') {
        completeOnboarding('pullCard');
      }
      if (msg && !isOnboardingActive()) showToast(msg, 2200);
      updateHud();
    },

    nudgeHint(msg) {
      showToast(msg, 3200);
    },
  };

  gestures = new DeckGestureController({ canvas, model, sim, renderer, actions });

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

  // Skip advances ONLY the current onboarding step (Settings -> Guided First Pull can disable/replay the whole guide)
  btnOnboardDismiss.addEventListener('click', () => {
    const candidates = getCoachCandidates();
    if (candidates.length === 0) {
      updateOnboardingUi();
      return;
    }
    const idx = Math.min(coachQueueIndex, candidates.length - 1);
    const current = candidates[idx];
    clearCoachCycleTimer();
    coachQueueKey = '';

    if (current.scene === 'set-down' && sim.isInHand) {
      actions.setViewMode('table');
      return;
    }
    if (current.scene === 'fan-pick' && model.isFanned) {
      completeOnboarding('fan');
      actions.toggleFan(false);
      return;
    }
    if ((current.scene === 'card-tilt' || current.scene === 'card-tap-hold') && sim.isInspectingCard) {
      completeOnboarding('inspectCard');
      actions.inspectCard(null);
      return;
    }

    if (current.milestone) {
      completeOnboarding(current.milestone);
    } else {
      const nextRemaining = ONBOARD_MILESTONES.find((k) => !onboardState.done[k]);
      if (nextRemaining) completeOnboarding(nextRemaining);
    }
    updateOnboardingUi();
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
      if (openTray) {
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

    const energy = sim.getShuffleIntensity();
    const jumperZone = sim.shuffleAnim.jumperZone || 0;
    const auroraPulse = sim.shuffleAnim.auroraPulse || 0;
    const inJumperState = sim.isInHand && (jumperZone >= 0.08 || auroraPulse > 0.05);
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
