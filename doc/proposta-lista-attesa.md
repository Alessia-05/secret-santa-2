# Proposta: lista d'attesa

> Analisi di una proposta emersa in aula. **Non è ancora un requisito**: le decisioni da prendere sono in §7. Quando saranno prese, i requisiti e il dominio andranno aggiornati e la modifica diventerà una change OpenSpec (§6).

## 1. La proposta

Le iscrizioni non entrano subito nel gioco, ma in una **lista d'attesa** (`waiting list`). Un iscritto viene **ammesso** al gioco, automaticamente o dall'admin, solo quando ci sono i presupposti per giocare. Presupposto individuato in aula, da verificare al momento dell'ammissione (§3.1):

> iscritti in lista d'attesa + partecipanti non ancora estratti ≥ 3

L'obiettivo è risolvere le questioni aperte Q2 (rimozione a gioco iniziato) e Q3 (iscrizione a estrazioni aperte) di `requisiti.md`.

Notazione usata qui (la stessa di `dominio.md` §2):
- **partecipanti ammessi**: quelli che possono estrarre ed essere estratti;
- `k` = ammessi non ancora estratti da nessuno (coincide sempre con il numero di ammessi che non hanno ancora estratto);
- `w` = iscritti in lista d'attesa;
- **vicolo cieco**: resta un solo ammesso che deve estrarre ed è anche l'unico estraibile (`dominio.md` §2).

## 2. Cosa risolve

- **Q3 – nuovo iscritto a estrazioni aperte.** Oggi, con due soli partecipanti A e B e le estrazioni A→B e B→A già avvenute, l'iscrizione di C crea il vicolo cieco (C può estrarre solo sé stesso). Con la lista d'attesa C aspetta finché non è possibile farlo giocare.
- **Q2 – rimozione a gioco iniziato.** Solo in parte: vedi §3.4.
- Rende esplicito un concetto che oggi è implicito: "iscritto" e "in gioco" non sono la stessa cosa.

## 3. Punti critici

### 3.1 La condizione riguarda solo l'ammissione (confermato)

La condizione "w + k ≥ soglia" è una **precondizione dell'ammissione** di nuovi giocatori, non una regola che il gioco deve rispettare in ogni momento. Non potrebbe esserlo: alla fine di una partita normale `k = 0` e `w = 0`, e anche a metà partita è spesso falsa senza problemi (con A→B e B→C resta solo C da estrarre, `k = 1`, `w = 0`, e C può estrarre A). Le spec dovranno quindi esprimerla come condizione dell'operazione di ammissione, non come invariante del dominio.

### 3.2 Soglia 3, per evitare lo scambio reciproco (deciso)

Si vuole evitare, per quanto possibile, che due partecipanti si estraggano a vicenda (A→B e B→A): è la nuova regola **RB8** di `requisiti.md`, già recepita in `dominio.md` §2 e nella change `domain-draw`. Per questo la soglia è **k + w ≥ 3**, verificata solo al momento dell'ammissione.

Perché 3:
- con le sole regole RB1–RB4 basterebbe 2: dopo l'ammissione basta che non resti il vicolo cieco;
- con RB8, ammettere quando `k + w = 2` può creare uno **scambio obbligato** (`dominio.md` §2): con `k = 0` e due ritardatari D ed E, ammessi insieme possono solo estrarsi a vicenda;
- con `k + w ≥ 3` restano almeno 3 partecipanti che devono estrarre, e lo scambio obbligato non può presentarsi.

Due precisazioni:
- **La soglia da sola non evita gli scambi**: senza la regola RB8 nell'estrazione, nella simulazione circa il 40% delle partite contiene almeno uno scambio, con qualunque soglia. La soglia evita solo che sia l'ammissione a renderlo obbligato.
- **La soglia 3 è un po' prudente**: con `k = 1` e `w = 1` (es. A→B, B→C, C deve ancora estrarre; D in attesa) ammettere D sarebbe sicuro (C→D, D→A, nessuno scambio), ma D resta in attesa. La regola esatta sarebbe "k + w ≥ 3, oppure k = 1 e w = 1": si preferisce la soglia unica, più semplice da spiegare e da testare, accettando qualche attesa in più (§3.5).

### 3.3 L'ammissione deve essere in blocco

