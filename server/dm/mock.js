/** Vaste verteller zonder API-sleutel: voor tests en bouwen zonder kosten. */
export function mockDm() {
  const out = (text, effects = {}) => ({ text: `[proef] ${text}`, effects });
  const option = (label, talent, dc) => ({ label, talent, dc, success: out('Het lukt.', { know: [{ text: `Dit werkte: ${label}`, source: 'zelf gezien', sure: true }] }), failure: out('Het gaat mis.', { hp: -1, trace: 'Iemand rende weg bij het station' }) });
  const scene = (text, terrain, time) => ({ text: `[proef] ${text}`, place: { title: text, terrain, time }, options: [option('Ik lieg', 'liegen', 12), option('Ik wacht', 'volhouden', null), option('Ik sluip weg', 'sluipen', 14)] });
  const scar = { scar: { text: '[proef] Je schrikt van deuren', weak: 'liegen', strong: 'opletten' } };
  const quest = (title) => ({ title, scenes: [scene('Het station', 'straat', 'schemer'), scene('De kade', 'water', 'nacht'), scene('De kelder', 'schuilplaats', 'nacht'), scene('Het bos', 'bos', 'ochtend')], endings: { clean: out('Alles klopt.', scar), price: out('Bijna alles klopt.', scar), lost: out('Niets klopt.', scar) } });
  return async (_system, _prompt, kind) => JSON.stringify({
    quest: () => quest('Proefquest'),
    invasion: () => quest('Proefinval'),
    origin: () => ({ people: [['Daan', 'broer'], ['Els', 'buurvrouw'], ['Karim', 'collega']].map(([name, who]) => ({ name, who, status: 'veilig' })), story: { line: 'GEHEIME DRAAD', test: 'GEHEIME PROEF' }, quest: quest('Proefstart') }),
    act: () => ({ talents: ['voorzien', 'opletten', 'ritselen'], talent: 'voorzien', dc: 8, success: out('Je doet het, en het werkt.', { gain: ['Blik bonen'] }), failure: out('Je doet het, en iemand ziet je.'), place: { title: 'De winkel', terrain: 'straat', time: 'dag' } }),
  }[kind]());
}
