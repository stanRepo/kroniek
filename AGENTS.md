# Werken aan Kroniek

Voor elke AI-client en elke mens. Meerdere clients werken tegelijk aan deze repo. Houd je aan deze volgorde, dan zit je elkaar niet in de weg.

## Zo pak je een issue op

1. `npm run work status` toont welke gebieden vrij zijn en welke issues open staan.
2. `npm run work claim <nr> <gebied> --agent <jouw naam>` zet het issue vast en maakt een eigen werkmap in `.worktrees/issue-<nr>`. Het gebied staat in het issue.
3. Werk alleen in die werkmap. Niet in de hoofdmap, en nooit rechtstreeks op `main`.
4. Commit klein. Heb je een bestand uit een ander gebied nodig: `npm run work extend <gebied>`.
5. `npm run work finish` haalt `main` binnen, controleert je gebied, draait de tests, pusht en opent een pull request. Merge die met squash zodra de controles groen zijn, als dat niet vanzelf gebeurt.
6. Stop je ermee? `npm run work release <nr>`. Je branch blijft op GitHub staan, de gebieden komen vrij.

Wordt je claim geweigerd, kies dan een ander issue. Omzeil een slot niet, en geef alleen je eigen issue vrij. Lijkt een slot verlaten, vraag het aan de eigenaar van de repo.

Pas `areas.json` mee aan als je een map toevoegt die nergens bij hoort.

## Opbouw

- `shared/` is de spelkern. Pure functies die in Node én in de browser draaien. Geen Node-modules, geen netwerk, geen klok: die krijg je mee als argument.
- `server/` bewaart de werelden en is de enige die de toestand wijzigt.
- `client/` toont de toestand. Gewone ES-modules, geen buildstap.
- `docs/gameplay.md` bepaalt hoe het spel werkt. Lees dit voordat je spelregels wijzigt. Staat iets onder "Nog te bepalen", kies dan niet zelf.
- `docs/architectuur.md` legt de stroom van een zet uit.

## Regels die het spel heel houden

- De AI stelt voor, de code beslist. Dobbelstenen, levenspunten en limieten zitten in `shared/`. Alles uit een DM-antwoord gaat door `shared/dm/reply.js`.
- Toestand verandert alleen via events. Nieuw event: eigen bestand in `shared/engine/events/` en één regel in `index.js`. Zelfde voor intenties.
- Oude opgeslagen werelden moeten blijven laden. Een nieuw veld krijgt een standaardwaarde bij het lezen.
- Wat een speler niet mag weten, gaat niet door `view()` in `shared/engine/state.js`.
- Tekst van spelers en van de AI is nooit HTML. Gebruik `el()` uit `client/ui/dom.js`.
- Houd het contract van `client/transports/` gelijk in beide bestanden.
- Nieuw gedrag in `shared/` of `server/` krijgt een test naast de code (`*.test.js`).
- Geen dependency toevoegen zonder dat het issue erom vraagt.
- Geen sleutels in de repo. Ze staan in `.env` of bij de host.

## Draaien

`npm install`, dan `npm run dev` en `npm test`. Zonder `ANTHROPIC_API_KEY` speelt een vaste proefverteller mee. Draaien er meer servers tegelijk, geef elk een eigen `PORT`.

Interface en documentatie zijn Nederlands, namen in de code Engels.
