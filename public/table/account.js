// Optional sign-in from Settings. The app works the same without it.
import { readRecents, recentsAt, writeRecents, mergeRecents } from './recents.js?v=2';

const api = async (body) => {
  const res = await fetch('/api/account', body ? { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) } : { cache: 'no-store' });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Something went wrong.');
  return data;
};

export function initAccount(items) {
  const $ = (name) => document.querySelector(`[data-account-${name}]`);
  const row = $('row'), panel = $('panel'), emailForm = $('email'), codeForm = $('code'), signedIn = $('in'), note = $('note');
  if (!row) return;
  let email = null, pending = '', timer = 0;
  const say = (text = '') => { note.textContent = text; };
  const show = () => {
    $('label').textContent = email || 'Account';
    $('toggle').textContent = email ? 'Manage' : 'Sign in';
    emailForm.hidden = Boolean(email) || Boolean(pending);
    codeForm.hidden = Boolean(email) || !pending;
    signedIn.hidden = !email;
  };
  const save = () => { if (email) api({ action: 'save', recents: readRecents(), at: recentsAt() }).catch(() => {}); };
  const sync = (account) => {
    email = account.email;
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
  // Typing here must not trigger the table's keyboard shortcuts.
  panel.addEventListener('keydown', (e) => { if (e.key !== 'Escape') e.stopPropagation(); });
  $('toggle').addEventListener('click', () => { panel.hidden = !panel.hidden; say(); });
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
  $('back').addEventListener('click', () => { pending = ''; say(); show(); });
  $('signout').addEventListener('click', () => run(async () => { await api({ action: 'signout' }); email = null; show(); say('Signed out.'); }));
  $('delete').addEventListener('click', () => {
    if (!window.confirm('Delete your account? Your Recent tools stay on this device.')) return;
    run(async () => { await api({ action: 'delete' }); email = null; show(); say('Account deleted.'); });
  });
  window.addEventListener('mm:recents', () => { clearTimeout(timer); timer = setTimeout(save, 1500); });
  // The row stays hidden wherever the server side isn't set up (or offline).
  api().then((account) => {
    if (account.email) { row.hidden = false; sync(account); }
    else if (account.ready) { row.hidden = false; show(); }
  }).catch(() => {});
}
