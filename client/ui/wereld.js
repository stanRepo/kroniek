import { CANON_KINDS, LIMITS } from '../shared/engine/state.js';
import { $, el } from './dom.js';

let facts = null, form = null;
export function renderWereld(state, playerId, send) {
  if (!facts) {
    const go = el('button', { class: 'go' }, 'Voeg toe');
    form = el('form', { onsubmit: async (e) => {
      e.preventDefault(); go.disabled = true;
      const ok = await send({ type: 'contribute', kind: $('feitsoort').value, name: $('feitnaam').value, text: $('feittekst').value });
      go.disabled = false; if (ok) form.reset();
    } },
    el('label', {}, 'Soort', el('select', { id: 'feitsoort' }, ...Object.entries(CANON_KINDS).map(([k, v]) => el('option', { value: k }, v)))),
    el('label', {}, 'Naam', el('input', { id: 'feitnaam', maxlength: LIMITS.name, required: true, autocomplete: 'off' })),
    el('label', {}, 'Wat moet iedereen weten?', el('textarea', { id: 'feittekst', rows: 3, maxlength: LIMITS.canonText, required: true })), go);
    facts = el('div', { id: 'feiten' });
    $('wereld').replaceChildren(el('h2', {}, 'Wereld'), el('p', {}, 'Wat je hier toevoegt, is vanaf dat moment waar. De dungeonmaster houdt zich eraan.'), form, facts);
  }
  form.hidden = !state.players[playerId];
  facts.replaceChildren(...[...state.canon].reverse().map((c) =>
    el('div', {}, el('h3', {}, c.name), el('small', {}, `${CANON_KINDS[c.kind]}, van ${c.by}`), el('p', {}, c.text))));
}
