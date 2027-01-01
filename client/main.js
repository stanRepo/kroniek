import { $, el } from './ui/dom.js';
import { renderGroep, renderJoin } from './ui/personage.js';
import { renderScene } from './ui/scene.js';
import { renderActie, renderVerhaal, resetActie } from './ui/verhaal.js';
import { renderWereld } from './ui/wereld.js';

const KEEP = ['draft', 'heldnaam', 'feitnaam', 'feittekst'];

async function start(saved = {}) {
  // Een andere tafel open je met #naam achter het adres.
  const table = /^#[a-z0-9-]{1,40}$/.test(location.hash) ? location.hash.slice(1) : 'eerste-tafel';
  addEventListener('hashchange', () => location.reload());
  window.claude?.hot?.snapshot?.(() => ({ tab: document.querySelector('main').dataset.tab, text: Object.fromEntries(KEEP.map((id) => [id, $(id)?.value ?? ''])) }));

  const showTab = (name) => {
    document.querySelector('main').dataset.tab = name;
    for (const b of document.querySelectorAll('#tabs button')) b.setAttribute('aria-pressed', String(b.dataset.tab === name));
  };
  for (const b of document.querySelectorAll('#tabs button')) b.onclick = () => showTab(b.dataset.tab);
  if (['verhaal', 'groep', 'wereld'].includes(saved.tab)) showTab(saved.tab);

  let playerId = null, link = null, joined = null, restored = false;
  const notice = (text) => { $('notice').textContent = text; $('notice').hidden = !text; };
  const send = (intent) => { notice(''); return link ? link.send(intent) : Promise.resolve(false); };
  const render = (state) => {
    renderScene(state); renderGroep(state, playerId); renderWereld(state, playerId, send);
    const now = Boolean(state.players[playerId]);
    if (now !== joined) { joined = now; resetActie(); $('bar').replaceChildren(); }
    if (now) renderActie(state, send); else renderJoin(send);
    renderVerhaal(state); // als laatste: de balk eronder bepaalt hoeveel ruimte er is
    if (!restored) { restored = true; for (const id of KEEP) if ($(id) && saved.text?.[id]) $(id).value = saved.text[id]; }
  };
  const askInvite = (message) => new Promise((done) => {
    const code = el('input', { id: 'code', autocomplete: 'off', required: true });
    $('bar').replaceChildren(el('form', { id: 'join', onsubmit: (e) => { e.preventDefault(); done(code.value.trim()); } }, el('label', {}, message, code), el('button', { class: 'go' }, 'Ga verder')));
  });

  const { connect } = await import(window.claude?.use ? './transports/artifact.js' : './transports/socket.js');
  link = await connect({ table, onReady: (id) => { playerId = id; $('bar').replaceChildren(); joined = null; }, onState: render, onError: notice, askInvite });
}

const hot = window.claude?.hot;
if (hot?.ready) hot.ready(start); else start(hot?.data ?? {});
