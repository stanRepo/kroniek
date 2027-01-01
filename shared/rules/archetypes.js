export const STATS = { kracht: 'Kracht', behendigheid: 'Behendigheid', verstand: 'Verstand', charme: 'Charme' };

export const ARCHETYPES = {
  grenswachter: { name: 'Grenswachter', blurb: 'Staat vooraan en geeft niet mee.', hp: 14, stats: { kracht: 3, behendigheid: 1, verstand: 0, charme: 0 }, items: ['Gedeukt schild', 'Kort zwaard'] },
  sluiper: { name: 'Sluiper', blurb: 'Is al binnen voor iemand de deur ziet.', hp: 10, stats: { kracht: 0, behendigheid: 3, verstand: 1, charme: 0 }, items: ['Lopers', 'Twee werpmessen'] },
  runenlezer: { name: 'Runenlezer', blurb: 'Leest wat stenen liever verzwijgen.', hp: 9, stats: { kracht: -1, behendigheid: 0, verstand: 3, charme: 2 }, items: ['Krijtbuidel', 'Notitieboek met ezelsoren'] },
  zanger: { name: 'Zanger', blurb: 'Praat iedereen erin, en soms eruit.', hp: 10, stats: { kracht: 0, behendigheid: 1, verstand: 0, charme: 3 }, items: ['Luit met vijf snaren', 'Vals zegel'] },
};
