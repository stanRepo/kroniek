/** Vaste talenten. De AI kiest eruit, maar verzint er geen bij. */
export const TALENTS = {
  verzorgen: { name: 'Verzorger', ability: 'Wond stelpen' },
  techniek: { name: 'Technicus', ability: 'Radio onderscheppen' },
  voorzien: { name: 'Voorzienig', ability: 'Verstopplek' },
  netwerken: { name: 'Netwerker', ability: 'Nog een gunst' },
  liegen: { name: 'Leugenaar', ability: 'Strak gezicht' },
  sluipen: { name: 'Schim', ability: 'Ongezien' },
  vechten: { name: 'Vechter', ability: 'Eerste klap' },
  leiden: { name: 'Aanvoerder', ability: 'Volg mij' },
  opletten: { name: 'Opmerker', ability: 'Iets klopt niet' },
  ritselen: { name: 'Ritselaar', ability: 'Onder de toonbank' },
  volhouden: { name: 'Volhouder', ability: 'Nog één keer' },
  dreigen: { name: 'Harde hand', ability: 'Laatste waarschuwing' },
};
const STEPS = [3, 7, 12, 18];
export const isTalent = (t) => typeof t === 'string' && Object.hasOwn(TALENTS, t);
export const levelOf = (points = 0) => STEPS.filter((s) => points >= s).length;
export const nextStep = (points = 0) => STEPS.find((s) => points < s) ?? null;
/** Elk niveau telt voor 2 bij een worp. Een litteken maakt één talent 2 zwakker en één 2 sterker. */
export const bonusOf = (p, t) => levelOf(p.talents[t]) * 2
  + (p.scars ?? []).reduce((n, s) => n + (s.strong === t ? 2 : 0) - (s.weak === t ? 2 : 0), 0);
