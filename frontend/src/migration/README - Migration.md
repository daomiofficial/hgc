Migrations-System Aufschriebe

**STRUKTUR**
```text
Daten-Schema-Version wird geändert:
migration/migrationService.js
migration/versions/vx-vx
kümmern sich zusammen drum

Seed-Version wird geändert:
SkillTrees: Neuer Seed wird als neuer SkillTree angelegt (keine Überschreibung)
VideoLibrary: Pakete -> z.B. Yoga Basics V2 -> [Später] [Paket integrieren] -> Neue Videos werden hinzugefügt (keine Überschreibung)
-> vorhandenes kann nicht überschrieben werden, wenn der Nutzer eigene Daten pflegt oder Seed-Daten verändert hat. Das ist seine Welt. Die fassen wir nicht an.
```

**Versionstypen**:
```text
A. App-Version            (Frontend, PWA, Services)
B. Daten-Schema-Version   (Datenmodell/Datenstruktur Version)
C. Seed-Version           (Version der mitgelieferten Seed-Daten)

-> Empfehlung: Eine globale Datenschema-Version,
nicht pro Datenmodell (wegen Pflegeaufwand)

Beispiel:
statisics bekommt 'duration'
workouts bekommt 'duration'
todos bekommen contentBlock: []
-> nicht separate migration: statistics-v1-v2, workouts-v3-v4 & todos-v2-v3
-> sondern: nur ein v1-v2, wo alle zusammen migriert werden
```

**Datenpunkte**:
```text
src/migration/
│   ├── migrationService.js
│   ├── v1-v2.js
│   ├── v2-v3.js
│   ├── v3-v4.js
│   └── ...
```

**Migrationsablauf**:
```text
1. storageService lädt Daten aus localStorage
2. storageService liest schemaVersion
3. Vergleich: gespeicherte Version < aktuelle Version?
4. JA = MigrationService wird aufgerufen
5. MigrationService:
   v1 → v2
   v2 → v3
   v3 → v4
   ...
6. MigrationService gibt migrierte Daten zurück
7. storageService speichert die neue Datenstruktur
   mit aktueller schemaVersion
8. Daten werden an die Anwendung zurückgegeben
9. Nutzer arbeitet mit aktuellem Datenmodell
```
