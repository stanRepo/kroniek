/**
 * Transport: connect({table, onReady, onState, onError, askInvite}) -> {send(intent) -> Promise<boolean>}
 * Deze praat met de gameserver. De server beslist, de client toont.
 */
export function connect({ table, onReady, onState, onError, askInvite }) {
  const key = 'kroniek2:' + table;
  const load = (k) => { try { return JSON.parse(localStorage.getItem(k)) ?? {}; } catch { return {}; } };
  const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* privémodus */ } };
  let me = load(key), code = load('kroniek:code').code, ws, wait = 500, pending = null, ready = false;
  const settle = (ok) => { pending?.(ok); pending = null; };

  function open() {
    ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws`);
    const hello = () => ws.send(JSON.stringify({ t: 'hello', table, code, ...me }));
    ws.onopen = hello;
    ws.onmessage = async (e) => {
      const m = JSON.parse(e.data);
      if (m.t === 'welcome') {
        wait = 500; ready = true; me = { playerId: m.playerId, token: m.token }; save(key, me);
        onError(''); onReady(m.playerId); onState(m.state);
      } else if (m.t === 'state') onState(m.state);
      else if (m.t === 'ok') settle(true);
      else if (m.code === 'invite') { code = await askInvite(m.message); save('kroniek:code', { code }); if (ws.readyState === 1) hello(); }
      else { onError(m.message); settle(false); }
    };
    ws.onclose = () => {
      ready = false; settle(false); onError('Verbinding kwijt. Opnieuw proberen…');
      setTimeout(open, wait); wait = Math.min(wait * 2, 15000);
    };
  }
  open();
  return {
    send(intent) {
      if (!ready) { onError('Nog geen verbinding met de wereld.'); return Promise.resolve(false); }
      settle(false);
      return new Promise((r) => { pending = r; ws.send(JSON.stringify({ t: 'intent', intent })); });
    },
  };
}
