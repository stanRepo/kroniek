/** wins: volbrachte quests die nodig zijn in de demo. phase: vanaf welke fase het kan. */
export const TIERS = [
  { name: 'Burger', wins: 0, phase: 0, power: 'Niemand let op je. Je kunt niet gevolgd worden.' },
  { name: 'Bekende', wins: 2, phase: 0, power: 'De buurt gelooft wat je zegt. Je bent niet meer anoniem.' },
  { name: 'Leider', wins: 5, phase: 2, power: 'Mensen doen wat je vraagt. Je wordt in de gaten gehouden.' },
  { name: 'Machthebber', wins: 9, phase: 3, power: 'Jouw regels gelden voor iedereen. Je geheimen zijn niet veilig.' },
  { name: 'Hoofdrolspeler', wins: 14, phase: 3, power: 'Je stuurt de oorlog. Alles wat je doet, staat in het nieuws.' },
];
/** Trede die nu wordt aangeboden, of null. Na een weigering pas weer na twee nieuwe overwinningen. */
export function offerFor(p, phase) {
  const next = p.tier + 1, t = TIERS[next];
  return t && p.wins >= t.wins && phase >= t.phase && p.wins >= (p.declinedAt ?? -2) + 2 ? next : null;
}
