import { addDossier, withLog, withPlayer } from '../state.js';
export const type = 'knowledgeShared';
export const reduce = (s, { to, by, text }) =>
  withPlayer(s, to, (p) => withLog(addDossier(p, [{ text, source: `van ${by} gehoord`, sure: false }], s.day), [{ kind: 'systeem', text: `${by} vertelt je iets. Het staat in je dossier.` }]));
