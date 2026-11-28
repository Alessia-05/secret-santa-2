# Spec Delta

## Purpose

Descrive la rimozione di un partecipante da parte dell'admin, l'annullamento delle estrazioni che lo coinvolgono e i casi in cui la rimozione è bloccata.

## ADDED Requirements

### Requirement: Rimozione di un partecipante
Il gioco SHALL permettere di rimuovere un partecipante iscritto, in qualsiasi stato delle fasi di iscrizione ed estrazione; il partecipante rimosso non risulta più tra i partecipanti e non può estrarre né essere estratto (UC6, RB5).

#### Scenario: Rimozione senza estrazioni coinvolte
- **GIVEN** "Anna", "Luca" e "Marta" sono iscritti, le estrazioni sono chiuse e nessuno ha estratto
- **WHEN** si rimuove "Marta"
- **THEN** "Marta" non risulta più tra i partecipanti e "Anna" e "Luca" restano iscritti (UC6, RB5)

#### Scenario: Partecipante sconosciuto
- **WHEN** si rimuove una persona non iscritta
- **THEN** la rimozione è rifiutata con un errore e il gioco non cambia (UC6)

#### Scenario: Rimosso non più estraibile
- **GIVEN** le estrazioni sono aperte, "Anna", "Luca", "Marta" e "Paolo" sono iscritti e "Paolo" è stato rimosso
- **WHEN** "Anna" estrae
- **THEN** il suo destinatario non è "Paolo" (RB5)

### Requirement: Annullamento delle estrazioni del partecipante rimosso
Rimuovendo un partecipante X, il gioco SHALL annullare l'estrazione fatta da X, che libera il suo destinatario, e l'estrazione in cui X era stato estratto da un altro partecipante, che torna senza destinatario (RF1).

#### Scenario: Rimosso aveva estratto
- **GIVEN** "Anna" ha estratto "Luca", "Luca" ha estratto "Marta" e "Marta" ha estratto "Anna"
- **WHEN** si rimuove "Anna"
- **THEN** l'estrazione Anna→Luca è annullata e "Luca" torna disponibile per essere estratto (RF1)

#### Scenario: Rimosso era stato estratto
- **GIVEN** "Anna" ha estratto "Luca", "Luca" ha estratto "Marta" e "Marta" ha estratto "Anna"
- **WHEN** si rimuove "Anna"
- **THEN** l'estrazione Marta→Anna è annullata e "Marta" risulta senza destinatario (RF1)

#### Scenario: Nuova estrazione dopo l'annullamento
- **GIVEN** le estrazioni sono aperte e, dopo la rimozione di "Anna" nel caso precedente, "Marta" è senza destinatario
- **WHEN** "Marta" estrae
- **THEN** ottiene un destinatario valido tra gli iscritti rimasti, nel rispetto di RB1–RB4 (RF1)

### Requirement: Rimozione atomica e bloccata se il gioco non sarebbe completabile
Se il gioco è già iniziato, cioè esiste almeno un'estrazione oppure le estrazioni sono aperte, il gioco SHALL rifiutare la rimozione con un errore quando, dopo la rimozione e l'annullamento delle estrazioni coinvolte, resterebbe un solo partecipante che deve ancora estrarre ed è anche l'unico che può ancora essere estratto; in tal caso lo stato del gioco SHALL rimanere invariato (RF1).

#### Scenario: Rimozione bloccata
- **GIVEN** "Anna" ha estratto "Luca" e "Luca" ha estratto "Anna"
- **WHEN** si rimuove "Anna"
- **THEN** la rimozione è rifiutata con un errore, "Anna" e "Luca" restano iscritti e le due estrazioni restano valide (RF1)

#### Scenario: Rimozione bloccata a estrazioni aperte senza estrazioni
- **GIVEN** le estrazioni sono aperte, "Anna" e "Luca" sono iscritti e nessuno ha estratto
- **WHEN** si rimuove "Luca"
- **THEN** la rimozione è rifiutata con un errore e "Luca" resta iscritto (RF1)

#### Scenario: Rimozione consentita prima dell'inizio del gioco
- **GIVEN** le estrazioni sono chiuse, nessuno ha estratto e "Anna" e "Luca" sono iscritti
- **WHEN** si rimuove "Luca"
- **THEN** "Luca" è rimosso e "Anna" resta l'unica iscritta (RF1)

#### Scenario: Rimozione consentita quando il gioco resta completabile
- **GIVEN** "Anna" ha estratto "Luca", "Luca" ha estratto "Marta" e "Marta" ha estratto "Anna"
- **WHEN** si rimuove "Marta"
- **THEN** la rimozione riesce, le estrazioni di "Marta" sono annullate e "Luca" può estrarre di nuovo (RF1)
