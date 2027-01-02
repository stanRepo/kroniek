import { check } from '../rules/dice.js';
import { TALENTS, bonusOf, levelOf } from '../rules/talents.js';

/**
 * Rekent een keuze of een vrij idee af: gooien, uitkomst kiezen, scène en quest afsluiten.
 * act: {talent, dc, success, failure, talents}
 */
export function settle(s, playerId, act, random, entries) {
  const p = s.players[playerId], out = [...entries];
  let success = true, used = null;
  if (act.talent && act.dc) {
    const bonus = bonusOf(p.talents, act.talent);
    let roll = check(bonus, act.dc, random);
    out.push({ kind: 'worp', text: '', data: { talent: act.talent, ...roll } });
    // Een vaardigheid geeft één nieuwe kans per quest of dag.
    if (!roll.success && levelOf(p.talents[act.talent]) >= 1 && !p.used.includes(act.talent)) {
      used = act.talent;
      roll = check(bonus, act.dc, random);
      out.push({ kind: 'worp', text: TALENTS[used].ability, data: { talent: act.talent, ...roll } });
    }
    success = roll.success;
  }
  const o = success ? act.success : act.failure;
  out.push({ kind: 'dm', text: o.text });
  const events = [{ type: 'outcome', playerId, entries: out, effects: o.effects, talents: act.talents, used }];
  if (!p.quest) return events;

  const { title, scenes, endings } = p.quest;
  if (p.hp + o.effects.hp <= 0) {
    return [...events, { type: 'questEnded', playerId, won: false, text: `${title}: je zakt in elkaar. Iemand sleept je weg. Je leeft nog, net.` }];
  }
  if (p.quest.at < scenes.length - 1) return [...events, { type: 'sceneDone', playerId, success }];
  const good = p.quest.good + (success ? 1 : 0);
  const end = good === scenes.length ? 'clean' : good * 2 >= scenes.length ? 'price' : 'lost';
  return [...events,
    { type: 'outcome', playerId, entries: [{ kind: 'dm', text: endings[end].text }], effects: endings[end].effects, talents: [], used: null },
    { type: 'questEnded', playerId, won: end !== 'lost', text: `${title}: ${{ clean: 'volbracht', price: 'volbracht, tegen een prijs', lost: 'mislukt' }[end]}` }];
}
