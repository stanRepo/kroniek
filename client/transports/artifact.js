import { apply, decide } from '../shared/engine/engine.js';
import { answer } from '../shared/engine/ask.js';
import { newWorld, RuleError, view } from '../shared/engine/state.js';

/**
 * Zelfde contract als socket.js, maar voor de testsite op claude.ai. Daar is geen
 * eigen server: de wereld staat in de gedeelde database van de pagina en de browser
 * van de speler vraagt zelf Claude om antwoord. Alleen om te testen: wie de database
 * uitleest, kan geheimen van anderen zien.
 */
export async function connect({ table, onReady, onState, onError }) {
  const use = (n) => window.claude.use(n).catch(() => null);
  const [db, user, sample] = await Promise.all([use('db'), use('user'), use('sample')]);
  const playerId = await user?.id();
  if (!db || !playerId) { onError('Log in bij Claude om mee te spelen in deze testwereld.'); return { send: async () => false }; }

  const ref = db.doc('werelden/' + table);
  const holder = crypto.randomUUID();
  const stateOf = (snap) => snap.data()?.state ?? newWorld(table);
  let chain = Promise.resolve();

  // Lezen, beslissen en schrijven onder een korte lock, zodat twee spelers elkaar niet overschrijven.
  const locked = async (fn) => {
    for (let i = 0; i < 25; i++) {
      if ((await ref.acquire({ holder, ttlMs: 4000 })).acquired) {
        const state = stateOf(await ref.get());
        const events = fn(state);
        if (!events.length) return state;
        const next = apply(state, events);
        await ref.set({ state: next });
        return next;
      }
      await new Promise((r) => setTimeout(r, 250 + Math.random() * 250));
    }
    throw new RuleError('Het is druk in de wereld. Probeer het nog eens.');
  };
  const transact = (fn) => { const run = chain.then(() => locked(fn)); chain = run.catch(() => {}); return run; };
  const shared = { read: async () => stateOf(await ref.get()), transact };

  const askAi = async (system, prompt) => {
    const { text, truncated } = await sample(`${system}\n\n---\n\n${prompt}`, { cache: false });
    if (truncated) throw Object.assign(new Error('Antwoord afgekapt'), { unreadable: true });
    return text;
  };

  const ask = () => answer(shared, playerId, askAi, { onError: (e) => {
    console.error(e);
    if (e.code === 'not_granted') onError('Geef toestemming voor Claude, dan kan de wereld antwoorden.');
    if (e.code === 'rate_limited') onError('Je Claude-limiet is bereikt. Vaste keuzes werken nog wel.');
  } }).catch((e) => { console.error(e); onError('Het antwoord kon niet worden opgeslagen.'); });

  const timer = setTimeout(() => onError('De wereld is nu niet bereikbaar.'), 10_000);
  onReady(playerId);
  // Stelt elke openstaande vraag van deze speler één keer: ook na herladen, en ook als een ander de dag liet beginnen.
  const asked = new Set();
  const askOnce = (state) => {
    const open = state.players[playerId]?.pending;
    if (open && sample && !asked.has(open.id)) { asked.add(open.id); ask(); }
  };
  ref.onSnapshot((snap) => {
    if (!snap.exists && snap.metadata.fromCache) return;
    if (!snap.metadata.fromCache) clearTimeout(timer);
    const state = stateOf(snap);
    if (!snap.metadata.fromCache && !snap.metadata.hasPendingWrites) askOnce(state);
    onState(view(state, playerId));
  }, () => { clearTimeout(timer); onError('De verbinding met de wereld is verbroken. Open de pagina opnieuw.'); });

  return {
    async send(intent) {
      if (['act', 'quest', 'start'].includes(intent.type) && !sample) { onError('Claude is hier niet beschikbaar als verteller.'); return false; }
      const id = crypto.randomUUID();
      try {
        askOnce(await transact((s) => decide(s, intent, { playerId, now: Date.now(), id, random: Math.random })));
        return true;
      } catch (e) {
        if (!(e instanceof RuleError)) console.error(e);
        onError(e instanceof RuleError ? e.message : 'Opslaan lukt niet. Je hebt misschien alleen leesrechten in deze wereld.');
        return false;
      }
    },
  };
}
