THE FROZEN FRONTIER — STATE 2466 — VERSION 24
CREATED BY FORTUNO

Base: VERSION 23.

V24 aggiorna i pannelli dell’area INTELLIGENCE SVS:
- I comandi CHIUDI SCHEDA nascondono realmente i pannelli lunghi e mostrano un piccolo comando MOSTRA SCHEDA.
- I risultati non vengono cancellati: restano in memoria e si ripristinano quando si riapre la scheda.
- Chiusura disponibile per roster/analisi alleanze, risultati di ricerca nickname, profilo giocatore manuale e riepilogo SvS Live.
- La classifica punti SvS Live e lo Storico SvS hanno controlli autonomi NASCONDI/MOSTRA.
- La Top 100 mantiene il controllo NASCONDI/MOSTRA CLASSIFICA.
- Una nuova ricerca riapre il pannello interessato prima di mostrare i nuovi risultati.

Server e API: invariati rispetto alla V23. La chiave WHITEOUT_STATS_API_KEY resta esclusivamente come variabile d’ambiente segreta su Render. Le funzioni SvS live e le classifiche punti possono richiedere una chiave Frosty; lo storico SvS resta disponibile con una chiave standard.
WoSTime resta indicato come fonte web indipendente: non viene dichiarata un’integrazione API non verificata.

Avvio locale: npm install && npm start
Pubblicazione: sostituire i file del repository GitHub con quelli di questo pacchetto e fare commit su main. Render eseguirà il deploy automatico se collegato al repository.

Versione 25: roster alleanza e Top 100 sono pannelli indipendenti richiudibili; entrambi chiusi all’apertura per una consultazione più rapida.
