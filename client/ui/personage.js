import { TALENTS, levelOf, nextStep } from '../shared/rules/talents.js';
import { TIERS } from '../shared/rules/tiers.js';
import { METERS, TIES } from '../shared/rules/world.js';
import { objectiveOf } from '../shared/rules/achievements.js';
import { $, el } from './dom.js';

const bar = (v, max) => { const i = el('i'); i.style.width = Math.min(100, (v / max) * 100) + '%'; return el('div', { class: 'balk' }, i); };
let sure = false, key = '';

export function renderJij(state, send) {
  const { me, meters } = state;
  const now = JSON.stringify([me.hp, me.tier, me.wins, me.talents, me.used, me.items, me.ties, me.achievements, me.scars, state.others.length, meters, sure]);
  if (now === key) return;
  key = now;
  const talents = Object.entries(me.talents).sort((a, b) => b[1] - a[1]);
  $('jij').replaceChildren(
    el('h2', {}, me.name), el('p', { class: 'zacht' }, `${TIERS[me.tier].name}. ${TIERS[me.tier].power}`),
    bar(me.hp, me.maxHp), el('p', { class: 'zacht' }, `${me.hp} van ${me.maxHp} leven, ${me.wins} ${me.wins === 1 ? 'quest' : 'quests'} volbracht`),
    el('h3', {}, 'Talenten'),
    ...(talents.length ? talents.map(([t, n]) => {
      const lvl = levelOf(n), next = nextStep(n);
      return el('div', { class: 'talent' }, el('p', {}, el('b', {}, TALENTS[t].name), ` niveau ${lvl}`), bar(n, next ?? n),
        el('small', {}, lvl ? `${TALENTS[t].ability}: één nieuwe kans per quest of dag${me.used.includes(t) ? ' (gebruikt)' : ''}` : `Nog ${next - n} tot ${TALENTS[t].ability}`));
    }) : [el('p', { class: 'zacht' }, 'Je talenten ontstaan uit wat je doet.')]),
    ...(me.scars?.length ? [el('h3', {}, 'Littekens'), ...me.scars.map((x) => el('p', {}, el('b', {}, x.text), el('br'), el('small', {}, `Dag ${x.day}. ${TALENTS[x.strong].name} harder, ${TALENTS[x.weak].name} zwakker.`)))] : []),
    el('h3', {}, 'Je draagt'), el('p', {}, me.items.join(', ') || 'Niets'),
    el('h3', {}, 'Je hoort bij'), el('p', {}, me.ties.map((t) => TIES[t]).join(', ') || 'Niemand'),
    ...Object.entries(meters).flatMap(([k, v]) => [el('small', {}, METERS[k].name), bar(v, 100)]),
    el('h3', {}, `Achievements (${me.achievements.length})`),
    el('p', { class: 'zacht' }, 'Alleen jij ziet deze, tot je dit personage weggeeft.'),
    ...me.achievements.map((a) => el('p', {}, el('b', {}, a), el('br'), objectiveOf(a))),
    el('h3', {}, 'Achterlaten'),
    el('p', { class: 'zacht' }, 'Geef dit personage aan de wereld en begin opnieuw op hetzelfde moment. Je krijgt het niet terug, en iedereen ziet wat het heeft gedaan.'),
    sure ? el('div', { class: 'rij' }, el('button', { class: 'go', onclick: () => { sure = false; key = ''; send({ type: 'giveAway' }); } }, 'Ja, laat los'), el('button', { onclick: () => { sure = false; renderJij(state, send); } }, 'Nee'))
      : el('button', { onclick: () => { sure = true; renderJij(state, send); } }, 'Personage weggeven'),
    ...(state.others.length ? [] : [el('h3', {}, 'Demo'), el('p', { class: 'zacht' }, 'Je bent hier alleen, dus je kunt de hele wereld opnieuw laten beginnen op dag 0. Alles van nu verdwijnt.'), el('button', { onclick: (e) => { if (e.currentTarget.dataset.sure) send({ type: 'restart' }); else { e.currentTarget.dataset.sure = 1; e.currentTarget.textContent = 'Zeker weten? Tik nog eens'; } } }, 'Opnieuw beginnen')]));
}
