import { withLog, withPlayer } from '../state.js';
export const type = 'sceneDone';
export const reduce = (s, { playerId, success }) => withPlayer(s, playerId, (p) => {
  const at = p.quest.at + 1, scene = p.quest.scenes[at];
  const q = { ...p, quest: { ...p.quest, good: p.quest.good + (success ? 1 : 0), at: scene ? at : p.quest.at } };
  return scene ? withLog({ ...q, place: { ...p.place, ...scene.place } }, [{ kind: 'dm', text: [success ? scene.good : scene.bad, scene.text].filter(Boolean).join('\n\n') }]) : q;
});
