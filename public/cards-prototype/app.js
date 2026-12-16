import { loadDeckManifest } from './data/deck-registry.js?v=13';
import { createPlaceholderTarotDeck } from './data/deck-tarot-78.js?v=13';
import { DeckModel, CARD_ZONES } from './engine/deck-model.js?v=13';
import { DeckPhysicsSim } from './engine/physics-sim.js?v=13';
import { WebGLDeckRenderer } from './render/webgl-renderer.js?v=13';
import { DeckGestureController } from './input/gesture-controller.js?v=13';
import { MotionShakeController } from './input/motion-sensor.js?v=13';
import { CardAudioEngine } from './audio/card-audio.js?v=13';

async function initPrototype() {
  const stageEl = document.getElementById('stage');
  const canvas = document.getElementById('deck-canvas');
  const fallbackEl = document.getElementById('webgl-fallback');
  const deckSelect = document.getElementById('deck-select');
  const counterEl = document.getElementById('deck-counter');
  const intensityFill = document.getElementById('intensity-fill');
  const toastEl = document.getElementById('toast-hint');
  const selectionBar = document.getElementById('selection-bar');
  const selectionLabel = document.getElementById('selection-label');

  const btnHand = document.getElementById('btn-hand');
  const btnBridge = document.getElementById('btn-bridge');
  const btnAgitate = document.getElementById('btn-agitate');
  const btnCut = document.getElementById('btn-cut');
  const btnFan = document.getElementById('btn-fan');
  const btnDraw = document.getElementById('btn-draw');
  const btnGather = document.getElementById('btn-gather');
  const btnReset = document.getElementById('btn-reset');
  const btnRecenter = document.getElementById('btn-recenter');
  const btnSound = document.getElementById('btn-sound');
  const btnMotion = document.getElementById('btn-motion');
  const btnReducedMotion = document.getElementById('btn-reduced-motion');
  const btnHelp = document.getElementById('btn-help');
  const btnHelpClose = document.getElementById('btn-help-close');
  const helpPopover = document.getElementById('gesture-help');

  const btnSelHold = document.getElementById('btn-sel-hold');
  const btnSelFlip = document.getElementById('btn-sel-flip');
  const btnSelCross = document.getElementById('btn-sel-cross');
  const btnSelRotL = document.getElementById('btn-sel-rot-l');
  const btnSelRotR = document.getElementById('btn-sel-rot-r');
  const btnSelReturn = document.getElementById('btn-sel-return');
  const btnDockCollapse = document.getElementById('btn-dock-collapse');
  const btnDockExpand = document.getElementById('btn-dock-expand');

  let dockCollapsed = false;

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
    btnReducedMotion.textContent = reducedMotion ? 'Motion: Reduced' : 'Motion: Full';
  };
  syncReducedMotion();

  let toastTimer = null;
  function showToast(msg, durationMs = 3000) {
    toastEl.textContent = msg;
    toastEl.classList.remove('faded');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.classList.add('faded');
    }, durationMs);
  }

  function updateHud() {
    const s = model.getSummary();
    const deckAvail = s.inDeck + s.cutPile + s.fanned;
    const tableTotal = s.onTable + s.jumperAir;
    const isCompact = window.innerWidth <= 520;
    counterEl.textContent = isCompact
      ? `${deckAvail} · ${tableTotal}`
      : `Deck ${deckAvail} · Table ${tableTotal}`;
    counterEl.setAttribute('aria-label', `Deck ${deckAvail}, Table ${tableTotal}`);
    stageEl.classList.toggle('mode-in-hand', sim.isInHand);
    stageEl.classList.toggle('mode-inspect-card', sim.isInspectingCard);
    stageEl.classList.toggle('dock-collapsed', dockCollapsed);
    btnDockExpand.hidden = !dockCollapsed || sim.isInHand || sim.isInspectingCard;

    btnHand.textContent = sim.isInHand ? 'Set Down' : 'Pick Up';
    btnHand.classList.toggle('is-active', sim.isInHand);

    btnCut.textContent = s.isCutOpen ? 'Rejoin' : 'Cut';
    btnCut.classList.toggle('is-active', s.isCutOpen);

    btnFan.textContent = s.isFanned ? 'Stack' : 'Fan';
    btnFan.classList.toggle('is-active', s.isFanned);

    btnDraw.textContent = sim.isInHand ? 'Throw' : 'Draw';

    btnRecenter.hidden = sim.isInHand || sim.isInspectingCard || !renderer.isCameraMoved();

    const sel = model.selectedCardId ? model.getCard(model.selectedCardId) : null;
    if (!sim.isInHand && sel && sel.zone === CARD_ZONES.ON_TABLE) {
      selectionBar.hidden = false;
      const orient = sel.faceUp ? (sel.reversed ? ' · Reversed' : '') : ' · Face-down';
      const jumpTag = sel.jumperOrigin ? ' ★' : '';
      selectionLabel.textContent = sel.faceUp
        ? `${sel.name}${orient}${jumpTag}`
        : `Selected card${orient}${jumpTag}`;
      btnSelHold.textContent = sim.isInspectingCard ? 'Put Down' : 'Hold';
      toastEl.classList.add('faded');
    } else {
      selectionBar.hidden = true;
    }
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

    setViewMode(mode) {
      if (mode === 'in-hand') {
        if (model.getRemainingDeckCount() === 0) {
          showToast('No cards left in deck to pick up');
          return;
        }
        if (model.isFanned) model.unfanDeck();
        sim.setViewMode('in-hand');
        audio.playDeckPickOrSet(true);
        showToast('Deck in hand — swipe up & down to shuffle, flick or double-tap to throw a card down', 3600);
      } else {
        sim.setViewMode('table');
        audio.playDeckPickOrSet(false);
        showToast('Deck set down — pinch/pan to explore table or tap cards to flip', 2600);
      }
      updateHud();
    },

    inspectCard(cardId) {
      if (!cardId || sim.inspectedCardId === cardId) {
        const closingId = sim.inspectedCardId;
        const closingCard = closingId ? model.getCard(closingId) : null;
        const frontFacing = closingId ? sim.getInspectFrontFacing() : null;
        // Lay the card down on whichever face you rotated toward yourself in 3D!
        if (closingCard && typeof frontFacing === 'boolean' && closingCard.faceUp !== frontFacing) {
          model.flipCard(closingId);
        }
        sim.setInspectedCard(null);
        audio.playCardLand(true);
        showToast('Set card back down on table', 1800);
      } else {
        model.selectedCardId = cardId;
        sim.setInspectedCard(cardId);
        audio.playCardSlide(0.5);
        showToast('Drag to explore in 3D · Quick flick sideways to flip, up/down to rotate 180° · Pinch to zoom', 3400);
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
        showToast(`${card.name}${card.reversed ? ' (Reversed)' : ''}`, 2400);
      } else {
        showToast('Turned card face-down', 1600);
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
      if (card.faceUp) {
        showToast(`${card.name}${card.reversed ? ' (Reversed)' : ' (Upright)'}`, 2000);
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

    gentleShuffle({ silent = false, axisX = null, axisY = null } = {}) {
      const res = model.shuffleDeck({ allowReversals: true });
      sim.triggerShuffleAnimation('gentle', 0.44, { axisX, axisY });
      if (!silent) {
        audio.playGentleShuffleBurst();
        showToast(`Gentle shuffle (${res.shuffledCount} cards in deck)`);
      }
      updateHud();
    },

    bridgeShuffle() {
      if (model.isFanned) model.unfanDeck();
      const res = model.shuffleDeck({ allowReversals: true });
      sim.triggerShuffleAnimation('bridge', 0.72);
      audio.playBridgeShuffle();
      showToast(`Bridge shuffle (${res.shuffledCount} cards)`);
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
        audio.playCardThrow();
        const label =
          jumperIds.length === 1
            ? 'A jumper slipped out onto the table'
            : `${jumperIds.length} jumpers slipped out together!`;
        showToast(label, 2600);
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
      audio.playCardThrow();
      showToast('Threw top card down onto table', 2000);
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
          showToast(`Fanned ${res.count} cards — slide across to peek, tap or pull to pick`);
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
      audio.playCardSlide(0.7);
      showToast('Drew card onto table — tap it to flip');
      updateHud();
    },

    pickCardFromFan(cardId) {
      const card = model.pickFromFan(cardId, { hold: false, faceUp: false });
      if (!card) return;
      sim.placeDrawnCard(card.id);
      audio.playCardSlide(0.65);
      showToast('Selected card from fan — tap it to flip');
      updateHud();
    },

    flipCard(cardId) {
      const card = model.flipCard(cardId);
      if (!card) return;
      sim.triggerFlipAnimation(card.id);
      audio.playCardFlip();
      if (card.faceUp) {
        showToast(`${card.name}${card.reversed ? ' (Reversed)' : ''}`, 2800);
      } else {
        showToast('Turned card face-down', 1800);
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
      audio.playCardSlide(0.45);
      showToast('Crossed card 90°', 1600);
      updateHud();
    },

    setDockCollapsed(collapsed) {
      dockCollapsed = Boolean(collapsed);
      if (dockCollapsed) {
        showToast('Pure Table view — tap Tools anytime to show controls', 2200);
      }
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
      showToast(`Gathered all ${count} cards into the deck`);
      updateHud();
    },

    resetDeck() {
      const count = model.resetDeck();
      sim.resetBodies();
      renderer.resetCamera();
      showToast(`Reset and reassembled full ${count}-card deck`);
      updateHud();
    },

    recenterCamera() {
      renderer.resetCamera();
      showToast('Table view recentered', 1600);
      updateHud();
    },

    toggleTableZoom(focusWorldPt = null) {
      const dir = renderer.togglePrimaryTableZoom(focusWorldPt);
      showToast(dir === 'out' ? 'Wide spread view' : 'Close reading view', 1400);
      updateHud();
    },

    onCameraChange() {
      btnRecenter.hidden = sim.isInHand || !renderer.isCameraMoved();
    },

    onSelectionChange() {
      updateHud();
    },

    onStateChange(msg) {
      if (msg) showToast(msg, 2200);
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
        btnMotion.textContent = 'Shake: On';
        showToast('Phone shake active — pick up deck and shake gently or vigorously', 3400);
      } else if (st.status === 'denied') {
        btnMotion.textContent = 'Shake: Denied';
        showToast('Motion permission denied — touch & mouse gestures remain active', 3400);
      } else if (st.status === 'unsupported') {
        btnMotion.textContent = 'Shake: N/A';
        showToast('Motion sensors unavailable here — use touch or mouse gestures', 3200);
      } else {
        btnMotion.textContent = 'Shake: Off';
      }
    },
  });

  if (!motion.isSupported()) {
    btnMotion.textContent = 'Shake: N/A';
  }

  deckSelect.addEventListener('change', () => switchDeck(deckSelect.value));

  btnHand.addEventListener('click', () =>
    actions.setViewMode(sim.isInHand ? 'table' : 'in-hand')
  );
  btnBridge.addEventListener('click', () => actions.bridgeShuffle());
  btnAgitate.addEventListener('click', () => actions.aggressiveShuffle(0.88));
  btnCut.addEventListener('click', () => actions.cutOrRejoin(0.5));
  btnFan.addEventListener('click', () => actions.toggleFan());
  btnDraw.addEventListener('click', () => actions.drawTopCard());
  btnGather.addEventListener('click', () => actions.gatherCards());
  btnReset.addEventListener('click', () => actions.resetDeck());
  btnRecenter.addEventListener('click', () => actions.recenterCamera());

  btnSound.addEventListener('click', () => {
    const on = audio.toggle();
    btnSound.setAttribute('aria-pressed', String(on));
    btnSound.textContent = on ? '♪' : '×';
    btnSound.title = on ? 'Card sounds: On' : 'Card sounds: Muted';
    showToast(on ? 'Card sounds enabled' : 'Card sounds muted', 1600);
  });

  btnMotion.addEventListener('click', () => motion.toggle());
  btnReducedMotion.addEventListener('click', () => {
    reducedMotion = !reducedMotion;
    syncReducedMotion();
    showToast(reducedMotion ? 'Reduced motion enabled' : 'Full tactile motion enabled', 2000);
  });

  btnSelHold.addEventListener('click', () => {
    if (sim.isInspectingCard) {
      actions.inspectCard(null);
    } else if (model.selectedCardId) {
      actions.inspectCard(model.selectedCardId);
    }
  });
  btnSelFlip.addEventListener('click', () => {
    if (model.selectedCardId) actions.flipCard(model.selectedCardId);
  });
  btnSelCross.addEventListener('click', () => {
    if (model.selectedCardId) actions.crossCard90(model.selectedCardId);
  });
  btnSelRotL.addEventListener('click', () => {
    if (model.selectedCardId) actions.rotateCard(model.selectedCardId, -Math.PI / 6);
  });
  btnSelRotR.addEventListener('click', () => {
    if (model.selectedCardId) actions.rotateCard(model.selectedCardId, Math.PI / 6);
  });
  btnSelReturn.addEventListener('click', () => {
    if (model.selectedCardId) actions.returnCardToDeck(model.selectedCardId);
  });

  btnDockCollapse.addEventListener('click', () => actions.setDockCollapsed(true));
  btnDockExpand.addEventListener('click', () => actions.setDockCollapsed(false));

  const setHelpOpen = (open) => {
    helpPopover.hidden = !open;
    btnHelp.setAttribute('aria-expanded', String(open));
  };
  btnHelp.addEventListener('click', () => setHelpOpen(helpPopover.hidden));
  btnHelpClose.addEventListener('click', () => setHelpOpen(false));
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (!helpPopover.hidden) {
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
  toastTimer = setTimeout(() => toastEl.classList.add('faded'), 5500);

  let lastTs = performance.now();
  let lastJumperAirCount = 0;

  function frame(now) {
    const dt = (now - lastTs) / 1000;
    lastTs = now;

    sim.step(dt);
    renderer.stepCamera(dt);
    renderer.render();

    const energy = sim.getShuffleIntensity();
    intensityFill.style.width = `${Math.round(energy * 100)}%`;
    intensityFill.style.opacity = energy > 0.04 ? '1' : '0';
    intensityFill.style.background =
      energy >= 0.45
        ? 'linear-gradient(90deg, #e2c07b, #d67e4a, #ff8f52)'
        : 'linear-gradient(90deg, #8e7548, #d8b46d)';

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

initPrototype();
