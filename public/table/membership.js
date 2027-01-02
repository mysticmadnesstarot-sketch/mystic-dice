// Membership and purchases, in Settings. The row stays hidden until the server has a payment key.
import { weekOf } from './access.js';

const api = async (body) => {
  const week = weekOf();
  const res = await fetch('/api/account/pay' + (body ? '' : '?week=' + week), body ? { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) } : { cache: 'no-store' });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Something went wrong.');
  return body ? data : { ...data, week };
};
const price = (item) => '$' + (item.cents / 100).toFixed(2) + (item.month ? ' a month' : '');

export function initMembership() {
  const $ = (name) => document.querySelector(`[data-pay-${name}]`);
  const row = $('row'), panel = $('panel'), list = $('list'), note = $('note'), manage = $('manage');
  // The server decides: until payments are open it answers ready: false and nothing shows or locks.
  if (!row) return;
  let state = null;
  const say = (text = '') => { note.textContent = text; };
  const go = async (body) => {
    say();
    panel.querySelectorAll('button').forEach((b) => { b.disabled = true; });
    try { const { url } = await api(body); location.assign(url); return; } catch (e) { say(e instanceof TypeError || e instanceof SyntaxError ? 'No connection. Try again.' : e.message); }
    panel.querySelectorAll('button').forEach((b) => { b.disabled = false; });
  };
  const draw = () => {
    row.hidden = !state?.ready;
    if (!state?.ready) return;
    $('test').hidden = !state.test;
    $('signin').hidden = state.signedIn;
    $('label').textContent = state.member ? 'Member' : 'Membership';
    manage.hidden = window.mmApp || !((state.member && !state.comp) || state.owned.length);
    list.replaceChildren(...state.catalog.map((item) => {
      const el = document.createElement('div');
      el.className = 'pay-item';
      const text = document.createElement('p');
      const name = document.createElement('strong');
      name.textContent = item.name;
      text.append(name, document.createElement('br'), item.blurb);
      const have = item.month ? state.member : state.owned.includes(item.id);
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'util-btn';
      button.disabled = have || !state.signedIn;
      button.textContent = have ? (item.month ? (state.ending ? 'Ends ' + new Date(state.until * 1000).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : 'Active') : 'Yours') : price(item);
      button.addEventListener('click', () => go({ action: 'checkout', item: item.id }));
      el.append(text);
      if (have || !window.mmApp) el.append(button);
      return el;
    }));
  };
  const refresh = async () => { try { state = await api(); } catch { state = null; } window.mmPay = state; draw(); window.dispatchEvent(new CustomEvent('mm:pay', { detail: state })); };
  $('toggle').addEventListener('click', () => { panel.hidden = !panel.hidden; say(); if (!panel.hidden) refresh(); });
  manage.addEventListener('click', () => go({ action: 'manage' }));
  window.addEventListener('mm:account', refresh);
  // Asked for from a locked deck.
  window.addEventListener('mm:buy', (e) => {
    // Nothing is sold inside the store app: show where they stand instead.
    if (window.mmApp) { window.dispatchEvent(new Event(state?.signedIn ? 'mm:membership' : 'mm:signin')); return; }
    if (state?.signedIn) return go({ action: 'checkout', item: 'member', ...e.detail });
    window.dispatchEvent(new Event('mm:signin'));
  });
  // Asked for wherever a free account is needed.
  window.addEventListener('mm:signin', () => {
    document.querySelector('#btn-reading-close')?.click();
    document.querySelector('#btn-settings')?.click();
    if (document.querySelector('[data-account-panel]')?.hidden) document.querySelector('[data-account-toggle]')?.click();
  });
  // Asked for when the day's readings are used up.
  window.addEventListener('mm:membership', () => {
    document.querySelector('#btn-reading-close')?.click();
    document.querySelector('#btn-settings')?.click();
    panel.hidden = false;
    say();
    refresh();
  });
  // Back from Checkout.
  const paid = new URLSearchParams(location.search).get('paid');
  if (paid) {
    const clean = new URL(location.href);
    clean.searchParams.delete('paid');
    history.replaceState(null, '', clean);
    api({ action: 'confirm', session: paid }).then(async ({ done }) => {
      await refresh();
      panel.hidden = false;
      say(done ? 'Your purchase is available on your account.' : 'Your payment is still processing.');
      document.querySelector('#btn-settings')?.click();
    }).catch(() => refresh());
  } else refresh();
}
