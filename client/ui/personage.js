import { ARCHETYPES, STATS } from '../shared/rules/archetypes.js';
import { LIMITS } from '../shared/engine/state.js';
import { $, el } from './dom.js';

export function renderGroep(state, playerId) {
  const list = Object.values(state.players).sort((a, b) => (b.id === playerId) - (a.id === playerId));
  $('groep').replaceChildren(el('h2', {}, 'Groep'), ...(list.length ? list.map((p) => {
    const life = el('i'); life.style.width = (p.hp / p.maxHp) * 100 + '%';
    return el('div', { class: 'held' }, el('h3', {}, p.name + (p.id === playerId ? ' (jij)' : '')),
      el('p', {}, ARCHETYPES[p.archetype]?.name ?? ''), el('div', { class: 'leven' }, life),
      el('small', {}, `${p.hp} van ${p.maxHp} leven`),
      el('p', {}, Object.entries(p.stats).map(([k, v]) => `${STATS[k]} ${v < 0 ? '−' : '+'}${Math.abs(v)}`).join(', ')),
      el('p', {}, 'Draagt: ' + (p.items.join(', ') || 'niets')));
  }) : [el('p', {}, 'Er zit nog niemand aan tafel.')]));
}

export function renderJoin(send) {
  if ($('join')) return;
  const go = el('button', { class: 'go' }, 'Schuif aan');
  const form = el('form', { id: 'join', onsubmit: async (e) => {
    e.preventDefault(); go.disabled = true;
    const ok = await send({ type: 'join', name: $('heldnaam').value, archetype: new FormData(form).get('rol') });
    if (!ok) go.disabled = false;
  } },
  el('label', {}, 'Naam van je personage', el('input', { id: 'heldnaam', maxlength: LIMITS.name, required: true, autocomplete: 'off' })),
  el('fieldset', {}, el('legend', {}, 'Rol'), ...Object.entries(ARCHETYPES).map(([id, a], i) =>
    el('label', { class: 'rol' }, el('input', { type: 'radio', name: 'rol', value: id, id: 'rol-' + id, checked: i === 0 }), el('b', {}, a.name), el('span', {}, a.blurb)))), go);
  $('bar').replaceChildren(form);
}
