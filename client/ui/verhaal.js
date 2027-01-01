import { STATS } from '../shared/rules/archetypes.js';
import { LIMITS } from '../shared/engine/state.js';
import { $, el } from './dom.js';

const shown = new Map();

function entry(l, state) {
  const who = state.players[l.by]?.name ?? 'Iemand';
  if (l.kind === 'dm') return el('p', { class: 'dm' }, l.text);
  if (l.kind === 'actie') return el('p', { class: 'actie' }, el('b', {}, who), l.text);
  if (l.kind === 'wereld') return el('p', { class: 'wereld' }, `${l.data.by} voegt toe aan de wereld: `, el('b', {}, l.text));
  if (l.kind === 'worp') {
    const d = l.data, ok = d.success;
    const die = el('span');
    die.innerHTML = `<svg viewBox="0 0 60 60" aria-hidden="true"><path d="M30 2l25 14v28L30 58 5 44V16z" fill="${ok ? '#a9c96a' : '#ff7d5c'}"/><path d="M30 2L13 39h34zM13 39L5 16M47 39l8-23M13 39l17 19 17-19" fill="none" stroke="#10231f" stroke-opacity=".45" stroke-width="1.5"/><text x="30" y="34" text-anchor="middle" font-size="18" font-weight="700" fill="#10231f">${Number(d.die)}</text></svg>`;
    return el('div', { class: 'worp' + (ok ? ' gelukt' : '') }, die.firstChild,
      el('p', {}, `${who} gooit op ${STATS[d.stat]}: `, el('b', {}, ok ? 'gelukt' : 'mislukt'), el('br'),
        el('small', {}, `${l.text}. ${d.die} ${d.mod < 0 ? '−' : '+'} ${Math.abs(d.mod)} = ${d.total}, nodig ${d.dc}`)));
  }
  return el('p', { class: 'systeem' }, l.text);
}

export function renderVerhaal(state) {
  const box = $('verhaal');
  const atEnd = !shown.size || box.scrollHeight - box.scrollTop - box.clientHeight < 160;
  const ids = new Set(state.log.map((l) => l.id));
  for (const [id, n] of shown) if (!ids.has(id)) { n.remove(); shown.delete(id); }
  $('denkt')?.remove();
  for (const l of state.log) if (!shown.has(l.id)) { const n = entry(l, state); shown.set(l.id, n); box.append(n); }
  if (state.turn) box.append(el('p', { id: 'denkt', class: 'denkt' }, 'De dungeonmaster denkt na…'));
  if (atEnd) box.scrollTop = box.scrollHeight;
}

let bar = null;
export function renderActie(state, send, draft = '') {
  if (!bar) {
    const text = el('textarea', { id: 'draft', rows: 2, maxlength: LIMITS.action, 'aria-label': 'Wat doe je?', placeholder: 'Wat doe je?' });
    text.value = draft;
    const go = el('button', { class: 'go', id: 'go' }, 'Doe het');
    const submit = async (e) => {
      e?.preventDefault();
      if (go.disabled || !text.value.trim()) return;
      const typed = text.value;
      go.disabled = true;
      if (await send({ type: 'act', text: typed })) { if (text.value === typed) text.value = ''; } else go.disabled = false;
    };
    text.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && matchMedia('(hover:hover)').matches) submit(e); });
    bar = { go, text, ideas: el('div', { id: 'ideas' }), key: '' };
    $('bar').replaceChildren(bar.ideas, el('form', { id: 'act', onsubmit: submit }, text, go));
  }
  bar.go.disabled = Boolean(state.turn) && Date.now() - state.turn.since < LIMITS.turnMs;
  const key = JSON.stringify(state.suggestions);
  if (key !== bar.key) {
    bar.key = key;
    bar.ideas.replaceChildren(...state.suggestions.map((s) => el('button', { type: 'button', onclick: () => { bar.text.value = s; bar.text.focus(); } }, s)));
    bar.ideas.hidden = !state.suggestions.length;
  }
}
export const resetActie = () => { bar = null; };
