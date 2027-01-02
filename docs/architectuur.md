# Architectuur

## De weg van een keuze

1. De client stuurt een intentie, zoals `{type:'choose', at:0, option:1}` of `{type:'act', text:'Ik koop verband'}`.
2. `decide()` keurt hem goed of af en geeft events terug. `apply()` rekent de nieuwe toestand uit.
3. Een vaste keuze is meteen klaar: `settle()` gooit en kiest de uitkomst die al in het questpakket zat.
4. Een vrij idee of een nieuwe quest zet `pending` op de speler. `answer()` vraagt de AI en `reply.js` houdt alleen over wat mag.
   Het interview (`origin`) en de inval (`invasion`) zijn ook zulke vragen. Ze kosten niets, verlopen niet en vallen bij een fout terug op `first-quest.js` en `invasion.js`.
5. De AI levert vooraf de tekst voor slagen en voor falen. De code gooit daarna. Eén AI-vraag per punt.

Een vraag die blijft hangen verloopt na vijf en een halve minuut. Een laat antwoord verandert dan niets meer.

## Kennis per speler

`view(state, playerId)` bepaalt wat een speler te zien krijgt. De server stuurt nooit iets anders. Uitkomsten van opties, meters waar je niet bij hoort en gegevens van anderen zitten er niet in. Een nieuw veld dat geheim is, hoort dus niet in `view()`.

## Twee plekken waar het draait

| | Gameserver | Testsite op claude.ai |
|---|---|---|
| Verbinding | WebSocket op `/ws` | Gedeelde database van de pagina |
| Wie beslist | De server | De browser van de speler, onder een korte lock |
| Verteller | Claude API met jouw sleutel | Claude via het account van de speler |
| Geheimen | Echt geheim | Wie de database uitleest, ziet alles |

De testsite bestaat uit de inhoud van `client/` met `shared/` ernaast. Hij werkt niet vanzelf bij na een merge.

## Werelden

Een naam achter het adres opent een eigen wereld: `/#mijn-wereld`.

## Opslag

`server/storage/files.js` bewaart elke wereld als JSON-bestand. Op een gratis host verdwijnen bestanden bij een herstart. Een blijvende opslag staat in de backlog en heeft drie functies nodig: `load`, `save` en `flush`.

De server draait als één proces. Meer processen vragen eerst om gedeelde opslag en gedeelde updates.
