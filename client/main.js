import { $, el } from './ui/dom.js';
import { renderDossier } from './ui/dossier.js';
import { renderGroep } from './ui/groep.js';
import { interviewState, renderInterview, restoreInterview } from './ui/interview.js';
import { renderJij } from './ui/personage.js';
import { renderScene, startScene } from './ui/scene.js';
import { renderBalk, renderVerhaal, resetVerhaal } from './ui/verhaal.js';

const KEEP = ['draft', 'bericht'], TABS = ['verhaal', 'jij', 'dossier', 'groep'];

async function start(saved = {}) {
  // Een andere wereld open je met #naam achter het adres.
  const table = /^#[a-z0-9-]{1,40}$/.test(location.hash) ? location.hash.slice(1) : 'eerste-wereld';
  addEventListener('hashchange', () => location.reload());
  const main = document.querySelector('main');
  window.claude?.hot?.snapshot?.(() => ({ tab: main.dataset.tab, interview: interviewState(), text: Object.fromEntries(KEEP.map((id) => [id, $(id)?.value ?? ''])) }));
  restoreInterview(saved.interview);
  startScene();

  const buttons = [...document.querySelectorAll('#tabs button')];
  const showTab = (name) => { main.dataset.tab = name; for (const b of buttons) b.setAttribute('aria-pressed', String(b.dataset.tab === name)); };
  for (const b of buttons) b.onclick = () => showTab(b.dataset.tab);
  if (TABS.includes(saved.tab)) showTab(saved.tab);

  let link = null, awake = false, restored = false;
  const notice = (text) => { $('notice').textContent = text; $('notice').hidden = !text; };
  const send = (intent) => { notice(''); return link ? link.send(intent) : Promise.resolve(false); };
  const render = (state) => {
    renderInterview(state, send);
    if (!state.me) { if (awake) { awake = false; resetVerhaal(); showTab('verhaal'); } return; }
    awake = true;
    renderScene(state); renderJij(state, send); renderDossier(state, send); renderGroep(state, send); renderBalk(state, send);
    renderVerhaal(state); // als laatste: de balk eronder bepaalt hoeveel ruimte er is
    if (!restored) { restored = true; for (const id of KEEP) if ($(id) && saved.text?.[id]) $(id).value = saved.text[id]; }
  };
  const askInvite = (message) => new Promise((done) => {
    const code = el('input', { id: 'code', autocomplete: 'off', required: true });
    $('interview').replaceChildren(el('form', { class: 'kamer', onsubmit: (e) => { e.preventDefault(); done(code.value.trim()); } }, el('label', {}, message, code), el('button', { class: 'go' }, 'Ga verder')));
  });

  const { connect } = await import(window.claude?.use ? './transports/artifact.js' : './transports/socket.js');
  link = await connect({ table, onReady: () => {}, onState: render, onError: notice, askInvite });
}

const hot = window.claude?.hot;
if (hot?.ready) hot.ready(start); else start(hot?.data ?? {});
