import { LIMITS } from '../shared/engine/state.js';
import { $, el } from './dom.js';

// [antwoordveld, wat hij vertelt, wat hij vraagt, invoertype]
const TALK = [
  ['naam', 'Ga zitten. Dit duurt niet lang.', 'Hoe heet je?'],
  ['leeftijd', 'Nederland. Een gewone dinsdag. De treinen rijden, min of meer.', 'Hoe oud ben je?', 'number'],
  ['thuis', 'Er staan troepen aan de grens. De minister noemt het een oefening.', 'Waar woon je, en met wie?'],
  ['werk', 'De winkels zijn vol. Nog wel. Iedereen gaat morgen gewoon naar zijn werk.', 'Wat doe jij voor werk?'],
  ['bellen', 'Mensen zeggen dat je je buren kunt vertrouwen. Mensen zeggen veel.', 'Wie zou jij als eerste bellen?'],
  ['nooit', 'Iedereen heeft een grens. Tot die in de weg staat.', 'Wat zou je nooit doen?'],
  ['ver', 'Laatste vraag. Denk er niet te lang over na.', 'Hoe ver zou je gaan om te krijgen wat je wilt?'],
];
let step = -1, answers = {}, busy = false;
export const interviewState = () => ({ step, answers });
export function restoreInterview(s) { if (s && Number.isInteger(s.step) && s.step < TALK.length) { step = s.step; answers = s.answers ?? {}; } }

/** Toont het interview zolang de speler nog niet wakker is. */
export function renderInterview(state, send) {
  const box = $('interview');
  if (state.me) { if (!box.hidden) { box.hidden = true; box.replaceChildren(); step = -1; answers = {}; busy = false; } return; }
  if (!box.hidden && box.dataset.step === String(step)) return;
  box.hidden = false; draw(send);
}

function draw(send) {
  const box = $('interview');
  box.dataset.step = step; box.classList.remove('uit');
  if (step < 0) {
    box.replaceChildren(el('div', { class: 'kamer' }, el('h1', {}, 'Kroniek'),
      el('p', { class: 'stil' }, 'Voor spelers van 18 jaar en ouder. Dit verhaal gaat over oorlog, verraad en misdaden tegen mensen. Alle personages zijn verzonnen.'),
      el('button', { class: 'go', id: 'begin', onclick: () => { step = 0; draw(send); } }, 'Start')));
    return;
  }
  const [id, tells, asks, type] = TALK[step];
  const input = el('input', { id: 'antwoord', type: type ?? 'text', maxlength: id === 'naam' ? LIMITS.name : LIMITS.answer, autocomplete: 'off', required: true, ...(type === 'number' && { min: 18, max: 110, inputmode: 'numeric' }) });
  input.value = answers[id] ?? '';
  input.addEventListener('input', () => { answers[id] = input.value; });
  box.replaceChildren(el('form', { class: 'kamer', onsubmit: async (e) => {
    e.preventDefault();
    answers[id] = input.value.trim();
    if (!answers[id] || busy) return;
    if (step < TALK.length - 1) { step++; draw(send); return; }
    busy = true;
    box.replaceChildren(el('div', { class: 'kamer' }, el('p', { class: 'vraag' }, 'Dat zeggen ze allemaal.')));
    await new Promise((r) => setTimeout(r, 1500));
    box.classList.add('uit');
    await new Promise((r) => setTimeout(r, 1300));
    if (!(await send({ type: 'start', answers }))) { busy = false; draw(send); }
  } }, el('p', { class: 'vertelt' }, tells), el('label', { class: 'vraag', for: 'antwoord' }, asks), input, el('button', { class: 'go' }, 'Antwoord')));
  input.focus();
}
