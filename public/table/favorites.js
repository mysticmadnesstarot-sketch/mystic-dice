// Starred decks, newest first, kept on this device.
const KEY = 'mm_favorites_v1';
export function readFavorites() {
  try {
    const list = JSON.parse(window.localStorage.getItem(KEY) || '[]');
    return Array.isArray(list) ? list.filter((id) => typeof id === 'string') : [];
  } catch (_) { return []; }
}
export const isFavorite = (id) => readFavorites().includes(id);
export function toggleFavorite(id) {
  const list = readFavorites(), on = !list.includes(id);
  try { window.localStorage.setItem(KEY, JSON.stringify(on ? [id, ...list] : list.filter((x) => x !== id))); } catch (_) {}
  globalThis.dispatchEvent?.(new Event('mm:favorites')); // the drawer puts it with the others straight away
  return on;
}
