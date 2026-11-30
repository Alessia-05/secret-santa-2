# Algoritmo di estrazione: spiegazione dettagliata

> Approfondimento di `dominio.md` §2. Non introduce regole nuove: descrive in forma di diagramma, di esempi e di formule le regole già fissate in `requisiti.md` (RB1–RB5, RB8) e in `dominio.md` (invarianti I1–I5). Se i documenti si contraddicono, fanno fede `requisiti.md` e `dominio.md`.

## 1. In una frase

Quando un partecipante `giver` estrae, il dominio calcola l'insieme dei **candidati validi** e ne fa scegliere uno a una strategia sostituibile (`RecipientChooser`). Un candidato è valido se, dopo l'estrazione, **il gioco si può ancora completare**, e tra i validi si preferiscono quelli dopo cui si può completare **senza nuovi scambi reciproci** (regola generale, `dominio.md` §2). **Le regole stanno tutte nel calcolo dei candidati**; la scelta finale è solo "uno a caso tra quelli validi".

## 2. Il diagramma

```mermaid
flowchart TD
    START(["giver chiede di estrarre"]) --> PRE

    subgraph CHECK["Controlli sulla richiesta (passo 1)"]
        PRE{"estrazioni aperte,<br/>giver presente nel gioco,<br/>giver non ha già estratto?"}
        PRE -- "no" --> ERR1(["richiesta rifiutata:<br/>DrawClosedError,<br/>ParticipantNotFoundError<br/>o AlreadyDrewError"])
    end

    PRE -- "sì" --> C0

    subgraph ALGO["Algoritmo di estrazione (passi 2–5)"]
        C0["Passo 2a: candidati base C0<br/>i partecipanti non ancora estratti<br/>da nessuno, escluso giver<br/>(RB1, RB2)"]
        C0 --> C1["Passo 2b: gioco completabile, C1<br/>scarta chi lascerebbe un solo estrattore<br/>che può estrarre solo sé stesso<br/>(regola dell'ultimo, RB4)"]
        C1 --> EMPTY1{"C1 è vuoto?"}
        EMPTY1 -- "sì" --> ERR2(["stato già bloccato:<br/>NoRecipientAvailableError<br/>(solo con 1 partecipante, o dopo<br/>una rimozione o un'iscrizione tardiva)"])
        EMPTY1 -- "no" --> C2["Passo 3: completabile senza scambi, C2<br/>scarta chi ha già estratto giver<br/>o renderebbe lo scambio obbligato<br/>(RB8)"]
        C2 --> EMPTY2{"C2 è vuoto?"}
        EMPTY2 -- "no" --> POOL["C = C2"]
        EMPTY2 -- "sì" --> POOL2["C = C1<br/>lo scambio è inevitabile:<br/>RB4 prevale su RB8"]
        POOL --> PICK["Passo 4: la strategia RecipientChooser<br/>sceglie un candidato in C"]
        POOL2 --> PICK
        PICK --> SAVE(["Passo 5: registra l'Assignment<br/>giver → destinatario"])
    end
```

**Perché nel diagramma compaiono errori.** Nessuno dei due è un fallimento dell'algoritmo:

- **Controlli sulla richiesta.** `DrawClosedError`, `ParticipantNotFoundError` e `AlreadyDrewError` rifiutano richieste che arrivano nel momento sbagliato o da chi non ne ha diritto: un'estrazione a estrazioni chiuse, il cookie di un partecipante rimosso (RB5), un secondo clic su "estrai" (RB3). Non dipendono dal numero di partecipanti né dalle estrazioni già fatte.
- **Stato già bloccato.** L'algoritmo non crea mai da solo un vicolo cieco (§4.3), quindi `NoRecipientAvailableError` scatta solo in stati che l'estrazione non ha prodotto: un solo partecipante a estrazioni aperte, una rimozione confermata nonostante il rischio `NOT_COMPLETABLE` (`dominio.md` §3), un'iscrizione tardiva (Q3 di `requisiti.md`). Con tutti gli iscritti presenti dall'inizio e almeno 2 partecipanti, questo ramo non viene mai percorso (§8).

