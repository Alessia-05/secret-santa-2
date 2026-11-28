# Tasks

## 1. Strategia di scelta

- [ ] 1.1 Creare in `src/backend/app/domain/` il `Protocol` `RecipientChooser` e `RandomRecipientChooser` (con `random.Random` opzionale); verificare con test pytest che la casuale con seme fisso restituisca sempre un elemento della lista e sia ripetibile (`recipient-draw`: Scelta del destinatario sostituibile)
- [ ] 1.2 Aggiungere a `Game` il parametro opzionale per la strategia (predefinita: casuale); verificare con un test pytest che `Game()` senza argomenti continui a funzionare (compatibilità con `domain-core`)

## 2. Estrazione

- [ ] 2.1 Creare `Assignment` (immutabile) e gli errori `DrawClosedError`, `ParticipantNotFoundError`, `AlreadyDrewError`, `NoRecipientAvailableError`; verificare con un test pytest che l'import avvenga senza dipendenze da framework
- [ ] 2.2 Implementare `Game.draw(giver_id)` con le precondizioni (estrazioni aperte, partecipante presente, non già estratto); verificare con test pytest per estrazioni chiuse, partecipante sconosciuto e seconda estrazione (`recipient-draw`: Estrazione a estrazioni aperte, Una sola estrazione per partecipante)
- [ ] 2.3 Calcolare i candidati escludendo sé stesso e chi è già stato estratto; verificare con test pytest di RB1 e RB2 con una strategia semplice definita nel test (sceglie il primo candidato) (`recipient-draw`: Nessun auto-regalo, Un solo estrattore per destinatario)
- [ ] 2.4 Introdurre il metodo privato della regola dell'ultimo e usarlo per filtrare i candidati; verificare con un test pytest che nello scenario A→B il candidato "A" sia scartato per B, e con il caso di un solo partecipante (`recipient-draw`: Estrazione senza vicoli ciechi, Nessun destinatario disponibile)
- [ ] 2.5 Verificare con test pytest parametrizzati (N = 2, 3, 5, ordini di estrazione diversi, strategia casuale con più semi) che ogni partita termini con assegnazione completa e invarianti I1–I3 rispettate (`recipient-draw`: Gioco completo con più partecipanti)
- [ ] 2.6 Aggiungere `is_started()` e la consultazione (`receiver_of`, elenco delle estrazioni in sola lettura); verificare con test pytest di UC3 e UC7 (`recipient-draw`: Consultazione delle estrazioni)

## 3. Rimozione

- [ ] 3.1 Implementare `Game.remove(participant_id)` (riusando `ParticipantNotFoundError`) senza estrazioni coinvolte; verificare con test pytest di rimozione semplice, sconosciuto, rimosso non più estraibile e rimozione a estrazioni chiuse (`participant-removal`: Rimozione di un partecipante)
- [ ] 3.2 Annullare le estrazioni di cui il rimosso è `giver` o `receiver`; verificare con test pytest dei tre scenari di RF1 (aveva estratto, era stato estratto, nuova estrazione dopo l'annullamento) (`participant-removal`: Annullamento delle estrazioni del partecipante rimosso)
- [ ] 3.3 Creare `RemovalBlockedError` e verificare la regola dell'ultimo sullo stato risultante, solo se `is_started()`, calcolando prima e applicando dopo; verificare con test pytest di blocco (con stato invariato), di rimozione consentita prima dell'inizio e di rimozione che lascia il gioco completabile (`participant-removal`: Rimozione atomica e bloccata se il gioco non sarebbe completabile)

## 4. Verifica di integrazione

- [ ] 4.1 Eseguire `docker compose run --rm backend pytest` e verificare che tutti i test, anche quelli di `domain-core`, passino
- [ ] 4.2 Verificare con `grep -rn "fastapi\|sqlalchemy" src/backend/app/domain/` che il dominio non importi framework (nessun risultato atteso)
