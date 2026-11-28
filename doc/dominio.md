# Domain design e analisi tecnica

> Bozza. Traduce i requisiti (`requisiti.md`) in un modello di dominio e in scelte tecniche, rispettando le `guidelines.md`. Questo documento, insieme agli altri in `doc/`, è il contesto da cui si scrivono le spec OpenSpec.

## 1. Modello di dominio

Il dominio è Python puro (nessun framework). Il concetto centrale è `Game`, l'**aggregate root**: l'unico oggetto attraverso cui si modificano partecipanti ed estrazioni. Tutte le regole di business (RB1–RB7, RF1) vivono qui, così nessun'altra parte del codice può violarle.

```mermaid
classDiagram
    class Game {
        +bool registration_open
        +bool draw_open
        +register(name) Participant
        +draw(giver_id) Participant
        +remove(participant_id)
        +set_registration_open(open)
        +set_draw_open(open)
        +is_started() bool
    }
    class Participant {
        +str id
        +str name
        +str code
    }
    class Assignment {
        +str giver_id
        +str receiver_id
    }
    Game "1" *-- "0..*" Participant
    Game "1" *-- "0..*" Assignment
    Assignment --> Participant : giver
    Assignment --> Participant : receiver
```

- `Participant`: identità del partecipante. `code` è il codice personale (requisiti §6).
- `Assignment`: l'associazione prodotta da un'estrazione ("`giver` fa il regalo a `receiver`").
- L'admin **non** è nel dominio: è un concetto di accesso (layer `api`), non un partecipante (RB7).

### Vocabolario (nomi inglesi usati nel codice)

| Italiano | Codice |
|---|---|
| partecipante | `Participant` |
| estrazione / associazione | `Assignment` |
| chi estrae (fa il regalo) | `giver` |
| chi viene estratto (riceve il regalo) | `receiver` |
| iscrizioni aperte / estrazioni aperte | `registration_open` / `draw_open` |
| gioco iniziato | `Game.is_started()`: esiste almeno un `Assignment` oppure `draw_open` è vero |

### Invarianti

Devono essere vere **dopo ogni operazione** su `Game` e sono la base dei test.

| ID | Invariante | Regola |
|---|---|---|
| I1 | Nessun `Assignment` con `giver == receiver` | RB1 |
| I2 | Ogni partecipante compare come `receiver` in al più un `Assignment` | RB2 |
| I3 | Ogni partecipante compare come `giver` in al più un `Assignment` | RB3 |
| I4 | `giver` e `receiver` di ogni `Assignment` sono partecipanti presenti nel gioco | RB5 |
| I5 | I nomi dei partecipanti sono univoci | UC1 |

### Errori di dominio

Eccezioni specifiche, lanciate dal dominio e tradotte in codici HTTP dal layer `api`:
`RegistrationClosedError`, `DrawClosedError`, `DuplicateNameError`, `ParticipantNotFoundError`, `AlreadyDrewError`, `NoRecipientAvailableError`, `RemovalBlockedError`.

## 2. L'estrazione

È il cuore del progetto. L'approccio "ovvio" è sbagliato: estrarre a caso tra gli altri e riprovare.

**Perché non basta il caso.** Con i partecipanti A, B, C: se A→B e B→A, resta C, che può estrarre solo se stesso (RB1) e nessun altro è libero. Il gioco è in un vicolo cieco, violando RB4. Estrarre "a caso e riprovare" non risolve nulla: bisogna **non** arrivare a quello stato.

**Definizioni.** In un dato momento:
- `G` = partecipanti che devono ancora estrarre (non hanno un `Assignment` come `giver`);
- `F` = partecipanti ancora liberi come destinatari (non sono `receiver` di nessuno).

`|G| = |F|` sempre. Uno stato è **completabile** se tutti i partecipanti in `G` possono ricevere un destinatario distinto da `F` senza estrarre sé stessi.

