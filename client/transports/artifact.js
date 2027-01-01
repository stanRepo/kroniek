import { apply, decide } from '../shared/engine/engine.js';
import { playTurn } from '../shared/engine/turn.js';
import { newState, RuleError } from '../shared/engine/state.js';
import { SYSTEM, buildPrompt } from '../shared/dm/prompt.js';
import { parseReply } from '../shared/dm/reply.js';

/**
 * Zelfde contract als socket.js, maar voor de testsite op claude.ai. Daar is geen
 * eigen server: de toestand staat in de gedeelde database van de pagina en de
 * browser van wie aan zet is, vraagt Claude om de beurt. Alleen om te testen:
 * spelers zijn hier niet tegen elkaar beschermd.
 */
export async function connect({ table, onReady, onState, onError }) {
  const use = (n) => window.claude.use(n).catch(() => null);
  const [db, user, sample] = await Promise.all([use('db'), use('user'), use('sample')]);
  const playerId = await user?.id();
  if (!db || !playerId) { onError('Log in bij Claude om mee te spelen op deze testtafel.'); return { send: async () => false }; }

  const ref = db.doc('tafels/' + table);
  const holder = crypto.randomUUID();
  const stateOf = (snap) => snap.data()?.state ?? newState(table);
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
    throw new RuleError('Het is druk aan tafel. Probeer het nog eens.');
  };
  const transact = (fn) => { const run = chain.then(() => locked(fn)); chain = run.catch(() => {}); return run; };
  const shared = { read: async () => stateOf(await ref.get()), transact };

  const askDm = async (state, roll) => {
    const { text } = await sample(`${SYSTEM}\n\n---\n\n${buildPrompt(state, roll)}`, { cache: false });
    return parseReply(text);
  };

  const timer = setTimeout(() => onError('De tafel is nu niet bereikbaar.'), 10_000);
  onReady(playerId);
  ref.onSnapshot((snap) => {
    if (!snap.exists && snap.metadata.fromCache) return;
    if (!snap.metadata.fromCache) { clearTimeout(timer); }
    onState(stateOf(snap));
  }, () => { clearTimeout(timer); onError('De verbinding met de tafel is verbroken. Open de pagina opnieuw.'); });

  return {
    async send(intent) {
      if (intent.type === 'act' && !sample) { onError('Claude is hier niet beschikbaar als dungeonmaster.'); return false; }
      const id = crypto.randomUUID();
      try {
        const state = await transact((s) => decide(s, intent, { playerId, now: Date.now(), id }));
        if (state.turn?.id === id) {
          playTurn(shared, askDm, { onError: (e) => {
            console.error(e);
            if (e.code === 'not_granted') onError('Geef toestemming voor Claude om de dungeonmaster te laten antwoorden.');
            if (e.code === 'rate_limited') onError('Je Claude-limiet is bereikt. Iemand anders kan de volgende zet doen.');
          } }).catch((e) => { console.error(e); onError('De beurt kon niet worden opgeslagen.'); });
        }
        return true;
      } catch (e) {
        onError(e instanceof RuleError ? e.message : 'Opslaan lukt niet. Je hebt misschien alleen leesrechten op deze tafel.');
        return false;
      }
    },
  };
}
