# Architectuur

## De weg van een zet

1. De client stuurt een intentie, zoals `{type:'act', text:'Ik klim op het dak'}`.
2. `decide()` keurt hem goed of af en geeft events terug.
3. `apply()` rekent met die events de nieuwe toestand uit. Iedereen aan tafel krijgt die toestand.
4. `playTurn()` vraagt de dungeonmaster om een reactie. Die vertelt, of vraagt om een worp.
5. Bij een worp gooit de code. Daarna vertelt de dungeonmaster de uitkomst.
6. `reply.js` haalt uit het antwoord alleen wat mag, en maakt er events van.

Een beurt die blijft hangen verloopt na twee minuten. Een laat antwoord verandert dan niets meer.

## Twee plekken waar het draait

| | Gameserver | Testsite op claude.ai |
|---|---|---|
| Verbinding | WebSocket op `/ws` | Gedeelde database van de pagina |
| Wie beslist | De server | De browser van wie aan zet is, onder een lock |
| Dungeonmaster | Claude API met jouw sleutel | Claude via het account van de speler |
| Bedoeld voor | Het echte spel | Snel proberen |

`client/transports/` verbergt het verschil. Op de testsite zijn spelers niet tegen elkaar beschermd, dus gebruik die niet voor een open publiek.

De testsite bestaat uit de inhoud van `client/` met `shared/` ernaast. Hij werkt niet vanzelf bij na een merge.

## Tafels

Elke tafel is een eigen wereld. Een naam achter het adres opent hem: `/#mijn-tafel`.

## Opslag

`server/storage/files.js` bewaart elke tafel als JSON-bestand. Op een gratis host verdwijnen bestanden bij een herstart. Een blijvende opslag staat in de backlog en heeft drie functies nodig: `load`, `save` en `flush`.

De server draait als één proces. Meer processen vragen eerst om gedeelde opslag en gedeelde updates.

## Nog om te bouwen: kennis per speler

Nu krijgt elke client de hele toestand van de tafel. Dat kan niet meer zodra spelers verschillende kennis hebben (zie `docs/gameplay.md`).

- De server stuurt elke speler alleen wat hij mag weten. Verbergen in de client is niet genoeg.
- De prompt voor de AI houdt de verborgen waarheid en het dossier van de speler uit elkaar, zodat een vertelling niets verklapt.
- Op de testsite staat de toestand in een gedeelde database die elke speler kan lezen. Geheimen zijn daar niet echt geheim.
