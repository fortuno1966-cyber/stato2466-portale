# Portale Stato 2466 — by FORTUNO

Portale community per Whiteout Survival, con quattro alleanze (AIX, NRT, RFA, IMT), roster, profili e classifiche. I dati dei giocatori vengono richiesti a Whiteout Stats; non sono inseriti nominativi o statistiche fittizie.

## Pubblicazione su Render

Il progetto è predisposto per Render (piano gratuito):
- runtime Node.js;
- avvio con `npm start`;
- controllo salute su `/api/health`;
- chiave API letta esclusivamente dalla variabile segreta `WHITEOUT_STATS_API_KEY`.

Dopo aver collegato il repository GitHub a Render, creare la variabile d'ambiente `WHITEOUT_STATS_API_KEY` e incollare lì la chiave Whiteout Stats. Non caricare mai la chiave in questo repository, in un file HTML o in una chat.

Il piano gratuito di Render può sospendere il servizio dopo un periodo senza visite; la prima apertura successiva può quindi richiedere un po' di attesa.

## Esecuzione locale

Richiede Node.js 18 o superiore. Impostare `WHITEOUT_STATS_API_KEY` nell'ambiente e avviare `npm start`.

## Dati e limiti

La fonte Whiteout Stats dichiara che i dati possono avere fino a un'ora di ritardo. Il portale mantiene una cache locale di cinque minuti. Le richieste dei profili completi vengono fatte quando si apre il singolo profilo, per evitare di consumare inutilmente le quote API.

## Crediti

Interfaccia community realizzata per lo Stato 2466. **by FORTUNO**. Whiteout Survival è un marchio e un gioco di terzi; questo progetto è un portale fan non ufficiale e non è affiliato né approvato dal titolare del gioco.
