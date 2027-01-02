// De eerste quest is geschreven, niet door de AI bedacht: hij start meteen en leert het spel.
const fx = (e = {}) => ({ hp: 0, gain: [], lose: [], meters: {}, know: [], tie: null, trace: '', place: null, achievement: null, ...e });
const o = (text, e) => ({ text, effects: fx(e) });
const know = (text, source, sure = false) => ({ text, source, sure });
const awake = { achievement: 'Goedemorgen' };

export function firstQuest({ bellen }) {
  return {
    title: 'Niet over de telefoon',
    scenes: [
      { text: `Je schrikt wakker. De kamer met de lamp was een droom. De vraag niet.\n\nHet is 06:40. Je telefoon trilt op de vloer: troepen aan de grens, de minister noemt het een oefening. Dan belt precies degene die jij als eerste zou bellen: ${bellen}.\n\n"Kun je voor acht uur hierheen komen?" Stilte. "Niet over de telefoon."`,
        place: { title: 'Thuis', terrain: 'binnen', time: 'ochtend' },
        options: [
          { label: 'Ik vraag door tot ik weet wat er is', talent: 'opletten', dc: 10,
            success: o('"Iemand die ik ken zit bij de marechaussee," klinkt het zacht. "Die heeft vannacht zijn kinderen opgehaald. Midden in de nacht." Dan wordt er opgehangen.', { ...awake, know: [know('Een marechaussee heeft vannacht zijn eigen kinderen opgehaald', bellen)] }),
            failure: o('"Niet over de telefoon," nog een keer, scherper nu. Aan de andere kant luistert iemand mee, of je verbeeldt het je.', awake) },
          { label: 'Ik pak een tas in alsof ik niet terugkom', talent: 'voorzien', dc: null,
            success: o('Paspoort, contant geld, een trui. Je vindt het overdreven. Je doet het toch.', { ...awake, gain: ['Gepakte tas', '180 euro contant'] }), failure: o('') },
          { label: 'Ik ga meteen, zonder na te denken', talent: 'volhouden', dc: null,
            success: o('Je bent buiten voor je veters vastzitten. Om deze tijd is de straat nog van jou. Bij de pomp op de hoek staan elf auto\'s.', { ...awake, know: [know('Voor zevenen stonden er al elf auto\'s bij de pomp', 'zelf gezien', true)] }), failure: o('') },
        ] },
      { text: 'Onderweg staat een rij voor de supermarkt, een uur voor die opengaat. Niemand praat. Een man die je vaag kent, tilt een krat water van een pallet die er nog niet had mogen staan. Hij ziet dat jij het ziet.',
        place: { title: 'De straat', terrain: 'straat', time: 'ochtend' },
        options: [
          { label: 'Ik til ook een krat op en loop met hem mee', talent: 'ritselen', dc: 11,
            success: o('Hij zegt niets, tot de hoek. "Donderdag staat er weer een pallet," zegt hij dan. "Als er nog een donderdag is."', { gain: ['Krat water'], meters: { voorraad: -1 }, tie: 'smokkel', know: [know('Achter de supermarkt staan pallets onbewaakt', 'zelf gezien', true)] }),
            failure: o('Een medewerkster komt naar buiten en roept jouw kant op. De man is weg. Jij staat daar met je handen om een krat, en iedereen in de rij kijkt.', { trace: 'Iemand is betrapt met een krat water achter de supermarkt', meters: { vertrouwen: -2 } }) },
          { label: 'Ik zeg hardop dat hij dat terug moet zetten', talent: 'dreigen', dc: 13,
            success: o('Hij zet het krat neer. In de rij knikt een oudere vrouw naar je. Ze onthoudt je gezicht, dat zie je.', { meters: { vertrouwen: 2 }, tie: 'buurt' }),
            failure: o('"En anders?" zegt hij. Hij loopt vlak langs je. Zijn schouder raakt je harder dan nodig.', { hp: -1 }) },
          { label: 'Ik kijk de andere kant op', talent: 'sluipen', dc: null,
            success: o('Je hebt niets gezien. Hij knikt, heel even. Je weet niet of dat een bedankje was of een waarschuwing.', { know: [know('De man met het krat weet dat jij hebt gezwegen', 'zelf gezien', true)] }), failure: o('') },
        ] },
      { text: `De deur gaat open voor je aanklopt. Aan de keukentafel heeft vannacht niemand geslapen. Er ligt een envelop, dichtgeplakt, met een adres dat je niet kent.\n\n"Dit moet vandaag weg. Ik kan het niet zelf doen. Vraag me niet wat erin zit, want dan moet ik liegen."`,
        place: { title: 'Aan de keukentafel', terrain: 'binnen', time: 'ochtend' },
        options: [
          { label: 'Ik neem de envelop aan en vraag niets', talent: 'netwerken', dc: null,
            success: o('Een hand op je arm, langer dan normaal. "Dan sta ik bij je in het krijt," hoor je. Je weet niet of je dat wilt.', { gain: ['Dichte envelop'], know: [know('Er staat iemand bij jou in het krijt voor de envelop', 'zelf gehoord', true)] }), failure: o('') },
          { label: 'Ik zeg ja, en maak hem onderweg open', talent: 'liegen', dc: 12,
            success: o('In het portiek houd je hem boven de damp van je koffie. Zes namen. Achter de vierde staat een kruisje. De vijfde ken je.', { gain: ['Envelop met zes namen'], know: [know('De envelop bevat zes namen, waarvan één met een kruisje', 'zelf gelezen', true)] }),
            failure: o('"Je gaat hem openmaken," klinkt het achter je, voor je bij de trap bent. Geen verwijt. Dat is erger.', { gain: ['Dichte envelop'] }) },
          { label: 'Ik weiger tot ik weet waar ik aan begin', talent: 'dreigen', dc: 14,
            success: o('Een lange stilte. Dan: "Er zijn mensen die zich voorbereiden. Niet op een oefening." De envelop blijft liggen, tussen jullie in.', { tie: 'verzet', know: [know('Er is een groep die zich al op de inval voorbereidt', bellen)] }),
            failure: o('"Dan heb ik me in je vergist." De deur gaat zachtjes dicht. Je had liever gehad dat hij sloeg.') },
        ] },
    ],
    endings: {
      clean: o('Als je weer buiten staat, is het half negen en klinkt de stad als altijd. Bijna. Je hebt nog een hele dag. Wat doe je ermee, als je alles kon doen?'),
      price: o('Buiten is het half negen. Er is iets in gang gezet, en jij hebt eraan gezeten. Je hebt nog een hele dag. Wat doe je ermee, als je alles kon doen?'),
      lost: o('Half negen. Het ging allemaal net niet, en mensen zullen dat onthouden. Toch heb je nog een hele dag. Wat doe je ermee, als je alles kon doen?'),
    },
  };
}
