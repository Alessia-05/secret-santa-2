# Proposal

## Why

Con `domain-core` il dominio sa gestire le fasi del gioco e le iscrizioni, ma non il suo scopo: far estrarre a ciascun partecipante un destinatario nel rispetto delle regole (RB1–RB4, invarianti I1–I4) e gestire l'uscita di un partecipante a gioco avviato (RF1). È la parte critica del progetto, descritta in `doc/dominio.md` §2–§3, ed è quella in cui l'approccio "ovvio" produce vicoli ciechi.

## What Changes

- Un partecipante può estrarre un destinatario a estrazioni aperte, una sola volta, mai sé stesso e mai qualcuno già estratto da altri; l'estrazione evita sempre i vicoli ciechi (regola dell'ultimo).
- La scelta tra i candidati validi è delegata a una strategia sostituibile (pattern Strategy), con una sola implementazione (casuale) per ora, ma pronta ad accoglierne altre.
- Il gioco permette di consultare chi ha estratto chi (UC3, UC7).
- Un partecipante può essere rimosso: le estrazioni che lo coinvolgono sono annullate, chi era stato estratto da lui o lo aveva estratto torna in grado di estrarre; se il gioco non potrebbe più essere completato la rimozione è bloccata e non cambia nulla (RF1).
- Modello di riferimento: `Assignment` come entità autonoma (versione A di `doc/dominio.md`).
- **Dipende da** `domain-core` (`Game`, `Participant`, fasi, iscrizione).
- **Fuori ambito:** service, API, persistenza, cookie e invalidazione del codice personale del partecipante rimosso (appartengono ai layer superiori), regole sulle iscrizioni durante le estrazioni (Q3 aperta).

## Capabilities

### New Capabilities
- `recipient-draw`: estrazione del destinatario con le regole RB1–RB4 e consultazione delle estrazioni (UC2, UC3, UC7).
- `participant-removal`: rimozione di un partecipante con annullamento delle estrazioni coinvolte e blocco quando il gioco non sarebbe completabile (UC6, RF1, RB5).

### Modified Capabilities

Nessuna: le capability di `domain-core` non cambiano comportamento.

## Impact

- Nuovo codice in `src/backend/app/domain/` (estensione di `Game`, nuove entità e strategie) e relativi test.
- Nessuna nuova dipendenza.
- Nessun impatto su API, frontend o docker.