Con `k = 0` (tutti hanno estratto e sono stati estratti) e due persone in attesa, ammetterne una alla volta crea il vicolo cieco con la prima. Gli iscritti in attesa vanno **ammessi tutti insieme**.

Conseguenza da far notare: chi viene ammesso quando `k = 0` può estrarre solo tra gli altri ammessi con lui. I ritardatari formano un "giro" a parte, di almeno 3 persone grazie alla soglia (§3.2).

### 3.4 Da sola non risolve la rimozione (Q2)

La rimozione di un partecipante può creare il vicolo cieco anche senza nuove iscrizioni: con due soli partecipanti e A→B, B→A, rimuovendo A resta B, che può estrarre solo sé stesso. La lista d'attesa controlla chi **entra**, non chi **esce**.

Una simulazione (sequenze casuali di iscrizioni, estrazioni e rimozioni, 20 000 partite) conferma che, con la sola lista d'attesa, il vicolo cieco si presenta ancora in circa l'1–3% delle partite, sia con soglia 2 sia con soglia 3.

**Complemento proposto: retrocessione.** Se dopo una rimozione si crea il vicolo cieco, il partecipante bloccato **torna in lista d'attesa**. È sempre possibile, perché per definizione non ha estrazioni a suo carico né è stato estratto. Nella stessa simulazione, con la retrocessione i vicoli ciechi scendono a zero.

Nota: nel frattempo si è deciso (Q5) che la rimozione è **sempre consentita**, con un avviso all'admin se compromette il gioco (RF1 punto 4). Senza lista d'attesa il partecipante bloccato resta fermo finché non si iscrive qualcun altro; la retrocessione lo rimette in attesa in modo automatico e coerente con la soglia.

