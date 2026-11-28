# Design

## Context

Questa change estende `Game` e `Participant` introdotti da `domain-core` (fasi, iscrizione, `GameError`) seguendo `doc/dominio.md` §1–§3 e `doc/guidelines.md`. Motivazioni e perimetro sono in `proposal.md`; i requisiti sono nelle specifiche. Il dominio resta Python puro.

## Goals / Non-Goals

**Goals:**
- Tutte le regole di estrazione e rimozione vivono in `Game`; nessun altro codice può violare le invarianti I1–I4.
- La scelta del destinatario è sostituibile senza toccare le regole.

**Non-Goals:**
- Concorrenza, persistenza, service e API: appartengono ai layer successivi.
- Regole sulle iscrizioni durante le estrazioni (Q3 di `doc/requisiti.md`, ancora aperta): `register` resta quello di `domain-core`.

## Decisions

- **Modello A: `Assignment` come entità autonoma** (`dataclass` immutabile con `giver_id` e `receiver_id`), conservata da `Game`. Si sceglie la versione A tra le alternative di `doc/dominio.md`: l'estrazione è un concetto con un nome e un posto proprio, e la rimozione di un'estrazione è la semplice eliminazione di un oggetto. Alternativa B (`receiver_id` in `Participant`): più concisa e garantisce I3 per costruzione, ma mescola identità e stato dell'estrazione.
- **Strategia di scelta (Strategy):** interfaccia `RecipientChooser` (un `Protocol` con un solo metodo che riceve i candidati già validi e ne restituisce uno). Un'unica implementazione, `RandomRecipientChooser` (accetta un `random.Random` opzionale, utile per i test con seme fisso); il pattern resta per poterne aggiungere altre in futuro, e i test possono passare a `Game` una strategia semplice definita nel test stesso. `Game` la riceve nel costruttore, con la casuale come predefinita, così il costruttore di `domain-core` resta valido. Alternativa scartata: far scegliere la strategia anche sulla validità dei candidati, perché una strategia sbagliata violerebbe le invarianti.
- **Calcolo dei candidati in `Game`**, in questo modo: i candidati di `giver` sono i partecipanti non ancora estratti da nessuno, diversi da `giver`, per cui la regola dell'ultimo non crea un vicolo cieco. Si definisce un unico metodo privato che dice se uno stato produce il vicolo cieco: "resta un solo partecipante che deve estrarre e l'insieme dei partecipanti ancora estraibili è esattamente lui". Lo stesso metodo serve per l'estrazione (stato dopo l'estrazione ipotetica) e per la rimozione (stato dopo la rimozione): una sola regola, due usi.
- **Rimozione con calcolo prima, applicazione dopo:** si costruisce l'elenco delle estrazioni rimanenti senza modificare lo stato, si verifica la regola, e solo se è rispettata si sostituiscono partecipanti ed estrazioni. In caso di blocco non si è modificato nulla: l'atomicità non richiede transazioni.
- **"Gioco iniziato"** come metodo `is_started()` di `Game` (esiste un'estrazione oppure `draw_open` è vero), come in `doc/dominio.md`; la verifica di RF1 si applica solo in quel caso.
- **Errori nuovi** derivati da `GameError`: `DrawClosedError`, `ParticipantNotFoundError`, `AlreadyDrewError`, `NoRecipientAvailableError`, `RemovalBlockedError`.
- **Consultazione:** `Game` espone le estrazioni in sola lettura e il destinatario di un partecipante (assente se non ha estratto).
- **Rimozione consentita in ogni stato delle fasi**, anche a estrazioni chiuse: è la proposta di partenza per Q5 di `doc/requisiti.md`, che qui si assume.

## Risks / Trade-offs

- [Un `Game` costruito con una strategia che restituisce un partecipante non tra i candidati] → `Game` verifica che il risultato sia tra i candidati e lancia un errore interno altrimenti; un'asserzione basta, non è un edge case di business.
- [Iscrizione durante le estrazioni (Q3)] → può creare il vicolo cieco dell'ultimo (es. A→B, B→A, poi si iscrive C): C non può estrarre finché non arriva un altro iscritto, e l'estrazione è rifiutata con `NoRecipientAvailableError`. Comportamento voluto in attesa della decisione su Q3.
- [Distribuzione non uniforme delle assegnazioni complessive] → accettata, non è un requisito.

## Open Questions

- Q2 e Q3 di `doc/requisiti.md` restano aperte; questa change implementa RF1 e non decide altro. Eventuali blocchi aggiuntivi (es. vietare le iscrizioni a gioco iniziato) richiederebbero una nuova change.