**Risultato chiave.** Uno stato è non completabile **se e solo se** `G = F = {x}`, cioè resta un solo partecipante, che deve ancora estrarre e può estrarre solo sé stesso. In tutti gli altri casi (anche `G` vuoto) è completabile.

*Perché:* con almeno due partecipanti in `G`, ognuno ha un destinatario ammesso diverso da sé; i divieti (`x → x`) toccano al massimo un elemento per ciascuno, quindi non possono esaurire `F`. Con `|G| = 1` il solo divieto possibile è `x → x` con `F = {x}`.

**Algoritmo di estrazione** per `giver`:
1. Verifica le precondizioni (estrazioni aperte, `giver` presente, non ha già estratto).
2. Candidati = ogni `c` in `F` tale che `c != giver` **e** lo stato dopo `giver → c` resta completabile (non è `G = F = {x}`).
3. Scegli un candidato a caso. Se non ce ne sono: `NoRecipientAvailableError`.
4. Registra l'`Assignment`.

La scelta casuale è un parametro (si passa un generatore di numeri casuali al dominio), così i test sono deterministici.

*Nota:* i candidati sono uniformi a ogni passo, ma la distribuzione complessiva delle assegnazioni non è uniforme tra tutte quelle possibili. È accettabile per un gioco, ma non va presentata come proprietà garantita.

### Esempio con 3 partecipanti (A, B, C)

| Passo | Estrae | Candidati validi | Motivo |
|---|---|---|---|
| 1 | A | B, C | entrambi lasciano uno stato completabile |
| 2 | B (dopo A→B) | solo C | se B→A resterebbe C con `G=F={C}`: **A è scartato** |
| 3 | C (dopo A→B, B→C) | A | l'unico libero e diverso da C |

### Casi limite documentati

