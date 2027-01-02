// The bird's telling: the whole reading at once, written up card by card, to read at their own pace.
import * as reader from './reader.js?v=92';

const CSS = `
.telling{position:fixed;inset:0;z-index:1500;display:flex;justify-content:center;background:rgba(10,8,16,.55);pointer-events:auto}
.telling-page{position:relative;width:min(560px,100%);margin-top:calc(12px + env(safe-area-inset-top));overflow-y:auto;overscroll-behavior:contain;box-sizing:border-box;padding:18px 20px calc(32px + env(safe-area-inset-bottom));border-radius:22px 22px 0 0;background:#f7f1e3;color:#241d16;font-size:16px;line-height:1.55;box-shadow:0 -10px 40px rgba(0,0,0,.45)}
.telling h2{margin:0 0 2px;font:italic 500 30px/1.2 var(--font-display,"Cormorant Garamond",Georgia,serif)}
.telling h3{margin:0 0 4px;font:600 21px/1.25 var(--font-display,"Cormorant Garamond",Georgia,serif)}
.telling p{margin:6px 0}
.telling .telling-asked{font-style:italic;opacity:.7}
.telling article{margin-top:18px;padding-top:16px;border-top:1px solid rgba(36,29,22,.16);overflow:hidden}
.telling article img{float:left;width:76px;margin:2px 14px 6px 0;border-radius:6px;box-shadow:0 3px 10px rgba(0,0,0,.28)}
.telling article img.is-reversed{transform:rotate(180deg)}
.telling .telling-ask{font-weight:600}
.telling-bar{position:sticky;top:-18px;z-index:1;display:flex;justify-content:flex-end;gap:8px;margin:-18px -20px 8px;padding:12px 16px;background:#f7f1e3}
.telling-bar button{min-height:44px;padding:0 16px;border:1px solid rgba(36,29,22,.3);border-radius:999px;background:none;color:inherit;font:inherit;font-size:14px;font-weight:600;cursor:pointer}
`;

const node = (tag, text = '', className = '') => Object.assign(document.createElement(tag), { textContent: text, className });

/** The same words as plain text, for the journal. */
export function tellingText({ pieces, report }) {
  const parts = [report.opening];
  for (const c of report.cards) parts.push(`${pieces[c.card - 1]?.name || ''}\n${c.lines.join(' ')}`);
  parts.push([...report.close.lines, report.close.ask].filter(Boolean).join(' '));
  return parts.filter(Boolean).join('\n\n');
}

/** Lays the reading over the table. `pieces` are the face-up cards in the order they were read. */
export function openTelling({ pieces, report, question, onKeep, onClose }) {
  if (!document.getElementById('telling-css')) document.head.append(Object.assign(node('style', CSS), { id: 'telling-css' }));
  const el = node('div', '', 'telling');
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-label', 'The bird’s telling');
  const page = node('div', '', 'telling-page');
  const hear = node('button', 'Read it to me'), keep = node('button', 'Keep it'), done = node('button', 'Back to the table');
  for (const b of [hear, keep, done]) b.type = 'button';
  const bar = node('div', '', 'telling-bar');
  bar.append(hear, ...(onKeep ? [keep] : []), done);
  page.append(bar, node('h2', 'The bird’s telling'));
  if (question) page.append(node('p', `You asked: ${question}`, 'telling-asked'));
  if (report.opening) page.append(node('p', report.opening));
  for (const c of report.cards) {
    const piece = pieces[c.card - 1], it = node('article');
    if (piece?.image) {
      const img = node('img', '', piece.reversed ? 'is-reversed' : '');
      img.src = piece.image;
      img.alt = '';
      img.onerror = () => img.remove();
      it.append(img);
    }
    it.append(node('h3', `${piece?.name || ''}${piece?.reversed ? ', upside down' : ''}`), node('p', c.lines.join(' ')));
    page.append(it);
  }
  const end = node('article');
  end.append(node('h3', 'All together'), node('p', report.close.lines.join(' ')), node('p', report.close.ask, 'telling-ask'));
  page.append(end);
  el.append(page);
  document.body.append(el);

  const close = () => { reader.stop(); el.remove(); removeEventListener('keydown', onKey, true); onClose?.(); };
  const onKey = (e) => { if (e.key === 'Escape') { e.stopPropagation(); close(); } };
  addEventListener('keydown', onKey, true);
  done.addEventListener('click', close);
  keep.addEventListener('click', () => { close(); onKeep(); });
  el.addEventListener('click', (e) => { if (e.target === el) close(); });
  hear.addEventListener('click', () => {
    if (hear.textContent === 'Stop') { reader.stop(); hear.textContent = 'Read it to me'; return; }
    reader.wake();
    const words = [...page.querySelectorAll('h3, p')].map((n) => n.textContent.trim().replace(/([^.!?”"])$/, '$1.')).join(' ');
    hear.textContent = 'Stop';
    reader.read(words, () => { hear.textContent = 'Read it to me'; }, reader.BIRD);
  });
  return { close };
}
