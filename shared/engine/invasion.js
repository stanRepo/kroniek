// De nacht van de inval. Geschreven, zodat de oorlog voor iedereen even hard binnenkomt.
import { know, never, out, person } from './written.js';

export function invasionQuest({ bellen }) {
  const friend = (status) => person(bellen, 'belde jij altijd als eerste', status);
  return {
    title: '04:12',
    scenes: [
      { text: 'Je wordt niet wakker van de klap, maar van de stilte erna. Dan komt de tweede. De ruit ligt op je bed.\n\nAan de overkant ontbreekt een huis. Niet beschadigd. Weg. Uit het puin komt een vrouwenstem die hardop telt, om wakker te blijven. Ze is bij negentien.',
        place: { title: 'Jouw straat', terrain: 'straat', time: 'nacht' },
        options: [
          { label: 'Ik graaf met mijn blote handen', talent: 'volhouden', dc: 10,
            success: out('Een hand. Een arm. Dan een vrouw van een jaar of twintig in een voetbalshirt, grijs van het stof. "Mijn moeder sliep achter," zegt Yara. Jullie kijken allebei. Achter is er niet meer.', { people: [person('Yara', 'overbuurvrouw, door jou uit het puin gehaald', 'gewond')], know: [know('Yara heeft in één nacht haar moeder en haar huis verloren', 'zelf gezien', true)] }),
            failure: out('Je graaft tot je je vingers niet meer voelt. Vijfendertig. Zesendertig. Bij eenenveertig houdt ze op. Je blijft graven. Pas als het licht wordt, pakt iemand je bij je schouders.', { hp: -1, people: [person('De vrouw die telde', 'overbuurvrouw, je kwam bij eenenveertig te laat', 'dood')] }) },
          { label: 'Ik schreeuw de hele straat wakker', talent: 'leiden', dc: 11,
            success: out('Acht mensen in nachtkleding, een rij van handen. Ze komt eruit bij tweeënvijftig. Ze heet Yara. De man naast je, die je al jaren groet, gaat op de stoep zitten en staat niet meer op. Zijn hart.', { tie: 'buurt', people: [person('Yara', 'overbuurvrouw, door de straat gered', 'gewond'), person('Meneer Kramer', 'buurman, hielp graven', 'dood')] }),
            failure: out('Gordijnen bewegen. Er gaat geen deur open. Je staat midden op straat te schreeuwen en iedereen hoort het. Achter je houdt het tellen op.', { meters: { vertrouwen: -2 }, people: [person('De vrouw die telde', 'overbuurvrouw, niemand hielp je', 'dood')] }) },
          { label: 'Ik pak mijn spullen en loop weg', talent: 'sluipen', dc: null,
            success: out('"Hé," roept de stem. "Hé, jij daar. Ik zie je." Je loopt door. Ze telt niet meer. Ze roept wat je aanhebt, zodat iemand je kan vinden. Dat hoor je nog twee straten lang.', { gain: ['Rugzak'], people: [person('De vrouw die telde', 'overbuurvrouw, jij liep weg', 'vermist')], trace: 'Iemand liep weg bij een vrouw onder het puin, terwijl ze om hulp riep' }), failure: never },
        ] },
      { good: 'Je handen trillen nog als je telefoon gaat.', bad: 'Je hoort haar nog tellen als je telefoon gaat.',
        text: `${bellen}. Eén streepje bereik. "Ik zit vast. Onder het viaduct bij het station. Ze schieten op alles wat rijdt. Kom alsjeblieft." Dan niets meer.\n\nOp de weg ernaartoe staat een busje met draaiende ruitenwissers. De bestuurder hangt in zijn gordel. Achterin zitten twee kinderen, ongedeerd, heel stil. Verderop staat een pantserwagen. De loop draait jullie kant op.`,
        place: { title: 'De stationsweg', terrain: 'straat', time: 'ochtend' },
        options: [
          { label: 'Ik haal de kinderen eruit', talent: 'volhouden', dc: 12,
            success: out('Je trekt ze over de stoelen heen naar buiten en duwt ze een portiek in. Het busje krijgt achter je een klap en brandt. Het oudste kind houdt je mouw vast. "Papa slaapt," zegt hij. Een vrouw in het portiek neemt ze van je over. Hij laat je mouw niet los.', { people: [person('Sem en Noor', 'kinderen uit het busje, door jou eruit gehaald', 'veilig')], achievement: 'Omgekeerde wereld' }),
            failure: out('Je bent er bijna. De eerste schoten slaan in het asfalt en je ligt plat, met je handen over je hoofd. Als je opkijkt, tilt een soldaat de kinderen uit het busje. Hij is voorzichtig met ze. Dat maakt het niet beter. Ze worden weggereden.', { hp: -2, people: [person('De twee uit het busje', 'kinderen, meegenomen door soldaten', 'vermist')] }) },
          { label: 'Ik duw de bestuurder opzij en rijd', talent: 'ritselen', dc: 13,
            success: out('Zijn hand ligt op de versnelling. Je moet hem optillen om te kunnen schakelen. De achterruit springt, niemand gilt. Je zet de kinderen af bij een kerk waar licht brandt. Het stuur blijft plakken aan je handen.', { gain: ['Sleutels van een wit busje'], people: [person('Sem en Noor', 'kinderen uit het busje, door jou bij de kerk gebracht', 'veilig')] }),
            failure: out('De motor slaat af. Een salvo. Je rolt eruit en rent. Pas in het portiek besef je dat je alleen rent. Als je terugkijkt, tillen soldaten de kinderen uit de bus. Het jongste kind kijkt jou aan.', { hp: -2, people: [person('De twee uit het busje', 'kinderen, door jou achtergelaten', 'vermist')] }) },
          { label: 'Ik ga eromheen. Ik word gebeld.', talent: 'sluipen', dc: null,
            success: out('Je telt de portieken, niet de stemmen. Achter je hoor je een autoportier. Je weet niet wie het opendoet. Je hebt besloten dat je dat niet hoeft te weten.', { people: [person('De twee uit het busje', 'kinderen, jij liep eromheen', 'vermist')] }), failure: never },
        ] },
      { good: 'Je haalt het viaduct.', bad: 'Je haalt het viaduct, kruipend over het laatste stuk.',
        text: `Daar ligt ${bellen}, met een been onder een stuk beton, bleek en klaarwakker. Een meter verder ligt een soldaat van de andere kant, negentien misschien, een hand op zijn buik. Zijn geweer ligt tussen hen in. "Please," zegt hij. Steeds hetzelfde woord.\n\nEr loopt benzine over de weg, en er brandt iets. Je hebt tijd voor één van de twee. Ze weten het allebei.`,
        place: { title: 'Onder het viaduct', terrain: 'schuilplaats', time: 'ochtend' },
        options: [
          { label: 'Ik haal degene die mij belde', talent: 'volhouden', dc: 11,
            success: out('Het been komt los met een geluid dat je je leven lang zult herkennen. Je sleept, je kijkt niet om. Achter je houdt het woord op, en dan komt de hitte. Jullie liggen in een greppel. "Je kwam," hoor je. "Je kwam echt."', { people: [friend('gewond'), person('De jongen die please zei', 'soldaat, jij liet hem liggen', 'dood')], achievement: 'Waar ben je' }),
            failure: out('Het beton geeft niet mee. Een hand duwt jou weg. "Ga." Dan is er alleen licht. Als je weer hoort, ligt er niemand meer onder het viaduct. Geen lichaam, geen schoen. Iemand zegt dat ze gewonden hebben meegenomen. Iemand anders zegt van niet.', { hp: -2, people: [friend('vermist')] }) },
          { label: 'Ik pak het geweer en dwing hulp af', talent: 'dreigen', dc: 13,
            success: out('Twee mannen komen uit hun dekking omdat jij ze in het gezicht richt. Samen krijgen ze het beton omhoog. Jullie halen het. De soldaat niet. Een van de mannen spuugt voor je voeten: zijn broer lag ook nog ergens. Hij had geen geweer.', { gain: ['Geweer met zes patronen'], people: [friend('gewond'), person('De jongen die please zei', 'soldaat', 'dood')], meters: { vertrouwen: -2 }, trace: 'Iemand hield mensen onder schot onder het viaduct' }),
            failure: out('De soldaat heeft je enkel vast. Hij is sterker dan je dacht, of jij zwakker. Het geweer gaat af. Hij kijkt verbaasd. Dan het vuur, en je rent, en als je omkijkt is er geen viaduct meer om naar terug te gaan.', { hp: -1, people: [person('De jongen die please zei', 'soldaat, het geweer ging af in jouw handen', 'dood'), friend('vermist')] }) },
          { label: 'Ik trek de soldaat weg, hij ligt los', talent: 'verzorgen', dc: 11,
            success: out(`Hij weegt bijna niets. Je hebt hem in de greppel voor je beseft wat je hebt gekozen. Hij heet Ilja. Hij blijft je hand vasthouden. Aan de andere kant van het vuur roept ${bellen} jouw naam, één keer, als een vraag.`, { people: [person('Ilja', 'soldaat van negentien, door jou gered', 'gewond'), friend('vermist')], know: [know('Ilja zegt dat zijn eenheid geen bevel had om op auto\'s te schieten', 'Ilja, soldaat')] }),
            failure: out('Hij sterft terwijl je hem sleept. Je merkt het pas in de greppel. Je hebt een dode gered. Achter je stort het wegdek in.', { people: [person('De jongen die please zei', 'soldaat, stierf in jouw armen', 'dood'), friend('vermist')] }) },
        ] },
      { good: 'Je leeft nog als de avond komt.', bad: 'Je weet niet meer hoe je hier bent gekomen.',
        text: 'Ze hebben zestig mensen in een gymzaal gezet. Er is vanmiddag op een patrouille geschoten, en een officier met een leesbril vraagt in keurig Nederlands wie daar meer van weet. Hij loopt de rij langs. Bij jou blijft hij staan.\n\n"U heeft stof aan uw kleren. U was buiten. Wijs iemand aan, dan gaan de anderen naar huis." Naast je staat een man met een verbonden hand. Hij begint heel zacht te bidden.',
        place: { title: 'De gymzaal', terrain: 'binnen', time: 'schemer' },
        options: [
          { label: 'Ik zeg niets en blijf hem aankijken', talent: 'volhouden', dc: 12,
            success: out('Hij wacht een volle minuut. Dan zet hij zijn bril af. "Ik onthoud u," zegt hij. Hij loopt door en kiest zelf. Het is een lerares, twee plaatsen verder. Ze geeft haar sleutels aan een kind voor ze meegaat.', { people: [person('De officier met de leesbril', 'kent jouw gezicht', 'vijand')], know: [know('De officier met de leesbril heeft gezegd dat hij jou onthoudt', 'zelf gehoord', true)] }),
            failure: out('De kolf raakt je kaak voor je hem ziet aankomen. Vanaf de vloer zie je schoenen. Twee paar laarzen, en tussen ze in een paar gympen dat over de grond sleept. Dan een deur. Dan één knal, buiten.', { hp: -3, people: [person('De man met de verbonden hand', 'meegenomen uit de gymzaal, naast jou', 'dood')] }) },
          { label: 'Ik wijs de man naast me aan', talent: 'liegen', dc: null,
            success: out('Je hand gaat omhoog. Het is zo licht, een hand. De man kijkt je niet boos aan. Hij knikt, alsof hij het begrijpt, en dat is het ergste. Eén knal, buiten. "Dank u," zegt de officier. De anderen gaan naar huis. Niemand loopt naast je.', { people: [person('De man met de verbonden hand', 'jij wees hem aan', 'dood')], meters: { vertrouwen: -3, grip: 2 }, trace: 'In de gymzaal heeft iemand een man aangewezen, en die man leeft niet meer' }), failure: never },
          { label: 'Ik stap naar voren: ik was het', talent: 'leiden', dc: 13,
            success: out('Het wordt zo stil dat je de tl-buizen hoort. Hij kijkt naar je handen. "Nee," zegt hij. "U niet. Maar dit onthoud ik." Achter je stapt een tweede naar voren. Dan een derde. Die avond gaat iedereen naar huis. De dag erna staat er een patrouille in elke straat waar iemand naar voren stapte.', { tie: 'verzet', meters: { verzet: 3, grip: 2 }, people: [person('De officier met de leesbril', 'kent jouw gezicht', 'vijand')] }),
            failure: out('Hij gelooft je. Ze nemen je mee naar het kleedhok. Je weet later niet hoe lang het heeft geduurd, alleen dat er een jas aan haakje negen hing en dat je de knopen hebt geteld. Ze laten je gaan. Dat is geen genade, zegt hij. Dat is een boodschap.', { hp: -4, people: [person('De officier met de leesbril', 'kent jouw gezicht', 'vijand')] }) },
        ] },
    ],
    endings: {
      clean: out('Je bent thuis, of wat daarvan over is. Je leeft. Je zit op de grond met je schoenen nog aan, en in je hoofd loopt de lijst van wie niet. De zenders zijn uitgevallen. Er is geen regering meer, zegt iemand op straat. Het dringt niet door.', { scar: { text: 'Je telt hardop als het stil wordt', weak: 'sluipen', strong: 'volhouden' }, achievement: 'Nog hier' }),
      price: out('Je bent thuis, of wat daarvan over is. Je wast je handen. Je wast ze nog eens. Er is geen regering meer, zegt iemand op straat, en je denkt alleen: ze bleef roepen. Ze bleven allemaal roepen. Je slaapt niet.', { scar: { text: 'Je hoort stemmen onder elk geluid', weak: 'opletten', strong: 'dreigen' }, achievement: 'Nog hier' }),
      lost: out('Je bent thuis, of wat daarvan over is. Overal waar je vandaag kwam, was je te laat. Er is geen regering meer, zegt iemand op straat. Je kijkt naar je telefoon tot het scherm zwart wordt en je alleen jezelf nog ziet.', { scar: { text: 'Je verstijft als iemand je naam roept', weak: 'leiden', strong: 'opletten' }, achievement: 'Nog hier' }),
    },
  };
}