I tre insiemi sono **annidati**: $C_2 \subseteq C_1 \subseteq C_0$. Ogni filtro restringe, e l'unico caso in cui il filtro RB8 viene ignorato è quando lascerebbe l'insieme vuoto. I filtri dei passi 2b e 3 contano solo verso la fine del gioco: finché restano più di 3 destinatari liberi non scartano nessuno.

## 3. Notazione

| Simbolo | Significato |
|---|---|
| $P$ | insieme dei partecipanti presenti nel gioco; $n = \lvert P \rvert$ |
| $G \subseteq P$ | partecipanti che **hanno già estratto** (i `giver` di un `Assignment`) |
| $f : G \to P$ | funzione "chi ha estratto chi": $f(g)$ è il destinatario di $g$ |
| $R = f(G)$ | partecipanti **già estratti** da qualcuno (i `receiver`) |
| $E = P \setminus G$ | partecipanti che **devono ancora estrarre** |
| $L = P \setminus R$ | partecipanti **liberi**, cioè ancora estraibili |
| $k = \lvert E \rvert$ | numero di estrazioni ancora da fare |

Le invarianti di `dominio.md` diventano proprietà di $f$:

| Invariante | Formula |
|---|---|
| I1 – nessun auto-regalo | $f(g) \neq g$ per ogni $g \in G$ |
| I2 – un solo estrattore per destinatario | $f$ è **iniettiva**: $f(g_1) = f(g_2) \Rightarrow g_1 = g_2$ |
| I3 – una sola estrazione per estrattore | $f$ è una **funzione**: ogni $g$ ha al più un valore |
| I4 – solo partecipanti presenti | $G \subseteq P$ e $R \subseteq P$ |

Poiché $f$ è iniettiva, $\lvert G \rvert = \lvert R \rvert$, quindi

$$\lvert E \rvert = \lvert L \rvert = k$$

cioè **ci sono sempre tanti estrattori in attesa quanti destinatari liberi**. Il gioco è completo quando $k = 0$: $f$ è allora una biiezione di $P$ in sé senza punti fissi, cioè una *permutazione senza punti fissi* (derangement).

Se `giver` $= g$ estrae $r$, lo stato diventa:

$$E' = E \setminus \{g\}, \qquad L' = L \setminus \{r\}, \qquad f' = f \cup \{g \mapsto r\}$$

Le regole sotto sono condizioni su questo stato **ipotetico**: si valuta ciascun candidato $r$ prima di registrarlo.

## 4. Le regole in forma matematica

### 4.0 La regola generale

Uno stato si può **completare** se esiste una biiezione $\sigma : E \to L$ senza punti fissi, cioè un modo di far estrarre tutti quelli che mancano rispettando RB1 e RB2. Lo si completa **senza nuovi scambi** se esiste una tale $\sigma$ che non crea coppie $a \mapsto b$, $b \mapsto a$ (oltre a quelle eventualmente già presenti).

$$\text{Comp}(E, L) \iff \exists\, \sigma : E \to L \text{ biiettiva},\ \sigma(e) \neq e\ \ \forall e \in E$$

$$C_1(g) = \{\, r \in C_0(g) \mid \text{Comp}(E', L') \,\}$$

$$C_2(g) = \{\, r \in C_1(g) \mid g \mapsto r \text{ non è uno scambio e } \exists\, \sigma \text{ come sopra senza nuovi scambi} \,\}$$

Questa è la forma da **capire**. Le sezioni 4.3 e 4.4 la riscrivono come poche condizioni concrete, che sono la forma da **implementare**: non serve cercare $\sigma$, basta guardare quanti estrattori restano e chi è libero. Le due forme danno gli stessi candidati in tutti gli stati possibili fino a 6 partecipanti, compresi quelli che si ottengono dopo rimozioni (§8).

### 4.1 Precondizioni (passo 1)

$$\text{estrazioni aperte} \;\wedge\; g \in P \;\wedge\; g \notin G$$

$g \notin G$ garantisce I3 (RB3): chi ha già estratto non estrae di nuovo.

### 4.2 Candidati base (RB1, RB2)

$$C_0(g) = L \setminus \{g\}$$

