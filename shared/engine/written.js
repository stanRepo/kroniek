// Hulpjes voor quests die met de hand zijn geschreven.
const fx = (e = {}) => ({ hp: 0, gain: [], lose: [], meters: {}, know: [], people: [], scar: null, tie: null, trace: '', place: null, achievement: null, ...e });
export const out = (text, e) => ({ text, effects: fx(e) });
export const know = (text, source, sure = false) => ({ text, source, sure });
export const person = (name, who, status) => ({ name, who, status });
export const never = out('');
