# Requisiti e analisi funzionale

> Bozza per la discussione in aula. Le ambiguità non risolte sono raccolte in fondo (§7): vanno chiuse **prima** di scrivere le spec.

## 1. Descrizione

Applicazione web per il gioco del "Secret Santa". I partecipanti si iscrivono; quando le estrazioni sono aperte, ciascun partecipante estrae a sorte il nome di un altro partecipante, a cui farà un regalo di Natale. Un amministratore governa le fasi del gioco.

## 2. Attori

| Attore | Descrizione |
|---|---|
| **Partecipante** (`Participant`) | Persona iscritta al gioco. Estrae un destinatario e può consultare il proprio. |
| **Amministratore** (`Admin`) | Utente unico, predefinito nel sistema (non si registra). Apre/chiude iscrizioni ed estrazioni, rimuove partecipanti. |

## 3. Casi d'uso

```mermaid
flowchart LR
    P([Partecipante])
    A([Admin])
    P --- UC1[UC1 Iscriversi]
    P --- UC2[UC2 Estrarre il destinatario]
    P --- UC3[UC3 Consultare il proprio destinatario]
    A --- UC4[UC4 Aprire/chiudere le iscrizioni]
    A --- UC5[UC5 Aprire/chiudere le estrazioni]
    A --- UC6[UC6 Rimuovere un partecipante]
    A --- UC7[UC7 Vedere l'elenco dei partecipanti]
```

| ID | Caso d'uso | Precondizioni | Esito |
|---|---|---|---|
| UC1 | Iscriversi | Iscrizioni aperte; nome non già in uso | Il partecipante è registrato |
| UC2 | Estrarre il destinatario | Estrazioni aperte; il partecipante non ha già estratto | Al partecipante è assegnato un destinatario |
| UC3 | Consultare il proprio destinatario | Il partecipante ha già estratto | Mostra il destinatario assegnato |
| UC4 | Aprire/chiudere le iscrizioni | Admin autenticato | Cambia `registration_open` |
| UC5 | Aprire/chiudere le estrazioni | Admin autenticato | Cambia `draw_open` |
| UC6 | Rimuovere un partecipante | Admin autenticato | Il partecipante esce dal gioco (vedi §7, Q2) |
| UC7 | Vedere l'elenco dei partecipanti | Admin autenticato | Elenco con stato di ciascuno (ha estratto sì/no) |

## 4. Regole di business

- **RB1 – Nessun auto-regalo:** un partecipante non può estrarre se stesso.
- **RB2 – Un solo regalo per destinatario:** ogni partecipante può essere estratto da al più un altro partecipante.
- **RB3 – Una sola estrazione per partecipante:** chi ha già estratto non può estrarre di nuovo.
- **RB4 – Completezza:** al termine del gioco ogni partecipante attivo ha un destinatario e ogni partecipante attivo è destinatario di qualcuno. L'estrazione non deve mai condurre a una situazione senza via d'uscita (es. l'ultimo partecipante che può estrarre solo se stesso).
- **RB5 – Esclusi:** un partecipante rimosso dall'admin non può estrarre e non può essere estratto.
- **RB6 – Stati indipendenti:** iscrizioni ed estrazioni sono due interruttori indipendenti. In particolare, le estrazioni possono essere aperte mentre le iscrizioni sono ancora aperte.
- **RB7 – Admin predefinito:** esiste un solo admin, con credenziali configurate nel sistema; non è un partecipante e non può essere iscritto o estratto.

## 5. Stato del gioco

Due variabili booleane indipendenti, quindi quattro stati possibili:

| `registration_open` | `draw_open` | Significato |
|---|---|---|
| no | no | Gioco chiuso (stato iniziale) |
| sì | no | Raccolta iscrizioni |
| sì | sì | Iscrizioni ed estrazioni aperte insieme |
| no | sì | Solo estrazioni |

```mermaid
stateDiagram-v2
    [*] --> Chiuso
    Chiuso --> Iscrizioni: apri iscrizioni
    Iscrizioni --> Chiuso: chiudi iscrizioni
    Chiuso --> Estrazioni: apri estrazioni
    Estrazioni --> Chiuso: chiudi estrazioni
    Iscrizioni --> IscrizioniEEstrazioni: apri estrazioni
    IscrizioniEEstrazioni --> Iscrizioni: chiudi estrazioni
    Estrazioni --> IscrizioniEEstrazioni: apri iscrizioni
    IscrizioniEEstrazioni --> Estrazioni: chiudi iscrizioni
```

## 6. Requisiti non funzionali

- Applicazione web: backend Python (FastAPI), frontend React.
- Nessuna persistenza durevole richiesta all'inizio (dati in memoria), ma sostituibile (vedi `guidelines.md`).
- L'estrazione deve restare corretta anche con richieste concorrenti (RB2, RB3).
- Autenticazione admin minimale (credenziali predefinite); nessuna gestione utenti per i partecipanti oltre a quanto deciso in Q1.

## 7. Questioni aperte (da decidere in aula)

| ID | Domanda | Proposta di partenza |
|---|---|---|
| Q1 | Come si identifica un partecipante per estrarre e per consultare il proprio destinatario (senza password)? | All'iscrizione riceve un codice personale da conservare |
| Q2 | Cosa succede se l'admin rimuove un partecipante **dopo** che sono iniziate le estrazioni? Chi lo aveva estratto resta senza destinatario? Chi lo aveva come destinatario? Il grafo resta valido? | Da discutere: è il caso limite più importante del progetto |
| Q3 | Un nuovo iscritto durante le estrazioni aperte: come garantire RB4? | Da discutere insieme a Q2 |
| Q4 | L'admin può vedere chi ha estratto chi? | No: solo se ha estratto o meno, per preservare il segreto |
| Q5 | Si può rimuovere un partecipante a iscrizioni/estrazioni chiuse? | Sì, in qualsiasi stato |
