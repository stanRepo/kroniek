import { TALENTS, bonusOf } from '../shared/rules/talents.js';
import { TIERS } from '../shared/rules/tiers.js';
import { objectiveOf } from '../shared/rules/achievements.js';
import { LIMITS } from '../shared/engine/state.js';
import { $, el } from './dom.js';

const shown = new Map();

function roll(l) {
  const d = l.data, ok = d.success, die = el('span');
  die.innerHTML = `<svg viewBox="0 0 60 60" aria-hidden="true"><path d="M30 2l25 14v28L30 58 5 44V16z" fill="${ok ? '#a9c96a' : '#ff7d5c'}"/><path d="M30 2L13 39h34zM13 39L5 16M47 39l8-23M13 39l17 19 17-19" fill="none" stroke="#10231f" stroke-opacity=".45" stroke-width="1.5"/><text x="30" y="34" text-anchor="middle" font-size="18" font-weight="700" fill="#10231f">${Number(d.die)}</text></svg>`;
  return el('div', { class: 'worp' + (ok ? ' gelukt' : '') }, die.firstChild, el('p', {},
    l.text ? `${l.text}, nog een kans: ` : `${TALENTS[d.talent].name}: `, el('b', {}, ok ? 'gelukt' : 'mislukt'), el('br'),
    el('small', {}, `${d.die} ${d.mod < 0 ? '−' : '+'} ${Math.abs(d.mod)} = ${d.total}, nodig ${d.dc}`)));
}
function entry(l) {
  if (l.kind === 'worp') return roll(l);
  if (l.kind === 'achievement') return el('p', { class: 'achievement' }, el('b', {}, l.text), objectiveOf(l.text));
  return el('p', { class: l.kind }, l.text);
}

export function renderVerhaal({ me }) {
  const box = $('verhaal');
  const ids = new Set(me.log.map((l) => l.id));
  for (const [id, n] of shown) if (!ids.has(id)) { n.remove(); shown.delete(id); }
  $('denkt')?.remove();
  let first = null;
  for (const l of me.log) if (!shown.has(l.id)) { const n = entry(l); shown.set(l.id, n); box.append(n); if (l.kind === 'titel') first = n; else if (l.kind !== 'systeem') first ??= n; }
  if (me.pending) box.append(el('p', { id: 'denkt', class: 'denkt' }, { quest: 'Er komt iets op je af. Dit kan een minuut duren…', invasion: 'Je ligt wakker. Buiten hangt een geluid dat je niet kent. Dit kan een minuut duren…' }[me.pending.kind] ?? 'De wereld reageert…'));
  // Lees vanaf het begin van wat er nieuw is, niet vanaf het einde.
  if (first) box.scrollTop += first.getBoundingClientRect().top - box.getBoundingClientRect().top - 14;
}
export const resetVerhaal = () => { shown.clear(); $('verhaal').replaceChildren(); key = ''; };

const odds = (me, o) => {
  if (!o.dc) return 'lukt';
  const c = (21 - o.dc + bonusOf(me, o.talent)) / 20;
  return c >= 0.7 ? 'goede kans' : c >= 0.45 ? 'onzeker' : 'gevaarlijk';
};

let key = '', choosing = false;
/** De balk onderin: aanbod, keuzes, vrije invoer, nieuwe quest of volgende dag. */
export function renderBalk(state, send) {
  const { me } = state;
  const now = JSON.stringify([me.pending?.id, me.offer, me.quest, me.points, me.readyDay === state.day, state.day, choosing, me.quest && me.talents, state.others.map((o) => [o.name, o.ready])]);
  if (now === key) return;
  key = now;
  const draft = $('draft')?.value ?? '', wish = $('wens')?.value ?? '', focus = document.activeElement?.id;
  const redraw = () => { key = ''; renderBalk(state, send); };
  const press = (fn) => async (e) => { e.preventDefault?.(); const b = e.currentTarget; b.disabled = true; if (!(await fn())) b.disabled = false; };
  const out = [];

  if (me.offer !== null) {
    const t = TIERS[me.offer];
    out.push(el('div', { id: 'routes' }, el('h2', {}, `Word je ${t.name.toLowerCase()}?`), el('p', {}, `${t.power} Terug kan nooit meer.`),
      el('div', { class: 'rij' }, el('button', { class: 'go', onclick: press(() => send({ type: 'tier', accept: true })) }, 'Ja'), el('button', { onclick: press(() => send({ type: 'tier', accept: false })) }, 'Nee, ik blijf wie ik ben'))));
  } else if (choosing && !me.quest && !me.pending) {
    const go = (route) => press(async () => { choosing = false; const ok = await send({ type: 'quest', route, wish: $('wens').value }); if (!ok) choosing = true; return ok; });
    out.push(el('div', { id: 'routes' }, el('label', {}, 'Wat wil je bereiken? Leeg laten mag.', el('input', { id: 'wens', maxlength: LIMITS.answer, autocomplete: 'off' })),
      el('div', { class: 'rij' }, el('button', { onclick: go('veilig') }, 'Veilig'), el('button', { onclick: go('gewaagd') }, 'Gewaagd'), el('button', { class: 'go', onclick: go('alles') }, 'Alles of niets')),
      el('button', { class: 'stil', onclick: () => { choosing = false; redraw(); } }, 'Terug')));
  } else {
    if (me.quest && !me.pending) out.push(el('div', { id: 'keuzes' }, ...me.quest.options.map((o, i) =>
      el('button', { onclick: press(() => send({ type: 'choose', at: me.quest.at, option: i })) }, o.label, el('small', {}, `${o.talent ? TALENTS[o.talent].name + ', ' : ''}${odds(me, o)}`)))));
    const text = el('textarea', { id: 'draft', rows: 2, maxlength: LIMITS.action, 'aria-label': 'Wat doe je?', placeholder: me.quest ? 'Of doe iets anders' : state.day === 0 ? 'Hoe bereid je je voor?' : 'Wat doe je?' });
    const go = el('button', { class: 'go', disabled: Boolean(me.pending) || me.points < 1 }, 'Doe het');
    const submit = async (e) => { e?.preventDefault(); if (go.disabled || !text.value.trim()) return; go.disabled = true; const typed = text.value; text.value = ''; if (!(await send({ type: 'act', text: typed }))) { text.value = typed; go.disabled = false; } };
    text.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && matchMedia('(hover:hover)').matches) submit(e); });
    out.push(el('form', { id: 'act', onsubmit: submit }, text, go));
    const waiting = me.readyDay === state.day ? state.others.filter((o) => !o.ready).map((o) => o.name) : [];
    out.push(el('div', { id: 'onder' }, el('span', {}, waiting.length ? `Wacht op ${waiting.join(', ')}` : `Nog ${me.points} ${me.points === 1 ? 'punt' : 'punten'}`),
      ...(me.quest || me.pending ? [] : [
        el('button', { disabled: me.points < 1, onclick: () => { choosing = true; redraw(); } }, 'Nieuwe quest'),
        el('button', { onclick: press(() => send({ type: 'endDay' })) }, 'Volgende dag')])));
  }
  $('bar').replaceChildren(...out);
  if ($('draft')) $('draft').value = draft;
  if ($('wens')) $('wens').value = wish;
  if (focus) $(focus)?.focus();
}
