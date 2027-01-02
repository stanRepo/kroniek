/**
 * De code bewaakt de spanning, niet de AI. Na de inval breekt er minstens elke tweede quest iets.
 * sinceScar telt de quests sinds het laatste litteken.
 */
const BREAKS = [
  'Iemand uit MENSEN sterft of verdwijnt waar de speler bij is. Niet buiten beeld, niet als bericht.',
  'Een onmogelijke keuze: twee mensen die ertoe doen, en hij kan er maar één helpen. Beiden weten het.',
  'De speler wordt gedwongen zelf iets te doen wat hij nooit zou doen, of toe te kijken terwijl het gebeurt.',
  'Iets wat de speler eerder koos, heeft iemand het leven gekost. Hij staat er nu tegenover: een lichaam, een ouder, een kind.',
  'Iemand die hij vertrouwt, levert hem uit. Hij ontdekt het te laat, en iemand anders betaalt ervoor.',
];
export function beatFor(p, phase) {
  if (phase === 0) return { scar: false, text: 'Het is nog vrede, maar die scheurt. Laat in deze quest iets echt misgaan: een vechtpartij om benzine, een man die zijn gezin in de auto dwingt, een agent die zijn pet op de stoep legt en wegloopt. Iemand raakt gewond of wordt achtergelaten. De speler had kunnen ingrijpen.' };
  if ((p.sinceScar ?? 1) >= 1) return { scar: true, text: `DIT IS EEN BREUK. ${BREAKS[((p.scars ?? []).length + p.wins) % BREAKS.length]} Bouw er vanaf de eerste scène naartoe, laat het in scène 3 gebeuren en laat scène 4 de onmiddellijke nasleep zijn.` };
  return { scar: false, text: 'Naschok. Het vorige litteken komt terug op het slechtste moment, midden in direct gevaar. Er is geen rust. Aan het einde is duidelijk dat het erger wordt, en voor wie.' };
}
