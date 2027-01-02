// Optional sign-in from Settings. The app works the same without it.
import { readRecents, recentsAt, writeRecents, mergeRecents } from './recents.js?v=119';

const api = async (body) => {
  const res = await fetch('/api/account', body ? { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) } : { cache: 'no-store' });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Something went wrong.');
  return data;
};

/** beforeSignOut: a last chance to save anything the account doesn't have yet. */
export function initAccount(items, { beforeSignOut = async () => {} } = {}) {
  const $ = (name) => document.querySelector(`[data-account-${name}]`);
  const row = $('row'), panel = $('panel'), emailForm = $('email'), codeForm = $('code'), signedIn = $('in'), note = $('note');
  if (!row) return null;
  let journal = false; // whether this server can keep a journal
  let limits = false;
  window.addEventListener('mm:pay', (e) => { limits = Boolean(e.detail?.ready); show(); });
  let email = null, pending = '', timer = 0, codes = false, googleId = '', drawn = false, told = null;
  const say = (text = '') => { note.textContent = text; };
  const show = () => {
    $('label').textContent = email || 'Account';
    $('toggle').textContent = email ? 'Manage' : 'Sign in';
    // The draw and reading limits start when payments open.
    $('sub').textContent = email ? 'Signed in' : limits
      ? 'Free: 3 AI readings a day and 10 weekly draws per limited deck' : 'Keep your recently used tools across devices';
    row.classList.toggle('is-in', Boolean(email));
    emailForm.hidden = !codes || Boolean(email) || Boolean(pending);
    $('google').hidden = !googleId || Boolean(email) || Boolean(pending);
    codeForm.hidden = Boolean(email) || !pending;
    signedIn.hidden = !email;
    if (told !== email) { told = email; window.dispatchEvent(new CustomEvent('mm:account', { detail: { email, journal } })); }
  };
  const save = () => { if (email) api({ action: 'save', recents: readRecents(), at: recentsAt() }).catch(() => {}); };
  const sync = (account) => {
    email = account.email;
    journal = Boolean(account.journal);
    pending = '';
    const local = readRecents(), mineNewer = recentsAt() >= account.at;
    const merged = mergeRecents(mineNewer ? local : account.recents, mineNewer ? account.recents : local, items);
    if (merged.join() !== local.join()) writeRecents(merged, Math.max(recentsAt(), account.at));
    if (merged.join() !== account.recents.join()) save();
    show();
  };
  const run = async (task) => {
    say();
    panel.querySelectorAll('button').forEach((b) => { b.disabled = true; });
    try { await task(); } catch (e) { say(e instanceof TypeError || e instanceof SyntaxError ? 'No connection. Try again.' : e.message); }
    panel.querySelectorAll('button').forEach((b) => { b.disabled = false; });
  };
  // Google's script loads only once someone opens this panel.
  const drawGoogle = () => {
    if (drawn || !googleId || email) return;
    drawn = true;
    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.onload = () => {
      window.google.accounts.id.initialize({
        client_id: googleId,
        callback: ({ credential }) => run(async () => { sync(await api({ action: 'google', credential })); say('You’re signed in.'); }),
      });
      window.google.accounts.id.renderButton($('google'), { theme: 'filled_black', shape: 'pill', text: 'continue_with', width: 240 });
    };
    script.onerror = () => { drawn = false; script.remove(); };
    document.head.append(script);
  };
  const refresh = async () => {
    const account = await api();
    journal = Boolean(account.journal);
    codes = Boolean(account.ready);
    googleId = account.google || '';
    show();
    drawGoogle();
  };
  // Typing here must not trigger the table's keyboard shortcuts.
  panel.addEventListener('keydown', (e) => { if (e.key !== 'Escape') e.stopPropagation(); });
  $('toggle').addEventListener('click', () => { panel.hidden = !panel.hidden; say(); if (!panel.hidden) drawGoogle(); });
  emailForm.addEventListener('submit', (e) => {
    e.preventDefault();
    run(async () => {
      const value = emailForm.elements.email.value.trim();
      await api({ action: 'start', email: value });
      pending = value;
      show();
      codeForm.elements.code.value = '';
      say('Sent. Check your spam folder too.');
    });
  });
  codeForm.addEventListener('submit', (e) => {
    e.preventDefault();
    run(async () => { sync(await api({ action: 'verify', email: pending, code: codeForm.elements.code.value })); say('You’re signed in.'); });
  });
  // The sixth digit signs in; no second tap
  codeForm.elements.code.addEventListener('input', () => {
    if (codeForm.elements.code.value.replace(/\D/g, '').length === 6) codeForm.requestSubmit();
  });
  $('back').addEventListener('click', () => { pending = ''; say(); show(); });
  $('signout').addEventListener('click', () => run(async () => { await beforeSignOut(); await api({ action: 'signout' }); email = null; await refresh(); say('Signed out.'); }));
  $('delete').addEventListener('click', () => {
    if (!window.confirm('Delete your account? Your journal goes with it. Download a copy first if you want to keep one.')) return;
    run(async () => { await api({ action: 'delete' }); email = null; await refresh(); say('Account deleted.'); });
  });
  window.addEventListener('mm:recents', () => { clearTimeout(timer); timer = setTimeout(save, 1500); });
  /** Opens the sign-in panel in Settings, for anything that needs an account. */
  const open = () => {
    if (document.getElementById('settings-popover')?.hidden) document.getElementById('btn-settings')?.click();
    if (panel.hidden) $('toggle').click();
    row.scrollIntoView?.({ block: 'nearest' });
  };
  // The row stays hidden wherever the server side isn't set up (or offline).
  api().then((account) => {
    journal = Boolean(account.journal);
    codes = Boolean(account.ready);
    googleId = account.google || '';
    if (account.email) { codes = true; row.hidden = false; sync(account); }
    else if (codes || googleId) { row.hidden = false; show(); }
  }).catch(() => {});
  return { open, get offered() { return Boolean(!email && journal && (codes || googleId)); } };
}