La retrocessione riguarda solo il vicolo cieco. Una rimozione può invece rendere **obbligato uno scambio reciproco** (es. A→B, B→C, C→A; rimuovendo A resta B→C, e C può estrarre solo B, che l'aveva estratto: è lo scenario "Nuova estrazione dopo l'annullamento" di `participant-removal`). In quel caso lo scambio è ammesso, come prevede RB8 ("se evitabile"). Nella simulazione, con soglia 3 e RB8, gli scambi reciproci compaiono solo nelle partite con rimozioni (circa il 9%), mai nelle altre.

### 3.5 Chi resta in attesa a fine gioco (limite noto, non gestito)

Se gli iscritti in attesa non raggiungono mai la soglia (es. un solo ritardatario a gioco concluso), **non giocano mai**. Nella simulazione succede spesso, e con soglia 3 quasi il doppio delle volte che con soglia 2.

**Decisione:** per ora il caso **non si gestisce**: chi resta in attesa a fine gioco semplicemente non gioca. Resta enunciato qui come limite noto, così che non venga scambiato per un bug né "risolto" di iniziativa nelle spec o nel codice.

Possibile evoluzione futura, **fuori ambito**: l'admin ammette a mano due iscritti in attesa, accettando che si scambino il regalo (eccezione esplicita a RB8).

### 3.6 Ammissione automatica o manuale

- **Automatica** (dopo ogni iscrizione, estrazione o rimozione): nessun nuovo caso d'uso, nessuno resta in attesa per dimenticanza. Ma è un effetto collaterale "nascosto" di altre operazioni, da documentare e testare.
- **Manuale** (nuovo caso d'uso dell'admin): esplicita, ma il dominio deve comunque rifiutare ammissioni non sicure, e chi attende dipende dall'admin.
- **A discrezione dell'admin** (configurabile): somma i costi delle due, con un'impostazione in più da gestire. Contrasta con il principio di semplicità di `guidelines.md` §2.

Proposta: **automatica**.

### 3.7 Che cos'è la lista d'attesa nel modello

Non è un'entità con identità propria (non ha un id, non ha comportamento): è uno **stato del partecipante** (in attesa / ammesso). Le opzioni sono analoghe a quelle di `dominio.md` §1 (A/B):
- uno stato in `Participant` (`waiting` / `admitted`): conciso, ma `Participant` smette di essere immutabile;
- due collezioni in `Game` (in attesa, ammessi): `Participant` resta immutabile, l'ammissione è uno spostamento tra collezioni.

### 3.8 Altri dettagli da definire

- Il nome deve restare univoco tra in attesa **e** ammessi (I5).
- Rimuovere un iscritto in attesa è sempre possibile e non tocca le estrazioni.
- Un iscritto in attesa ha già codice e cookie: deve poter vedere che è in attesa, e il partecipante retrocesso deve capire perché non può più estrarre.
- Prima dell'inizio del gioco la lista d'attesa vale lo stesso (regola uniforme) o le iscrizioni vanno direttamente nel gioco?
- Q4 (l'admin vede le estrazioni) e Q5 (rimozione sempre consentita, con avviso) sono già decise e non sono toccate dalla proposta.

## 4. Regole proposte (bozza)

- **RB9 – Lista d'attesa:** ogni iscrizione entra in lista d'attesa; chi è in attesa non può estrarre né essere estratto.
- **RB10 – Ammissione:** dopo ogni operazione, se ci sono iscritti in attesa e `k + w ≥ 3` (§3.2), sono ammessi **tutti insieme**, automaticamente. La condizione si verifica solo al momento dell'ammissione (§3.1).
- **RB11 – Retrocessione:** se dopo una rimozione si crea il vicolo cieco, il partecipante bloccato torna in lista d'attesa.
- **RF1 (integrato):** la rimozione resta sempre consentita con avviso (punto 4); in più, se crea il vicolo cieco, si applica RB11.

### Esempi

| Situazione | Oggi | Con la proposta (soglia 3) |
|---|---|---|
| A→B, B→A; si iscrive C | C bloccato (vicolo cieco) | C in attesa; si iscrive D → ancora in attesa (`k + w = 2`); si iscrive E → C, D, E ammessi insieme |
| A→B, B→A; si rimuove A | A rimosso con avviso; B fermo finché non si iscrive qualcuno | A rimosso con avviso; B retrocesso in attesa |
| A→B, B→C, C da estrarre; si iscrive D | C e D in gioco | D in attesa (`k + w = 2`): prudenza della soglia, §3.2 |
| Gioco concluso; si iscrive E da solo | E bloccato | E resta in attesa e non gioca (limite noto, §3.5) |

## 5. Verifica fatta

- La caratterizzazione del vicolo cieco (`dominio.md` §2) è stata verificata in modo esaustivo per tutti gli stati fino a 5 partecipanti.
- La caratterizzazione dello scambio obbligato (`dominio.md` §2) è stata verificata in modo esaustivo fino a 6 partecipanti; per 3–6 partecipanti iscritti dall'inizio e senza rimozioni, tutte le partite possibili con RB8 terminano senza scambi reciproci.
- Le affermazioni di §3.2, §3.4 e §3.5 vengono da una simulazione casuale: i numeri dipendono dalle sequenze generate e non dall'uso reale, ma mostrano che i fenomeni esistono.

## 6. Come procedere nel processo

La modifica cambia requisiti già scritti (UC1, RF1) e le specifiche delle change `domain-core` e `domain-draw`. Secondo `guidelines.md` §7 l'analisi va prima in `doc/` (questo documento) e solo dopo diventa una change OpenSpec. Due strade:

1. **Integrarla subito** in `domain-core` e `domain-draw`, che non sono ancora implementate: costa meno, ma la lezione perde l'esempio di cambio di requisiti.
2. **Change successiva** (es. `waiting-list`), dopo l'implementazione e l'archiviazione delle due change: le delta spec potranno usare `MODIFIED` sulle capability esistenti (`participant-registration`, `participant-removal`, `recipient-draw`). È un caso realistico di cambio di requisiti a progetto avviato, adatto alla fase di fix e rework.

## 7. Decisioni da prendere

1. Si adotta la lista d'attesa?
2. ~~Soglia 2 o 3?~~ **Deciso: 3**, verificata solo all'ammissione, con la nuova regola RB8 (§3.2).
3. Si adotta la retrocessione (§3.4)?
4. Ammissione automatica o manuale?
5. ~~Cosa succede a chi resta in attesa a fine gioco?~~ **Deciso: non si gestisce**, resta un limite noto; l'ammissione manuale di due iscritti da parte dell'admin è un'evoluzione futura (§3.5).
6. Modello: stato del partecipante o due collezioni (§3.7)?
7. Strada 1 o 2 di §6?
