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

### Alternative di modellazione: dove si registra l'estrazione

Il risultato di un'estrazione ("`giver` fa il regalo a `receiver`") si può rappresentare in due modi. Gli studenti sono invitati a confrontarli **prima** di vedere la scelta di riferimento. Il resto di questo documento (§2–§5) e il vocabolario sono scritti per la **versione A**; se in aula si sceglie la B, vanno riviste le sezioni 1–3 e i test.

**Versione A – `Assignment` come entità autonoma** (quella descritta sopra)

```mermaid
classDiagram
    class Game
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
```

**Versione B – l'estrazione registrata nel `Participant`**

```mermaid
classDiagram
    class Game
    class Participant {
        +str id
        +str name
        +str code
        +str receiver_id (nullable)
    }
    Game "1" *-- "0..*" Participant
```

Qui `receiver_id` è vuoto finché il partecipante non ha estratto.

| Criterio | A: `Assignment` autonomo | B: `receiver_id` in `Participant` |
|---|---|---|
| Quantità di codice | Una classe in più, con la sua gestione | Più conciso |
| Coesione di `Participant` | Solo identità (`id`, `name`, `code`) | Mescola identità e stato dell'estrazione |
| I3 (un solo destinatario per estrattore) | Va controllata dal codice (nessun `Assignment` con quel `giver`) | Garantita dalla struttura: un campo contiene un solo valore |
| I2 (un destinatario estratto una volta sola) | Va controllata dal codice | Va controllata dal codice (nessun altro `Participant` con quel `receiver_id`) |
| "Chi ha estratto `x`?" (serve in RF1) | Ricerca tra gli `Assignment` per `receiver_id` | Ricerca tra i partecipanti per `receiver_id`: stessa complessità, ma l'informazione è meno visibile nel modello |
| Annullare un'estrazione | Si elimina un `Assignment` | Si azzera un campo di un `Participant` |
| Leggibilità del dominio | L'estrazione è un concetto con un nome e un posto proprio | L'estrazione è un attributo: il concetto non compare nel vocabolario |
| Persistenza SQL | Tabella `assignments` con `UNIQUE` su `giver_id` e su `receiver_id` | Colonna `receiver_id` autoriferita con `UNIQUE` |
| Impatto di future evoluzioni sull'estrazione (es. aggiungere data o stato) | Si aggiunge un campo ad `Assignment` | Si aggiunge un campo a `Participant`, che cresce con concetti diversi |

**Domande per la discussione:** quali invarianti vogliamo che la struttura dati renda impossibili da violare, e quali preferiamo verificare nel codice? Quanto conta avere un nome per il concetto "estrazione"? Il risparmio di una classe giustifica la perdita di coesione?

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

È il cuore del progetto. L'approccio "ovvio" (estrarre a caso tra gli altri e riprovare) non basta.

**Il problema.** Con A, B, C: se A→B e B→A, resta C, che può estrarre solo sé stesso (RB1) perché nessun altro è libero. Il gioco è in un vicolo cieco (viola RB4). Non si risolve riprovando: bisogna **non arrivarci**.

**La regola dell'ultimo.** Un'estrazione è ammessa solo se, dopo, **non resta un solo partecipante che deve ancora estrarre ed è anche l'unico che può ancora essere estratto**: dovrebbe estrarre sé stesso. Se non si verifica questa situazione, il gioco può sempre essere completato.

**Algoritmo** per un partecipante `giver`:
1. Verifica le precondizioni: estrazioni aperte, `giver` presente nel gioco, `giver` non ha già estratto.
2. Candidati: i partecipanti non ancora estratti da nessuno, diversi da `giver`, che rispettano la regola dell'ultimo.
3. Se non ci sono candidati: `NoRecipientAvailableError`. Altrimenti ne sceglie uno a caso.
4. Registra l'`Assignment`.