- $r \in L$ significa che nessuno ha ancora estratto $r$: garantisce I2 (RB2).
- $r \neq g$ garantisce I1 (RB1).
- $L \subseteq P$ garantisce I4: un partecipante rimosso non può essere estratto (RB5).

### 4.3 Regola dell'ultimo (RB4)

Un candidato $r$ è **vietato** se dopo l'estrazione resta un solo estrattore, e quell'estrattore è anche l'unico libero (dovrebbe estrarre sé stesso):

$$U(g, r) \;\iff\; \lvert E' \rvert = 1 \;\wedge\; E' = L'$$

$$C_1(g) = \{\, r \in C_0(g) \mid \neg U(g, r) \,\}$$

**Perché basta questa regola.** Per completare il gioco serve una biiezione $\sigma : E \to L$ senza punti fissi ($\sigma(e) \neq e$). Un punto fisso è possibile solo per gli elementi di $E \cap L$ (chi deve ancora estrarre ed è ancora estraibile). Si ha:

- $k = 0$: niente da fare, il gioco è finito.
- $k = 1$: l'unica coppia è $(x, y)$; esiste $\sigma$ se e solo se $x \neq y$, cioè **se e solo se non vale** $E = L$. Questo è il vicolo cieco.
- $k \geq 2$: $\sigma$ esiste **sempre**. Si elencano $E$ e $L$ mettendo gli elementi comuni $c_1, \dots, c_m$ nelle stesse posizioni iniziali, poi si ruota $L$ di un posto: un $e_i$ verrebbe associato a sé stesso solo se coincidesse con l'elemento successivo di $L$, ma i comuni sono distinti tra loro e gli altri $e_i$ non stanno in $L$.

Quindi lo stato è completabile **se e solo se** non è ($k = 1$ e $E = L$): vietare i soli candidati che producono questo stato è **necessario e sufficiente** per RB4.

### 4.4 Niente scambio reciproco (RB8)

Si ha uno **scambio** quando $f(a) = b$ e $f(b) = a$. Un candidato $r$ è escluso se produce uno scambio subito, oppure se lo rende obbligato nei passi successivi. I casi sono tre:

$$S_0(g, r) \;\iff\; r \in G \;\wedge\; f(r) = g$$

*(scambio immediato: $r$ aveva già estratto $g$)*

$$S_a(g, r) \;\iff\; \lvert E' \rvert = 2 \;\wedge\; E' = L'$$

*(restano due estrattori che sono anche gli unici estraibili: $x$ non può estrarre $x$, quindi estrae $y$, e viceversa)*

$$S_b(g, r) \;\iff\; E' = \{x\} \;\wedge\; L' = \{y\} \;\wedge\; y \neq x \;\wedge\; f'(y) = x$$

