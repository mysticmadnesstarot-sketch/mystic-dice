// The walkthrough: the table shows its own moves. A fingertip does each one while a few words say what it is,
// and it plays again and again until they tap Next, so nobody can miss one by looking away. Skip is always there.

// The deck on the table can change under us, so look it up each time
const live = (get) => new Proxy({}, {
  get: (_, key) => { const o = get(), v = o[key]; return typeof v === 'function' ? v.bind(o) : v; },
  set: (_, key, value) => { get()[key] = value; return true; },
});

export function createDemo({ actions, deck, table, renderer, stage, drawer, home, ready, settle, done }) {
  const model = live(deck), sim = live(table);
  let root = null, run = 0, at = 0, steps = [], dots = [];
  const q = (sel) => root.querySelector(sel);
  // The deck sits a little high so the cards it lays out clear the words along the bottom
  const middle = () => { const c = home(); return { x: c.x, y: c.y + 1.4 }; };

  // ---------- where things are on the glass ----------
  const onGlass = (x, y, z = 0.2) => { const p = renderer.projectWorldToScreen(x, y, z); return { x: p.x, y: p.y }; };
  const deckAt = () => { const d = sim.getDeckHome(); return onGlass(d.x, d.y, 0.8); };
  const cardAt = (id) => { const b = sim.bodies.get(id); return onGlass(b.x, b.y, 0.15); };
  // The middle of the deck as it's held: it sits well off its resting place
  const heldAt = () => {
    const pts = model.deckIds.map((id) => sim.bodies.get(id)).filter(Boolean).map((b) => onGlass(b.x, b.y, b.z));
    return pts.length ? { x: pts.reduce((n, p) => n + p.x, 0) / pts.length, y: pts.reduce((n, p) => n + p.y, 0) / pts.length } : deckAt();
  };
  // Open cloth beside a card held up in the middle of the table
  const bare = () => { const r = renderer.canvas.getBoundingClientRect(); return { x: r.left + r.width * 0.09, y: r.top + r.height * 0.55 }; };

  // ---------- timing: every wait gives up the moment the step changes ----------
  const STOP = Symbol('stop');
  const wait = (ms, me) => new Promise((ok, no) => setTimeout(() => (me === run ? ok() : no(STOP)), ms));
  const tween = (ms, me, fn) => new Promise((ok, no) => {
    const t0 = performance.now();
    const step = (now) => {
      if (me !== run) return no(STOP);
      const u = Math.min(1, Math.max(0, (now - t0) / ms));
      fn(u * u * (3 - 2 * u));
      u < 1 ? requestAnimationFrame(step) : ok();
    };
    requestAnimationFrame(step);
  });

  // ---------- the fingertip ----------
  const finger = (i) => root.querySelectorAll('.demo-finger')[i];
  const put = (p, i = 0) => { finger(i).style.transform = `translate(${p.x}px, ${p.y}px)`; };
  const show = (on, i = 0) => finger(i).classList.toggle('is-on', on);
  const press = (on, i = 0) => finger(i).classList.toggle('is-down', on);
  async function arrive(p, me, i = 0) { put({ x: p.x + 26, y: p.y + 34 }, i); show(true, i); await tween(360, me, (u) => put({ x: p.x + 26 * (1 - u), y: p.y + 34 * (1 - u) }, i)); }
  async function tap(p, me, times = 1) {
    await arrive(p, me);
    for (let k = 0; k < times; k++) { press(true); await wait(130, me); press(false); await wait(110, me); }
  }
  async function swipe(a, b, me, ms = 520, each) {
    await arrive(a, me);
    press(true);
    await wait(140, me);
    await tween(ms, me, (u) => { const p = { x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u }; put(p); each?.(u, p); });
    press(false);
  }

  // ---------- the table, set the same way before each go ----------
  function reset() {
    drawer()?.close();
    if (sim.inspectedCardId) sim.setInspectedCard(null);
    sim.setDeckDrawerDrag(false);
    if (sim.isInHand) sim.setViewMode('table');
    if (model.isFanned) model.unfanDeck();
    model.gatherAllToDeck();
    sim.syncSpreadAssignments?.();
    const c = middle();
    sim.setDeckHome(c.x, c.y, false);
    renderer.resetCamera();
    model.upright = true;
    for (const i of [0, 1]) { show(false, i); press(false, i); }
    settle();
  }
  /** A fingertip picks a card up and sets it down somewhere else. */
  async function carry(id, to, me) {
    const body = sim.bodies.get(id), from = { x: body.x, y: body.y };
    await arrive(cardAt(id), me); press(true); await wait(150, me);
    model.beginHoldCard(id);
    await tween(700, me, (u) => { const x = from.x + (to.x - from.x) * u, y = from.y + (to.y - from.y) * u; sim.setHeldPosition(x, y, 0.8); put(onGlass(x, y, 0.8)); });
    // The card trails the finger; let it arrive before letting go of it
    for (let n = 0; n < 40 && Math.hypot(body.x - to.x, body.y - to.y) > 0.12; n++) await wait(100, me);
    sim.commitHeldDropPosition(id);
    model.releaseHeldToTable();
    press(false);
    await wait(220, me);
  }
  /** Two fingertips on a card, turned a quarter: it goes sideways. */
  async function twist(id, me) {
    const p = cardAt(id);
    const at = (a) => { for (const i of [0, 1]) { const s = i ? -1 : 1; put({ x: p.x + Math.cos(a) * 42 * s, y: p.y + Math.sin(a) * 42 * s }, i); } };
    const start = -Math.PI / 4;
    at(start);
    for (const i of [0, 1]) show(true, i);
    await wait(300, me);
    for (const i of [0, 1]) press(true, i);
    await wait(180, me);
    model.bringToTop(id);
    let turned = 0;
    await tween(800, me, (u) => { const a = (Math.PI / 2) * u; at(start + a); model.rotateCard(id, turned - a); turned = a; });
    for (const i of [0, 1]) press(false, i);
    await wait(150, me);
    for (const i of [0, 1]) show(false, i);
  }
  /** Lays cards out to be moved, turned or gathered. */
  function lay(count, faceUp = false, spot = null) {
    const out = [];
    for (let i = 0; i < count; i++) {
      const card = model.drawTopCard({ faceUp, force: true });
      if (!card) break;
      card.reversed = false;
      card.tableRotation = 0;
      const c = middle();
      sim.placeDrawnCard(card.id, spot ? spot(i) : { x: c.x + (i - (count - 1) / 2) * 1.5, y: c.y - 3.6 });
      out.push(card.id);
    }
    return out;
  }

  // ---------- the moves ----------
  const script = (touch) => [
    { title: touch ? 'Slide back and forth on the deck to shuffle.' : 'Drag side to side on the deck to shuffle.', more: 'The faster you shuffle, the more cards jump out.',
      async play(me) {
        actions.setViewMode('in-hand');
        await wait(650, me); // let the deck come up to the hand
        const d = heldAt(), along = { x: 0.5, y: -0.87 }, reach = 85; // the way the deck leans: low left to high right
        const at = (n) => ({ x: d.x + along.x * reach * n, y: d.y + along.y * reach * n });
        await arrive(at(-1), me); press(true);
        for (let k = 0; k < 6; k++) {
          const dir = k % 2 ? -1 : 1;
          await tween(230, me, (u) => put(at(dir * (2 * u - 1))));
          actions.gentleShuffle({ silent: k % 2 === 1, axisX: 0.5, axisY: 0.87 });
          if (k === 3) { const out = model.popOrganicJumpers(1); if (out.length) sim.launchJumpers(out, 0.7); }
        }
        press(false); show(false);
        await wait(1100, me);
      } },
    { title: touch ? 'Double-tap the deck for a bridge shuffle.' : 'Double-click the deck for a bridge shuffle.', more: '',
      async play(me) { await tap(deckAt(), me, 2); actions.bridgeShuffle(); show(false); await wait(1700, me); } },
    { title: 'Swipe sideways from the middle of the deck to fan it.', more: 'Then pull a card down to take it.',
      async play(me) {
        const d = deckAt();
        await swipe(d, { x: d.x + 120, y: d.y }, me, 420);
        actions.toggleFan(true);
        await wait(900, me);
        const id = model.fannedIds[Math.floor(model.fannedIds.length / 2)];
        if (!id) return;
        const from = cardAt(id);
        await swipe(from, { x: from.x, y: from.y + 150 }, me, 520);
        const card = model.pickFromFan(id, { hold: false, faceUp: false });
        const c = middle();
        if (card) sim.placeDrawnCard(card.id, { x: c.x, y: c.y - 3.6 });
        show(false);
        await wait(900, me);
      } },
    { title: 'Lay out your spread however you like.', more: touch ? 'Drag any card to place it. Twist two fingers on it to turn it.' : 'Drag any card to place it. X turns the one you picked sideways.',
      async play(me) {
        // Three in a little pile, then arranged: a row of three, and then one laid across another
        const c = middle(), pile = { x: c.x, y: c.y - 3.4 };
        const [a, b, d] = lay(3, false, (i) => ({ x: pile.x + (i - 1) * 0.1, y: pile.y - (i - 1) * 0.1 }));
        await wait(800, me);
        await carry(d, { x: pile.x - 1.5, y: pile.y }, me);
        await carry(b, { x: pile.x + 1.5, y: pile.y }, me);
        model.bringToTop(a);
        await wait(900, me);
        await carry(b, { x: pile.x, y: pile.y }, me);
        show(false);
        await wait(300, me);
        if (touch) await twist(b, me); else actions.crossCard90(b);
        await wait(1500, me);
      } },
    { title: touch ? 'Double-tap the table to zoom, or pinch.' : 'Double-click the table to zoom, or scroll.', more: 'Drag the cloth to look around.',
      async play(me) {
        // No cards out for this one: the fingertip has to land plainly on the cloth
        const r = renderer.canvas.getBoundingClientRect(), spot = { x: r.left + r.width * 0.5, y: r.top + r.height * 0.6 };
        for (let k = 0; k < 2; k++) {
          await tap(spot, me, 2);
          actions.toggleTableZoom(renderer.screenToTable(spot.x, spot.y, 0));
          show(false);
          await wait(1300, me);
        }
        renderer.resetCamera();
        if (!touch) return;
        const apart = (d) => { for (const i of [0, 1]) put({ x: spot.x + (i ? d : -d), y: spot.y + (i ? -d : d) * 0.6 }, i); };
        apart(22);
        for (const i of [0, 1]) { show(true, i); press(true, i); }
        await wait(250, me);
        const z = renderer.camera.zoom;
        await tween(900, me, (u) => { apart(22 + 70 * u); renderer.setTargetZoom(z * (1 + 0.5 * u)); });
        await wait(600, me);
        await tween(900, me, (u) => { apart(92 - 70 * u); renderer.setTargetZoom(z * (1.5 - 0.5 * u)); });
        for (const i of [0, 1]) { press(false, i); show(false, i); }
        await wait(700, me);
      } },
    touch ? { title: 'Swipe a card sideways to turn it over.', more: 'Swipe up or down to reverse it.',
      async play(me) {
        const [id] = lay(1);
        await wait(700, me);
        let p = cardAt(id);
        await swipe({ x: p.x - 45, y: p.y }, { x: p.x + 55, y: p.y }, me, 260);
        actions.flipCard(id, 1); show(false);
        await wait(1100, me);
        p = cardAt(id);
        await swipe({ x: p.x, y: p.y + 55 }, { x: p.x, y: p.y - 45 }, me, 260);
        actions.rotateCard(id, Math.PI); show(false);
        await wait(1100, me);
      } } : { title: 'Point at a card and click the flip icon to turn it over.', more: 'The other icon reverses it.',
      async play(me) {
        const [id] = lay(1);
        await wait(700, me);
        await tap(cardAt(id), me); actions.flipCard(id, 1); show(false);
        await wait(1500, me);
      } },
    { title: touch ? 'Tap a card to pick it up and read it.' : 'Click a card to pick it up and read it.', more: 'Tap the table to set it down.',
      async play(me) {
        const [id] = lay(1, true);
        await wait(700, me);
        await tap(cardAt(id), me);
        sim.setInspectedCard(id); show(false);
        await wait(2000, me);
        await tap(bare(), me);
        sim.setInspectedCard(null); show(false);
        await wait(700, me);
      } },
    { title: 'Press and hold the deck to move it around.', more: '',
      async play(me) {
        const c = middle(), a = deckAt(), to = { x: c.x + 1.8, y: c.y - 2.4 };
        await arrive(a, me); press(true); await wait(620, me);
        await tween(1100, me, (u) => { const x = c.x + (to.x - c.x) * u, y = c.y + (to.y - c.y) * u; sim.setDeckDrawerDrag(true, x, y); put(onGlass(x, y, 0.8)); });
        sim.setDeckDrawerDrag(false);
        sim.setDeckHome(to.x, to.y, false);
        press(false); show(false);
        await wait(900, me);
      } },
    { title: touch ? 'Tap the deck with two fingers to gather.' : 'Gather brings your cards back to the deck.', more: touch ? 'To clear the table, hold it until the decks lift, then flick up.' : '',
      async play(me) {
        lay(3, true);
        await wait(900, me);
        if (touch) {
          const d = deckAt();
          for (const i of [0, 1]) { put({ x: d.x + (i ? 24 : -24), y: d.y }, i); show(true, i); }
          await wait(420, me);
          for (const i of [0, 1]) press(true, i);
          await wait(160, me);
          for (const i of [0, 1]) press(false, i);
        } else {
          const b = document.getElementById('btn-gather').getBoundingClientRect();
          await tap({ x: b.left + b.width / 2, y: b.top + b.height / 2 }, me);
        }
        model.gatherAllToDeck(); sim.syncSpreadAssignments?.(); settle();
        for (const i of [0, 1]) show(false, i);
        await wait(1100, me);
      } },
    { title: 'There’s more tucked away at the top.', more: (touch ? 'Tap' : 'Click') + ' the deck name for decks, runes, dice and other tools.',
      async play(me) {
        const h = document.getElementById('drawer-handle').getBoundingClientRect();
        await tap({ x: h.left + h.width / 2, y: h.top + h.height / 2 }, me);
        drawer()?.open(); show(false);
        await wait(2600, me);
        drawer()?.close();
        await wait(800, me);
      } },
    { title: 'The table’s yours.', more: 'You can replay this any time in Settings.', last: true, async play(me) { await wait(100, me); } },
  ];

  async function loop(me) {
    try {
      while (!ready()) await wait(150, me); // the deck may still be arriving
      for (;;) {
        reset();
        await wait(450, me);
        await steps[at].play(me);
        if (steps[at].last) return;
        await wait(500, me);
      }
    } catch (e) { if (e !== STOP) { console.warn('demo', e); } }
  }
  function go(i) {
    at = i;
    const s = steps[at];
    q('.demo-title').textContent = s.title;
    q('.demo-more').textContent = s.more;
    q('.demo-more').hidden = !s.more;
    q('.demo-next').textContent = s.last ? 'Start' : 'Next';
    q('.demo-skip').hidden = Boolean(s.last);
    q('.demo-back').hidden = at === 0;
    dots.forEach((d, n) => d.classList.toggle('is-on', n === at));
    loop(++run);
  }
  function stop() {
    if (!root) return;
    run++;
    removeEventListener('keydown', keys, true);
    reset();
    root.remove();
    root = null;
    stage.classList.remove('is-demo');
  }
  const finish = () => { stop(); done(); };
  // Keys would move the table under the demo; Enter and Escape drive it instead
  const keys = (e) => {
    if (e.key === 'Tab' || e.target.closest?.('#demo')) return;
    e.preventDefault(); e.stopImmediatePropagation();
    if (e.key === 'Escape') finish();
  };

  return {
    start() {
      stop();
      steps = script(!matchMedia('(hover: hover) and (pointer: fine)').matches);
      root = Object.assign(document.createElement('div'), { id: 'demo' });
      root.innerHTML = '<div class="demo-finger" aria-hidden="true"></div><div class="demo-finger" aria-hidden="true"></div>'
        + '<button type="button" class="demo-skip">Skip</button><div class="demo-bar" role="dialog" aria-label="How the table works"><p class="demo-title" aria-live="polite"></p><p class="demo-more"></p>'
        + '<div class="demo-row"><button type="button" class="demo-back">Back</button><span class="demo-dots" aria-hidden="true"></span><button type="button" class="demo-next">Next</button></div></div>';
      document.body.appendChild(root);
      dots = steps.map(() => q('.demo-dots').appendChild(document.createElement('i')));
      q('.demo-skip').addEventListener('click', finish);
      q('.demo-skip').style.top = `${stage.getBoundingClientRect().top + 10}px`;
      q('.demo-back').addEventListener('click', () => go(Math.max(0, at - 1)));
      q('.demo-next').addEventListener('click', () => (at === steps.length - 1 ? finish() : go(at + 1)));
      stage.classList.add('is-demo');
      addEventListener('keydown', keys, true);
      go(0);
    },
    stop,
  };
}