- Un solo partecipante con estrazioni aperte: `NoRecipientAvailableError`.
- Un nuovo iscritto a estrazioni aperte può produrre `G = F = {x}` (es. A→B, B→A, poi si iscrive C): C non può estrarre finché non si iscrive qualcuno. Rimane il punto aperto Q3 dei requisiti: possibili soluzioni (bloccare le iscrizioni a gioco iniziato, o accettare l'attesa) da decidere in aula.

## 3. Rimozione di un partecipante (RF1)

`Game.remove(x)`:
1. Calcola lo stato risultante: toglie `x`; elimina gli `Assignment` con `x` come `giver` o come `receiver` (il `giver` di quest'ultimo torna in `G`; il `receiver` del primo torna in `F`).
2. Se `is_started()`, verifica che lo stato risultante sia completabile (regola del §2); altrimenti lancia `RemovalBlockedError` **senza modificare nulla**.
3. Applica la modifica.

Poiché si calcola prima e si applica dopo, l'operazione è atomica. Il caso "resta un solo partecipante" di RF1 è il caso `G = F = {x}`; se non resta nessuno il gioco è semplicemente vuoto e la rimozione è consentita.

## 4. Architettura tecnica

Il layering è descritto in `guidelines.md` §3. Il disegno d'insieme è in `doc/diagrams/architettura.excalidraw` (da realizzare, con export `.svg` accanto).

### Componenti

| Layer | Contenuto | Note |
|---|---|---|
| `domain` | `Game`, `Participant`, `Assignment`, errori | Puro, nessun import da framework |
| `repositories` | interfaccia `GameRepository`: `get() -> Game`, `save(game)` | `Protocol` |
| `adapters` | `InMemoryGameRepository`; poi `SqlAlchemyGameRepository` | Modelli ORM e mapping stanno solo qui |
| `services` | `GameService`: un metodo per caso d'uso (iscrizione, estrazione, rimozione, aperture/chiusure, consultazione) | Carica `Game`, chiama il dominio, salva |
| `api` | Router FastAPI, schemi Pydantic, dipendenze (`Depends`) per autenticazione e service | Nessuna regola di business |

C'è **un solo `Game`** (una sola partita): il repository ne gestisce uno. Questo evita un modello di "partite multiple" non richiesto.

### Concorrenza

Due estrazioni simultanee non devono violare I2 e I3 (requisiti §7). Ogni operazione del service è una sequenza *carica → modifica → salva*: va resa **atomica** con un lock nel service (nel repository SQL diventerebbe una transazione). È un punto da discutere in revisione.

### Persistenza

Il service dipende dall'interfaccia, non dall'implementazione. Passare da memoria a SQLAlchemy/SQLite significa solo scrivere il nuovo adapter e cambiare dove si costruisce il service (composizione in `api`); dominio, service e api restano invariati. Il dominio non conosce l'ORM: l'adapter traduce tra modelli ORM e oggetti di dominio.

### API HTTP

| Metodo e percorso | Caso d'uso | Autenticazione |
|---|---|---|
| `GET /game` | stato pubblico (`registration_open`, `draw_open`) | nessuna |
| `POST /participants` | UC1 iscrizione: restituisce `code`, imposta il cookie | nessuna |
| `POST /session` | UC8 accesso col codice, imposta il cookie | nessuna |
| `GET /me` | UC3 partecipante e proprio destinatario (`null` se non ha estratto) | cookie partecipante |
| `POST /me/draw` | UC2 estrazione | cookie partecipante |
| `POST /admin/login` | accesso admin | credenziali predefinite |
| `GET /admin/game` | UC7 partecipanti ed estrazioni | admin |
| `PUT /admin/registration` | UC4 `{"open": bool}` | admin |
| `PUT /admin/draw` | UC5 `{"open": bool}` | admin |
| `DELETE /admin/participants/{id}` | UC6 rimozione | admin |

Traduzione degli errori di dominio: non trovato → `404`; operazione non consentita dallo stato del gioco (iscrizioni/estrazioni chiuse, già estratto, nessun destinatario, rimozione bloccata, nome duplicato) → `409`; non autenticato → `401`.

### Identificazione (cookie)

- Il cookie del partecipante contiene il suo `code`; è impostato con `HttpOnly` (non leggibile da JavaScript) e `SameSite=Lax`. Con questa scelta, "accedere col codice" (UC8) significa solo far impostare al server lo stesso cookie.
- Il cookie dell'admin si imposta dopo `POST /admin/login`, con credenziali lette da variabili d'ambiente (default per lo sviluppo, vedi `guidelines.md` §5).
- L'autenticazione è una dipendenza FastAPI (`Depends`) riusata dagli endpoint: nessun controllo duplicato nei singoli handler.

### Frontend

React minimale, tre schermate: iscrizione (con codice e pulsante "Copia negli appunti"), area partecipante (estrai / vedi destinatario), area admin. Parla solo con l'API; nessuna logica di dominio.

## 5. Strategia di test

| Livello | Cosa si verifica | Strumenti |
|---|---|---|
| Dominio | Invarianti I1–I5 dopo ogni operazione; estrazione con n = 0, 1, 2, 3; RF1 (rimozione di chi ha estratto, di chi è stato estratto, di entrambi, blocco) | `pytest`, generatore casuale con seme fisso |
| Service | Casi d'uso con repository in memoria; atomicità sotto concorrenza | `pytest`, thread |
| API | Codici di risposta, cookie, autorizzazioni | `pytest` + `TestClient` di FastAPI |

Test di proprietà utile in aula: con molti seed casuali, simulare partite complete e verificare che il gioco arrivi sempre in fondo con le invarianti rispettate.

## 6. Decisioni e punti aperti

| Tema | Decisione |
|---|---|
| Stack | Python 3.12, FastAPI, pytest; React + Vite |
| Persistenza | Repository in memoria; adapter SQLAlchemy/SQLite sostituibile |
| Partita | Una sola |
| Estrazione | Candidato casuale tra quelli che lasciano uno stato completabile (§2) |
| Concorrenza | Lock nel service |
| Q2, Q3 (requisiti §8) | Ancora aperte: l'impatto sul dominio è descritto in §2 e §3 |
