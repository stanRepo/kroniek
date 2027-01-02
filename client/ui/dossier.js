import { LIMITS } from '../shared/engine/state.js';
import { $, el } from './dom.js';

let open = null, key = '';
export function renderDossier(state, send) {
  const { me, others } = state;
  const now = JSON.stringify([me.dossier, me.people, others.map((o) => [o.id, o.name]), open]);
  if (now === key) return;
  key = now;
  const text = $('feittekst')?.value, draw = (id) => { open = id; renderDossier(state, send); };
  $('dossier').replaceChildren(
    ...(me.people?.length ? [el('h2', {}, 'Mensen'), ...[...me.people].reverse().map((x) => el('div', { class: 'feit mens ' + x.status }, el('p', {}, el('b', {}, x.name), `, ${x.status}`), el('small', {}, x.who)))] : []),
    el('h2', {}, 'Wat jij weet'),
    el('p', { class: 'zacht' }, 'Hier staat van wie je iets hebt, niet of het klopt.'),
    ...(me.dossier.length ? [...me.dossier].reverse().map((d) => el('div', { class: 'feit' }, el('p', {}, d.text), el('small', {}, `${d.source}, dag ${d.day}${d.sure ? '' : ', onzeker'}`),
      others.length === 0 ? null : open !== d.id ? el('button', { class: 'stil', onclick: () => draw(d.id) }, 'Vertel dit iemand')
        : el('form', { onsubmit: async (e) => { e.preventDefault(); if (await send({ type: 'share', fact: d.id, to: $('aan').value, text: $('feittekst').value })) draw(null); } },
          el('label', {}, 'Aan', el('select', { id: 'aan' }, ...others.map((o) => el('option', { value: o.id }, o.name)))),
          el('label', {}, 'Wat je vertelt. Je mag het veranderen, dat ziet de ander niet.', el('textarea', { id: 'feittekst', rows: 3, maxlength: LIMITS.fact }, d.text)),
          el('div', { class: 'rij' }, el('button', { class: 'go' }, 'Vertel'), el('button', { type: 'button', onclick: () => draw(null) }, 'Toch niet'))))) : [el('p', {}, 'Nog niets.')]));
  if (text !== undefined && $('feittekst')) $('feittekst').value = text;
}
