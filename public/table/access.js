// Who can use what. Not wired into any tool yet: nothing is locked until Matthew picks what's premium
// and buying and restore have been tried end to end. Weekly draws follow docs/SPEC-drawer.md.
export const WEEKLY_FREE_DRAWS = 10;

// The Monday that starts this week, on the device's calendar. (Reset day is still Matthew's call.)
export const weekOf = (date = new Date()) => {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate() - ((date.getDay() + 6) % 7));
  return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map((n) => String(n).padStart(2, '0')).join('-');
};

export const drawsLeft = (used, id, date) => Math.max(0, WEEKLY_FREE_DRAWS - (used?.week === weekOf(date) ? used.decks?.[id] || 0 : 0));

export const spendDraw = (used, id, date) => {
  const week = weekOf(date), decks = used?.week === week ? { ...used.decks } : {};
  decks[id] = (decks[id] || 0) + 1;
  return { week, decks };
};

// state: free | member | owned | featured | trial | used-up. mix: may join a multi-deck reading.
export const accessFor = (id, { premium = [], owned = [], member = false, featured = null, used = null, date, signedIn = true } = {}) => {
  const open = (state) => ({ state, canDraw: true, mix: true });
  if (!premium.includes(id)) return open('free');
  if (member) return open('member');
  if (owned.includes(id)) return open('owned');
  if (featured === id) return open('featured');
  if (!signedIn) return { state: 'sign-in', canDraw: false, mix: false, left: 0 };
  const left = drawsLeft(used, id, date);
  return { state: left ? 'trial' : 'used-up', canDraw: left > 0, mix: false, left };
};
