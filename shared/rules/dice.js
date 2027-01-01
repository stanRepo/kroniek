// Dobbelstenen worden altijd door de code gegooid, nooit door de AI.
export function d20(random = Math.random) {
  return Math.floor(random() * 20) + 1;
}

/** @returns {{die:number, mod:number, total:number, dc:number, success:boolean, crit:null|'top'|'flop'}} */
export function check(mod, dc, random = Math.random) {
  const die = d20(random);
  const total = die + mod;
  const crit = die === 20 ? 'top' : die === 1 ? 'flop' : null;
  const success = crit === 'top' || (crit !== 'flop' && total >= dc);
  return { die, mod, total, dc, success, crit };
}