**Strategia di scelta (pattern Strategy).** Il passo 3, "scegli un candidato", è una politica sostituibile: nel dominio si definisce un'interfaccia `RecipientChooser` con un solo metodo, che riceve i candidati già validi e ne restituisce uno. Per ora esiste una sola implementazione, `RandomRecipientChooser` (accetta un generatore di numeri casuali con seme fisso, per rendere ripetibili i test); altre si potranno aggiungere in futuro senza modificare `Game`. `Game` riceve la strategia alla creazione.

Il confine è importante: **le regole restano in `Game`** (precondizioni, regola dell'ultimo, calcolo dei candidati). La strategia sceglie solo *tra candidati già validi*, quindi qualunque implementazione rispetta le invarianti. Il pattern serve perché l'algoritmo di scelta può cambiare in futuro; qui lo si introduce anche a scopo didattico, più che per una necessità immediata.

### Esempio con 3 partecipanti (A, B, C)

| Passo | Estrae | Candidati | Motivo |
|---|---|---|---|
| 1 | A | B, C | entrambi vanno bene |
| 2 | B (dopo A→B) | solo C | con B→A resterebbe C, che può estrarre solo sé stesso: A è scartato |
| 3 | C (dopo A→B, B→C) | A | è l'unico libero |

### Casi limite documentati

- Un solo partecipante con estrazioni aperte: `NoRecipientAvailableError`.
- Se si iscrive un nuovo partecipante a estrazioni aperte può crearsi proprio la situazione dell'ultimo (es. A→B, B→A, poi si iscrive C): C non può estrarre finché non si iscrive qualcun altro. È il punto aperto Q3 dei requisiti: bloccare le iscrizioni a gioco iniziato, o accettare l'attesa?

## 3. Rimozione di un partecipante (RF1)

`Game.remove(x)`:
1. Calcola lo stato risultante: toglie `x`; elimina gli `Assignment` con `x` come `giver` o come `receiver` (chi aveva estratto `x` deve estrarre di nuovo; chi era stato estratto da `x` torna disponibile).
2. Se `is_started()`, verifica che dopo la rimozione il gioco possa essere completato, cioè che non si verifichi la situazione dell'ultimo (§2); altrimenti lancia `RemovalBlockedError` **senza modificare nulla**.
3. Applica la modifica.

Poiché si calcola prima e si applica dopo, l'operazione è atomica. Il caso "resta un solo partecipante" di RF1 è proprio la situazione dell'ultimo; se non resta nessuno il gioco è semplicemente vuoto e la rimozione è consentita.

## 4. Architettura tecnica

Il layering è descritto in `guidelines.md` §3. Il disegno d'insieme è in `doc/diagrams/architettura.excalidraw` (modificabile su [excalidraw.com](https://excalidraw.com)), con l'export `architettura.svg` accanto.

![Architettura a strati](diagrams/architettura.svg)

### Componenti

| Layer | Contenuto | Note |
|---|---|---|
| `domain` | `Game`, `Participant`, `Assignment`, errori | Puro, nessun import da framework |
| `repositories` | interfaccia `GameRepository`: `get() -> Game`, `save(game)` | `Protocol` |
| `adapters` | `InMemoryGameRepository`; poi `SqlAlchemyGameRepository` | Modelli ORM e mapping stanno solo qui |
| `services` | `GameService`: un metodo per caso d'uso (iscrizione, estrazione, rimozione, aperture/chiusure, consultazione) | Carica `Game`, chiama il dominio, salva |
| `api` | Router FastAPI, schemi Pydantic, dipendenze (`Depends`) per autenticazione e service | Nessuna regola di business |

C'è **un solo `Game`** (una sola partita): il repository ne gestisce uno.

### Ambiente di sviluppo

L'ambiente è descritto in `guidelines.md` §5 e avviato con `docker compose up`. Sorgente: `doc/diagrams/ambiente-docker.excalidraw`.

![Ambiente di sviluppo Docker](diagrams/ambiente-docker.svg)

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
| Estrazione | Candidato scelto da una strategia sostituibile (`RecipientChooser`) tra quelli che rispettano la regola dell'ultimo (§2) |
| Concorrenza | Lock nel service |
| Q2, Q3 (requisiti §8) | Ancora aperte: l'impatto sul dominio è descritto in §2 e §3 |
