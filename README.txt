THE FROZEN FRONTIER — STATE 2466 — VERSION 20
CREATED BY FORTUNO

Base: versione 19 (la versione 18 resta backup separato).
Nuova sezione INTELLIGENCE SVS: confronto multi-stato 2466/2486, profili stato, Top 100 giocatori e alleanze, analisi alleanze e roster, ricerca profilo giocatore per Chief ID/UID, storico SvS e pannelli opzionali SvS live/classifiche punti.
Server: endpoint dinamici /api/states/:id con convalida ID, tag, board e parametri SvS; endpoint precedenti mantenuti per retrocompatibilità.
La chiave WHITEOUT_STATS_API_KEY deve restare configurata esclusivamente come variabile d’ambiente su Render. Non inserirla nel codice client. Le funzioni SvS live e le classifiche punti possono richiedere una chiave Frosty; lo storico SvS resta disponibile con una chiave standard.
WoSTime è indicato come fonte web indipendente da consultare; non viene dichiarata un’integrazione API non verificata.

Avvio locale: npm install && npm start
