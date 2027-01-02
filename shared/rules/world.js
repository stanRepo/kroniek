export const PHASES = ['De laatste dag', 'De inval', 'De bezetting', 'De strijd om macht', 'De nieuwe orde'];
export const METERS = {
  grip: { name: 'Grip van de bezetter', tie: 'bezetter' },
  verzet: { name: 'Kracht van het verzet', tie: 'verzet' },
  voorraad: { name: 'Voorraden in de stad', tie: 'smokkel' },
  vertrouwen: { name: 'Onderling vertrouwen', tie: 'buurt' },
};
export const TIES = { bezetter: 'de bezetter', verzet: 'het verzet', smokkel: 'de smokkelaars', buurt: 'de buurt' };

const NEWS = [
  ['Troepen aan de grens. De minister noemt het een oefening.'],
  ['De regering is gevallen. Op alle zenders draait dezelfde mededeling.', 'Bruggen zijn afgesloten. Niemand weet door wie.', 'Het mobiele netwerk ligt eruit. Mensen schrijven namen op de muur van het station.'],
  ['Wie na acht uur buiten is, wordt aangehouden.', 'Er hangen nieuwe lijsten bij het stadhuis. Sommige namen zijn doorgestreept.', 'De bakker opent om zes uur. Om tien over zes is alles op.', 'Vannacht zijn in drie straten mensen opgehaald.'],
  ['Twee facties eisen allebei het stadhuis op.', 'Een hoge officier is verdwenen. Beide kanten zeggen dat hij bij de ander zit.', 'Op de radio klinkt een stem die niemand kent, met een boodschap die iedereen herhaalt.', 'Er circuleert een lijst. Iedereen kent iemand die erop staat.'],
  ['Het nieuwe bestuur belooft rust. De kazerne draait overuren.', 'Er komt een tribunaal. Nog niemand weet wie er terechtstaat.', 'In de oude wijk brandt weer licht. Aan de overkant niet.', 'Straatnamen worden vervangen. Mensen blijven de oude gebruiken.'],
];
const OMENS = ['', 'Het schieten houdt op. Voertuigen met luidsprekers rijden de stad in.', 'Soldaten verbranden papieren achter het stadhuis.', 'Voor het eerst hangt overal dezelfde vlag.', 'In de straten staan weer groepjes die zwijgen als je langsloopt.'];

const clamp = (v) => Math.max(0, Math.min(100, v));
export const moveMeters = (meters, change) => Object.fromEntries(Object.entries(meters).map(([k, v]) => [k, clamp(v + (change[k] ?? 0))]));

function shouldShift(w, topTier) {
  const { grip, verzet } = w.meters, day = w.day + 1;
  if (w.phase === 1) return day >= 2;
  if (w.phase === 2) return day >= 6 && (Math.abs(grip - verzet) >= 25 || day >= 10);
  if (w.phase === 3) return topTier >= 3 || grip >= 85 || verzet >= 85;
  if (w.phase === 4) return grip >= 50 && verzet >= 50;
  return false;
}

/** Rekent uit wat de volgende dag brengt. Een fase slaat pas om een dag nadat er tekenen waren. */
export function nextDay(w, topTier) {
  let { phase, omen } = w;
  const day = w.day + 1, news = [];
  if (phase === 0) { phase = 1; news.push('04:12. Sirenes, en daarna geen sirenes meer. De inval is begonnen.'); }
  else if (omen) { phase = phase === 4 ? 3 : phase + 1; omen = false; news.push(`Niets is meer hetzelfde: ${PHASES[phase].toLowerCase()} is begonnen.`); }
  else if (shouldShift(w, topTier)) { omen = true; news.push(OMENS[phase]); }
  news.push(NEWS[phase][(day - 1) % NEWS[phase].length]);
  const drift = [{}, { grip: 8, voorraad: -6, vertrouwen: -3 }, { grip: 2, voorraad: -3 }, { verzet: 2, vertrouwen: -2 }, { voorraad: 3 }][phase];
  return { day, phase, omen, news, meters: moveMeters(w.meters, drift) };
}
