import { createHmac, randomUUID, timingSafeEqual } from 'node:crypto';
import { WebSocketServer } from 'ws';
import { RuleError, view } from '../shared/engine/state.js';

const safeEqual = (a, b) => { const x = Buffer.from(String(a)), y = Buffer.from(String(b)); return x.length === y.length && timingSafeEqual(x, y); };

/**
 * Protocol (JSON):
 *   client -> {t:'hello', table, code?, playerId?, token?} | {t:'intent', intent}
 *   server -> {t:'welcome', playerId, token, state} | {t:'state', state} | {t:'ok'} | {t:'error', code, message}
 */
export function attachSockets(http, { tables, config }) {
  const wss = new WebSocketServer({ server: http, path: '/ws', maxPayload: 8192 });
  const sign = (table, id) => createHmac('sha256', config.secret).update(`${table}:${id}`).digest('hex');

  wss.on('connection', (ws, req) => {
    const origin = req.headers.origin;
    let host = null;
    try { host = origin && new URL(origin).host; } catch { host = 'ongeldig'; }
    if (origin && host !== req.headers.host) return ws.close(1008, 'origin');

    let session = null, greeted = false, budget = 10;
    ws.alive = true;
    ws.on('pong', () => (ws.alive = true));
    ws.on('error', () => {});
    const refill = setInterval(() => (budget = Math.min(10, budget + 1)), 1000);
    const send = (m) => ws.readyState === ws.OPEN && ws.send(JSON.stringify(m));
    // Elke speler krijgt alleen zijn eigen blik op de wereld.
    // Zonder toestand is de tafel vervallen: de client verbindt opnieuw en krijgt de nieuwe.
    const onState = (state) => (state ? send({ t: 'state', state: view(state, session.playerId) }) : ws.close(1012, 'opnieuw laden'));
    ws.on('close', () => { clearInterval(refill); session?.table.listeners.delete(onState); });

    ws.on('message', async (raw) => {
      if (budget-- <= 0) return ws.close(1008, 'te snel');
      try {
        let m;
        try { m = JSON.parse(raw); } catch { throw new RuleError('Onleesbaar bericht.'); }
        if (m?.t === 'hello' && !greeted) {
          if (config.inviteCode && !safeEqual(m.code ?? '', config.inviteCode)) {
            send({ t: 'error', code: 'invite', message: 'Deze server vraagt een uitnodigingscode.' });
            return;
          }
          if (!/^[a-z0-9-]{1,40}$/.test(m.table ?? '')) throw new RuleError('Ongeldige naam voor een wereld.');
          greeted = true;
          const known = typeof m.playerId === 'string' && m.playerId.length < 64 && safeEqual(m.token ?? '', sign(m.table, m.playerId));
          const playerId = known ? m.playerId : randomUUID();
          const table = await tables.open(m.table);
          if (ws.readyState !== ws.OPEN) return;
          session = { table, playerId };
          table.listeners.add(onState);
          send({ t: 'welcome', playerId, token: sign(m.table, playerId), state: view(table.read(), playerId) });
        } else if (m?.t === 'intent' && session) {
          const turn = session.table.handle(session.playerId, m.intent); // gooit meteen bij een ongeldige zet
          send({ t: 'ok' });
          await turn;
        } else throw new RuleError('Onbekend bericht.');
      } catch (e) {
        if (!(e instanceof RuleError)) console.error(e);
        send({ t: 'error', code: 'rule', message: e instanceof RuleError ? e.message : 'Er ging iets mis op de server.' });
      }
    });
  });

  const beat = setInterval(() => wss.clients.forEach((ws) => { if (!ws.alive) return ws.terminate(); ws.alive = false; ws.ping(); }), 30_000);
  wss.on('close', () => clearInterval(beat));
  return wss;
}
