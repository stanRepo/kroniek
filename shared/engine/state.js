/**
 * De toestand van een tafel. Puur JSON: dezelfde vorm in het geheugen, op schijf,
 * over de socket en op de testsite.
 * @typedef {{id:string,name:string,archetype:string,hp:number,maxHp:number,stats:Record<string,number>,items:string[]}} Player
 * @typedef {{id:string,kind:string,name:string,text:string,by:string}} Canon
 * @typedef {{id:string,kind:'dm'|'actie'|'worp'|'wereld'|'systeem',by?:string,text:string,data?:object}} LogEntry
 * @typedef {{v:1,seq:number,table:string,scene:{title:string,terrain:string,time:string},players:Record<string,Player>,canon:Canon[],log:LogEntry[],suggestions:string[],turn:null|{id:string,playerId:string,text:string,since:number}}} State
 */
export const TERRAINS = ['bos', 'berg', 'stad', 'grot', 'water'];
export const TIMES = ['ochtend', 'dag', 'schemer', 'nacht'];
export const CANON_KINDS = { plek: 'Plek', figuur: 'Figuur', legende: 'Legende', gevaar: 'Gevaar' };
export const LIMITS = { log: 80, canon: 150, players: 8, action: 500, canonText: 400, name: 40, narration: 1800, turnMs: 120_000 };

/** @returns {State} */
export function newState(table) {
  return {
    v: 1, seq: 0, table,
    scene: { title: 'De veerpont bij Doornwater', terrain: 'water', time: 'schemer' },
    players: {}, turn: null,
    canon: [
      { id: 'c0', kind: 'plek', name: 'Doornwater', text: 'Een brede, trage rivier. Niemand in het dorp wil zeggen wat er onder de pont zwemt.', by: 'Dungeonmaster' },
      { id: 'c1', kind: 'figuur', name: 'Veervrouw Ilse', text: 'Vraagt geen geld voor de overtocht, maar een geheim.', by: 'Dungeonmaster' },
    ],
    log: [{ id: 'l0', kind: 'dm', text: 'Het touw van de veerpont kraakt. Aan de overkant gaat in het dorp één voor één het licht uit, tot er nog een enkel raam brandt. Veervrouw Ilse houdt haar hand op, maar niet voor munten. "Een geheim per persoon," zegt ze. "En snel. Vanavond wil ik niet op het water zijn als het donker is."' }],
    suggestions: ['Ik vertel Ilse een geheim', 'Ik vraag wat er in het water zit', 'Ik bekijk dat ene verlichte raam'],
  };
}

export class RuleError extends Error {}

export function clean(value, max) {
  return String(value ?? '').replace(/[\u0000-\u001f\u007f]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);
}

/** Voegt een logregel toe met een uniek, oplopend id. */
export function log(state, entry) {
  const seq = state.seq + 1;
  return { ...state, seq, log: [...state.log, { id: 'l' + seq, ...entry }].slice(-LIMITS.log) };
}
