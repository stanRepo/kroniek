import { TIERS } from '../shared/rules/tiers.js';
import { LIMITS } from '../shared/engine/state.js';
import { $, el } from './dom.js';

let built = false;
export function renderGroep(state, send) {
  if (!built) {
    built = true;
    const input = el('input', { id: 'bericht', maxlength: LIMITS.fact, autocomplete: 'off', 'aria-label': 'Bericht', placeholder: 'Zeg iets tegen de groep' });
    $('groep').replaceChildren(el('h2', {}, 'Groep'), el('div', { id: 'wie' }), el('h3', {}, 'Praten'),
      el('div', { id: 'berichten' }), el('form', { id: 'praat', onsubmit: async (e) => { e.preventDefault(); const t = input.value; input.value = ''; if (!(await send({ type: 'chat', text: t }))) input.value = t; } }, input, el('button', { class: 'go' }, 'Stuur')),
      el('div', { id: 'weg' }));
  }
  $('wie').replaceChildren(...(state.others.length ? state.others.map((o) => el('p', {}, el('b', {}, o.name), o.ready ? ' is klaar met deze dag' : ' is nog bezig')) : [el('p', { class: 'zacht' }, 'Je bent hier alleen. Deel deze pagina om samen te spelen.')]));
  $('berichten').replaceChildren(...state.chat.map((c) => el('p', {}, el('b', {}, c.by + ': '), c.text)));
  $('weg').replaceChildren(...(state.gone.length ? [el('h3', {}, 'Achtergelaten in de wereld'), ...state.gone.map((g) => el('div', {}, el('b', {}, `${g.name}, ${TIERS[g.tier].name.toLowerCase()}`), el('p', { class: 'zacht' }, `Hoe ver zou je gaan? "${g.ver}"`), el('p', {}, g.achievements.join(', ') || 'Liet geen sporen na')))] : []));
}
