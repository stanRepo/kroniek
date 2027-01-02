# Kroniek

Een rollenspel voor een vriendengroep, met een AI als verteller. Het begint één dag voor een inval in Nederland. Iedereen heeft een eigen verhaal in dezelfde wereld, en niemand weet hetzelfde.

Kroniek is een werktitel.

## Starten

Vereist Node 22 of nieuwer.

    npm install
    npm run dev

Open http://localhost:3000. Open een tweede browser voor een tweede speler. Zonder API-sleutel speelt een vaste proefverteller mee. Voor de echte: kopieer `.env.example` naar `.env` en vul `ANTHROPIC_API_KEY` in.

## Repo inrichten

1. Maak een lege repo op GitHub en push deze map naar `main`.
2. Draai eenmalig, als eigenaar, `gh auth login` en daarna `./scripts/github-inrichten.sh`. Dat maakt labels, de eerste issues en de bescherming van `main`.

## Gameserver online zetten

Kies in Render voor New, Blueprint, en wijs deze repo aan. Render leest `render.yaml` en vraagt om `ANTHROPIC_API_KEY`, `DATABASE_URL` en `INVITE_CODE`. Vul een uitnodigingscode in, anders kan iedereen met de link op jouw sleutel spelen. Daarna komt elke merge naar `main` online zodra de tests slagen.

Op het gratis pakket valt de server na een kwartier stilte in slaap. Zonder `DATABASE_URL` gaan werelden dan verloren.

### Werelden bewaren

1. Maak een Postgres-database, bijvoorbeeld een gratis project bij Neon in Frankfurt. De gratis database van Render zelf vervalt na 30 dagen, te kort voor een spel van maanden.
2. Kopieer het verbindingsadres (`postgres://...?sslmode=require`).
3. Zet het in Render bij Environment als `DATABASE_URL`. Bestond de service al, voeg de variabele dan zelf toe.
4. Open `/health` op de server. Daar hoort `"storage":"postgres"` te staan.

De tabel `werelden` ontstaat vanzelf. Is de database onbereikbaar, dan start de server niet.

## Meebouwen

Lees `AGENTS.md`. Dat geldt voor mensen en voor AI-clients.