*(resta un solo estrattore $x$, l'unico libero è $y$, e $y$ ha già estratto $x$)*

$$S(g, r) = S_0 \vee S_a \vee S_b, \qquad C_2(g) = \{\, r \in C_1(g) \mid \neg S(g, r) \,\}$$

### 4.5 Insieme finale e scelta (passi 3 e 4)

$$C(g) = \begin{cases} C_2(g) & \text{se } C_2(g) \neq \varnothing \\ C_1(g) & \text{altrimenti} \end{cases}$$

- Se $C(g) = \varnothing$ (e quindi $C_1(g) = \varnothing$): `NoRecipientAvailableError`.
- Altrimenti la strategia sceglie $r \in C(g)$ e il dominio registra $g \mapsto r$.

Il ripiego su $C_1$ è la formalizzazione di "**RB4 prevale su RB8**": uno scambio si accetta solo se è l'unico modo di non bloccare il gioco.

### 4.6 Che cosa garantiscono insieme

| Proprietà | Condizione |
|---|---|
| I1, I2, I3, I4 valgono dopo ogni estrazione | sempre, per costruzione di $C_0$ e delle precondizioni |
| Il gioco non si blocca per colpa di un'estrazione | sempre (§4.3) |
| Nessuno scambio reciproco | con $n \geq 3$, tutti gli iscritti presenti dall'inizio e nessuna rimozione (`dominio.md` §2) |

La terza garanzia è stata **verificata in modo esaustivo** per $3 \leq n \leq 7$ (§8); non ne è data una dimostrazione formale per ogni $n$, e il test di proprietà (§7) la controlla su molte partite casuali.

### 4.7 Lettura come grafo: catene e cicli

> Rappresentazione proposta in aula da Giovanni.

Si disegna ogni estrazione $g \mapsto f(g)$ come una freccia da $g$ a $f(g)$. Poiché ognuno estrae al più una volta (I3) ed è estratto al più una volta (I2), ogni persona ha al più una freccia uscente e al più una entrante. Il grafo è quindi fatto solo di due tipi di pezzi, disgiunti tra loro:

- **cicli chiusi**: $x_1 \to x_2 \to \dots \to x_\ell \to x_1$;
- **catene aperte**: $x_1 \to x_2 \to \dots \to x_\ell$, dove $x_1$ è libero (in $L$) e $x_\ell$ deve ancora estrarre (in $E$). Chi non è ancora coinvolto è una catena di una sola persona ($x_1 = x_\ell$, in $E \cap L$).

Ogni catena aperta ha esattamente un inizio libero e una fine che deve estrarre, quindi **$k$ è il numero di catene aperte**.

```mermaid
flowchart LR
    subgraph chiuso["ciclo chiuso"]
        A --> B --> C --> A
    end
    subgraph aperte["catene aperte (k = 2)"]
        D --> E
        F
    end
```

Il partecipante che estrae è sempre la fine di una catena, e il destinatario è sempre l'inizio di una catena. Un'estrazione può quindi fare solo due cose:

- **unire due catene**, se $r$ è l'inizio di un'altra catena (nell'esempio, $E \to F$ produce $D \to E \to F$);
- **chiudere la propria catena** in un ciclo lungo quanto la catena, se $r$ ne è l'inizio (nell'esempio, $E \to D$ chiude un ciclo da 2, cioè uno scambio).

A gioco finito non restano catene aperte: il risultato è un insieme di **cicli disgiunti**, ciascuno con almeno 3 persone. Fanno eccezione solo i cicli da 2 inevitabili (RB4 prevale su RB8). Nel grafo le regole diventano:

| Regola | Nel grafo |
|---|---|
| RB1 | nessun ciclo da 1 |
| RB8 | nessun ciclo da 2, se evitabile |
| RB4 | a fine gioco tutte le catene sono chiuse in cicli |

**La regola in una riga.** Sia $m$ il numero di persone **fuori dai cicli chiusi** (la somma delle lunghezze delle catene aperte). Unire due catene non cambia $m$; chiudere una catena di lunghezza $\ell$ lo porta a $m' = m - \ell$.

- Con $m' \geq 3$ il gioco si completa sempre senza scambi: basta unire tutte le catene aperte in un unico ciclo da $m'$ persone.
- Con $m' = 2$ l'unico modo di chiudere è un ciclo da 2: scambio obbligato.
- Con $m' = 1$ l'unica persona rimasta dovrebbe estrarre sé stessa: vicolo cieco.

Quindi:

$$C_1(g) = \{\, r \in C_0(g) \mid m' \neq 1 \,\}$$

$$C_2(g) = \{\, r \in C_1(g) \mid g \mapsto r \text{ non chiude un ciclo da 2} \;\wedge\; m' \neq 2 \,\}$$

È la regola generale di §4.0 vista sul grafo. Le condizioni di §4.3–4.4 ne sono i casi:

| Condizione | Nel grafo |
|---|---|
| $U$ (regola dell'ultimo) | resta una sola persona fuori dai cicli ($m' = 1$) |
| $S_0$ (scambio immediato) | l'estrazione chiude un ciclo da 2 |
| $S_a$ (due estrattori, unici liberi) | restano fuori due persone isolate ($m' = 2$, due catene da 1) |
| $S_b$ (un estrattore, l'unico libero lo ha estratto) | resta fuori una catena da 2 ($m' = 2$, una catena da 2) |

Le due formulazioni danno gli stessi candidati in tutti gli stati possibili fino a 6 partecipanti (§8).

**Perché è utile.**

- Si disegna alla lavagna, una freccia per estrazione.
- Spiega perché il pericolo arriva solo alla fine: unire catene non cambia $m$, e i problemi nascono solo quando $m$ scende sotto 3.
- Spiega la rimozione (`dominio.md` §3): togliere una persona spezza il suo ciclo o la sua catena in una catena aperta. Chi la aveva estratta torna fine di una catena e deve estrarre di nuovo; se restano $m = 1$ persone fuori dai cicli, il gioco non è completabile (`NOT_COMPLETABLE`).
- Dà il criterio di test più semplice per una partita completa: **solo cicli, ciascuno con almeno 3 persone** (§7).

Per l'implementazione restano preferibili le condizioni di §4.3–4.4: sono confronti tra insiemi, mentre calcolare $m$ richiede di percorrere le catene.

## 5. Esempi svolti

### 5.1 Tre partecipanti: A, B, C

Stato iniziale: $E = L = \{A, B, C\}$, $k = 3$.

| Passo | Estrae | $E$ | $L$ | $C_0$ | Scartati | Candidati finali |
|---|---|---|---|---|---|---|
| 1 | A | $\{A,B,C\}$ | $\{A,B,C\}$ | $\{B, C\}$ | nessuno | $\{B, C\}$ |

Supponiamo che A estragga B. Stato: $E = \{B, C\}$, $L = \{A, C\}$.

| Passo | Estrae | $E$ | $L$ | $C_0$ | Valutazione | Candidati finali |
|---|---|---|---|---|---|---|
| 2 | B | $\{B,C\}$ | $\{A,C\}$ | $\{A, C\}$ | $r=A$: $E'=\{C\}=L'$, vietato da $U$ (resterebbe C che può estrarre solo sé stesso). $r=C$: $E'=\{C\}$, $L'=\{A\}$, nessuna regola scatta | $\{C\}$ |

B estrae C. Stato: $E = \{C\}$, $L = \{A\}$.

| Passo | Estrae | $E$ | $L$ | $C_0$ | Valutazione | Candidati finali |
|---|---|---|---|---|---|---|
| 3 | C | $\{C\}$ | $\{A\}$ | $\{A\}$ | $E'=\varnothing$: nessuna regola scatta | $\{A\}$ |

Risultato: $A \to B \to C \to A$, un ciclo di lunghezza 3 senza scambi.

**Come grafo (§4.7).** Dopo $A \to B$ ci sono la catena $A \to B$ e la catena isolata C, con $m = 3$. Al passo 2, $B \to A$ chiuderebbe un ciclo da 2 e lascerebbe fuori solo C ($m' = 1$); $B \to C$ unisce le catene in $A \to B \to C$. Al passo 3, $C \to A$ chiude un ciclo da 3 ($m' = 0$).

### 5.2 Cinque partecipanti: la regola $S_a$

Dopo $A \to B$ e $B \to C$, tocca a C: $E = \{C, D, E\}$, $L = \{A, D, E\}$, quindi $C_0(C) = \{A, D, E\}$.

| Candidato $r$ | $E'$ | $L'$ | Esito |
|---|---|---|---|
| A | $\{D, E\}$ | $\{D, E\}$ | $\lvert E' \rvert = 2$ e $E' = L'$: **$S_a$**, D ed E potrebbero solo estrarsi a vicenda → scartato (il giro $A \to B \to C \to A$ si chiuderebbe lasciandoli soli) |
| D | $\{D, E\}$ | $\{A, E\}$ | nessuna regola scatta |
| E | $\{D, E\}$ | $\{A, D\}$ | nessuna regola scatta |

$C_2 = \{D, E\}$: C estrae D o E. Il percorso termina con un unico ciclo di lunghezza 5, ad esempio $A \to B \to C \to D \to E \to A$.

**Come grafo (§4.7).** Prima dell'estrazione di C ci sono la catena $A \to B \to C$ e le catene isolate D ed E, con $m = 5$. $C \to A$ chiude un ciclo da 3 e lascia fuori 2 persone ($m' = 2$): scambio obbligato. $C \to D$ o $C \to E$ uniscono catene e lasciano $m' = 5$.

### 5.3 Due partecipanti: il ripiego su $C_1$

$n = 2$: A e B, $E = L = \{A, B\}$. Quando A estrae, $C_0 = \{B\}$. Dopo $A \to B$ si ha $E' = \{B\}$, $L' = \{A\}$:

- $U$ non scatta ($E' \neq L'$), quindi $C_1 = \{B\}$;
- $S_b$ scatta: $x = B$, $y = A$, $y \neq x$ e $f'(A) = B = x$. B potrà solo estrarre A. Quindi $C_2 = \varnothing$.

Si ripiega su $C_1 = \{B\}$ e lo scambio è ammesso (RB4 prevale su RB8, come documentato in `dominio.md` §2).

**Come grafo (§4.7).** Con due partecipanti $m = 2$ fin dall'inizio: l'unico ciclo possibile è quello da 2.

## 6. Casi limite

| Situazione | Effetto |
|---|---|
| $n = 1$ | $C_0 = \varnothing$: `NoRecipientAvailableError` |
| $n = 2$ | lo scambio reciproco è inevitabile e ammesso (§5.3) |
| Rimozione di un partecipante $x$ | si tolgono da $f$ le coppie che coinvolgono $x$ e si toglie $x$ da $P$; $\lvert E \rvert = \lvert L \rvert$ continua a valere. Il nuovo stato può essere un vicolo cieco ($k = 1$, $E = L$): `dominio.md` §3 lo segnala come rischio `NOT_COMPLETABLE` |
| Iscrizione tardiva (estrazioni aperte) | il nuovo partecipante entra sia in $E$ sia in $L$ ($k$ cresce di 1) e può creare un vicolo cieco o uno scambio inevitabile. Resta il punto aperto Q3 di `requisiti.md` |

Dopo una rimozione o un'iscrizione tardiva le garanzie di §4.6 sulla non esistenza di scambi **non valgono più**; quella sul vicolo cieco vale per ogni **estrazione** a partire dallo stato corrente, ma non può evitare uno stato già bloccato.

## 7. Come si collega ai test

| Cosa si verifica | Regola |
|---|---|
| Dopo ogni estrazione $f(g) \neq g$, $f$ iniettiva, $G, R \subseteq P$ | I1–I4 (§4.2) |
| Con $n = 3$ l'ordine A, B, C produce i candidati dell'esempio §5.1 | regola dell'ultimo (§4.3) |
| Con $n = 5$, dopo $A \to B$, $B \to C$, C non può estrarre A | $S_a$ (§4.4) |
| Con $n = 2$ lo scambio è ammesso | ripiego su $C_1$ (§4.5) |
| Con molti seed casuali ($n \geq 3$) la partita arriva sempre in fondo e il risultato è fatto **solo di cicli con almeno 3 persone** | proprietà complessiva (§4.6, §4.7) |

La strategia `RecipientChooser` si testa a parte, con un generatore a seme fisso (`dominio.md` §5): i test del dominio non dipendono dal modo in cui si sceglie tra i candidati, perché ogni candidato è già valido.

## 8. Verifica e copertura dei casi

Le affermazioni di questo documento sono state controllate con una **simulazione esaustiva**: per ogni numero di partecipanti si esplorano tutti gli ordini in cui possono estrarre e tutte le scelte possibili tra i candidati.

| Verifica | Risultato |
|---|---|
| Partite dall'inizio, $3 \leq n \leq 7$ | nessun vicolo cieco, nessuno scambio reciproco |
| $n = 2$ | lo scambio è l'unico esito (ammesso, §5.3) |
| Forma generale (§4.0) contro condizioni concrete (§4.3–4.4), **tutti** gli stati possibili, $n \leq 6$ | stessi candidati in ogni stato (14.537 casi) |
| Lettura come grafo (§4.7) contro condizioni concrete (§4.3–4.4), **tutti** gli stati possibili, $n \leq 6$ | stessi candidati in ogni stato (14.537 casi) |

Copertura: la regola copre ogni estrazione. **Non** copre gli stati creati da una rimozione o da un'iscrizione tardiva, che possono essere già bloccati o con uno scambio obbligato prima di qualsiasi estrazione (§6): nessuna regola di estrazione può rimediare, ed è il tema delle questioni aperte Q2 e Q3.
