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
  ['De minister die het een oefening noemde, neemt niet meer op. Niemand van de regering neemt nog op.', 'Het ziekenhuis neemt alleen nog mensen op die kunnen lopen.', 'De brug is opgeblazen terwijl er mensen overheen liepen. Beide kanten wijzen naar elkaar.'],
  ['Aan de lantaarns bij het stadhuis hangen drie mensen met een bord om hun nek. Op het bord staat: geholpen.', 'Vannacht zijn in drie straten mensen opgehaald. Op de stoepen staan hun schoenen nog.', 'Wie na acht uur buiten is, wordt zonder waarschuwing beschoten.', 'Mannen tussen achttien en zestig moeten zich melden voor werk. Van de eerste groep is niemand teruggekomen.'],
  ['Twee facties vechten om het stadhuis. De straat ertussen is bewoond.', 'Bij de sluis is een graf gevonden. Mensen staan in de rij om te kijken of ze een jas herkennen.', 'Op de radio leest een stem namen voor. Niemand weet of het doden zijn of de volgenden.', 'Het voedseldepot is in brand gestoken. Mensen lopen het vuur in voor meel.'],
  ['Er komt een tribunaal. De rechters zijn vorige week benoemd, de vonnissen ook.', 'Ouders krijgen een brief als hun kind is overleden. Er komen ook brieven bij mensen zonder kinderen.', 'Straatnamen worden vervangen. Mensen die de oude zeggen, verdwijnen.', 'De eerste trein rijdt weer. Aan de andere kant van de grens stapt niemand uit.'],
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
