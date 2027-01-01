// A bottom sheet that stays under the finger: it grows and shrinks as you pull, then settles open or half-shut.
// Down: anywhere on it. Open: only its top, so the words inside still scroll.
export function dragSheet(card, { head, isTall, setTall }) {
  let pull = null, settling = 0;
  const heights = () => { // both resting heights, measured rather than guessed
    const was = card.dataset.state;
    card.dataset.state = 'peek'; const peek = card.offsetHeight;
    card.dataset.state = 'expanded'; const full = card.offsetHeight;
    card.dataset.state = was;
    return { peek, full };
  };
  const clear = () => { clearTimeout(settling); card.classList.remove('is-dragging', 'is-settling'); card.style.height = ''; };
  card.addEventListener('pointerdown', (e) => {
    const onHead = head.contains(e.target);
    if (e.button || (isTall() && !onHead)) return;
    pull = { id: e.pointerId, y: e.clientY, onHead, lastY: e.clientY, lastT: e.timeStamp, speed: 0, moved: false };
  });
  card.addEventListener('pointermove', (e) => {
    if (!pull || e.pointerId !== pull.id) return;
    const dy = e.clientY - pull.y;
    if (!pull.moved) {
      if (Math.abs(dy) < 6) return;
      clear();
      Object.assign(pull, heights(), { moved: true, from: card.offsetHeight });
      card.setPointerCapture?.(e.pointerId);
      card.classList.add('is-dragging');
      card.dataset.state = 'expanded'; // so what's inside comes up with it
    }
    pull.speed = (e.clientY - pull.lastY) / Math.max(1, e.timeStamp - pull.lastT);
    pull.lastY = e.clientY; pull.lastT = e.timeStamp;
    card.style.height = `${Math.max(pull.peek, Math.min(pull.full, pull.from - dy))}px`;
  });
  const letGo = (e) => {
    if (!pull || e.pointerId !== pull.id) return;
    const was = pull; pull = null;
    if (!was.moved) { if (was.onHead && e.type === 'pointerup') setTall(!isTall()); return; }
    // the drag is not also a tap on whatever was under the finger
    const eat = (c) => { c.stopPropagation(); c.preventDefault(); };
    card.addEventListener('click', eat, { capture: true, once: true });
    setTimeout(() => card.removeEventListener('click', eat, { capture: true }), 50);
    const height = card.offsetHeight;
    const up = Math.abs(was.speed) > 0.4 ? was.speed < 0 : height > (was.peek + was.full) / 2; // a flick, or whichever is nearer
    card.classList.replace('is-dragging', 'is-settling');
    card.style.height = `${up ? was.full : was.peek}px`;
    settling = setTimeout(() => { setTall(up); clear(); card.dataset.state = up ? 'expanded' : 'peek'; }, 230);
  };
  card.addEventListener('pointerup', letGo);
  card.addEventListener('pointercancel', letGo);
}
