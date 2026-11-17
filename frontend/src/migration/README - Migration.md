Migrations-System Aufschriebe

**STATUS (17.11.2026)**
`CURRENT_SCHEMA_VERSION = 5`.
`v4 → v5` skaliert die Skill-Werte in `hgc-skilltrees`: Mastery ×10
(0–10.000), XP ×0,8 (0–3.000). Beide Faktoren erhalten die erreichte
Stufe exakt; gebuchte Skill-Mengen in `hgc-workout-statistics`
(Snapshot, Einheit, `checks[]`) werden mit denselben Faktoren skaliert.
`v3 → v4` ergänzt die Musikbibliothek (Ordnerpfad, Metadaten, Tags,
Playlists).

**STATUS (27.10.2026)**
V0.3 umgesetzt: `CURRENT_SCHEMA_VERSION = 3`.
`v2 → v3` ergänzt in der Video Library bei jedem Video ein `tags`-Array
(leer, falls noch nicht vorhanden). Vorhandene Tags bleiben unangetastet.
Die Merge-Basis (`sync.lastSyncedData`) wird wie bei v1 → v2 mit
angehoben. Beide Library-Formen (Array und `{videos: [...]}`) werden
unterstützt.

V0.2 umgesetzt: `CURRENT_SCHEMA_VERSION = 2`.
`v1 → v2` hebt die Store-Daten des Ernährungstagebuchs an: Der
Tagebuch-Eintrag bekommt eine eigene `id` (UUID) und die
Lebensmittel-Referenz zieht nach `foodId`. Nötig für den Sync-Merge,
der Array-Einträge über `id` paart (zwei Einträge desselben
Lebensmittels am selben Tag hätten sonst dieselbe `id`).
Zugleich wird die Merge-Basis (`sync.lastSyncedData`) mit angehoben,
damit der nächste Sync nicht über Schema-Grenzen hinweg vergleicht.

V0.1 umgesetzt: `CURRENT_SCHEMA_VERSION = 1`.
Die erste Migration `v0 → v1` wandelt alte Bestandsdaten (nacktes JSON) beim Laden automatisch in das Envelope-Format um. Neu ist die Hülle, nicht die Store-Daten.

**STRUKTUR**
```text
Daten-Schema-Version wird geändert:
migration/migrationService.js
migration/versions/vx-vx
kümmern sich zusammen drum

Seed-Version wird geändert:
SkillTrees: Neuer Seed wird als neuer SkillTree angelegt (keine Überschreibung)
VideoLibrary: `seedVersion` im gespeicherten Store. Neue Videos werden
hinzugefügt, neue Seed-Tags bei bestehenden Videos ergänzt (keine
Überschreibung vorhandener Tags). Bei Seed-Änderungen
`DATA_VIDEO_LIBRARY_VERSION` erhöhen.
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
│   ├── README - Migration.md
│   ├── migrationService.js      CURRENT_SCHEMA_VERSION, MIGRATIONS-Kette,
│   │                            detectSchemaVersion(), migrate()
│   └── versions/
│       ├── v0-to-v1.js          Altdaten (nacktes JSON) → Envelope
│       ├── v1-to-v2.js          Tagebuch-Eintrag id → id + foodId
│       ├── v2-to-v3.js          Video Library: tags-Array ergänzen
│       ├── v3-to-v4.js          Musikbibliothek: Metadaten/Tags/Playlists
│       └── v4-to-v5.js          Skilltrees: Mastery 10.000 / XP 3.000

Store-Wissen, das die Migration nutzt (eine Quelle für Store + Migration):
src/stores/nutrition/nutritionDiaryMigration.js
    migrateDiary(), createDeterministicIdFactory()

Zusammengehörig:
src/services/storage/storageKeys.js   Key-Registry (die 10 Storage-Keys)
src/services/storage/storageService.js  liest/schreibt, erkennt Migrationsbedarf,
                                        speichert erst NACH Erfolg
```

**Envelope (ab v1)**:
```text
{
  schemaVersion: 1,
  data:    <kompletter, unveränderter Store-Datenstand>,
  sync:    { deviceId, updatedAt, lastSyncedAt, lastSyncedRevision }
}

- data ist exakt der alte Datenstand -> keine Umbauten in den Stores nötig
- sync-Metadaten werden beim Speichern geschützt (lastSynced*) und updatedAt aktualisiert
- deviceId lebt unter "hgc-device-id" AUSSERHALB der Key-Registry:
  nie exportieren, nie synchronisieren (sonst zwei Geräte mit derselben ID)
```

**Migrationsablauf**:
```text
1. storageService liest den rohen String aus localStorage
2. JSON.parse auf einer KOPIE – der Original-String bleibt unangetastet
3. schemaVersion erkennen (Envelope mit ganzzahliger schemaVersion + data → v; alles andere → 0)
4. Vergleich: gespeicherte Version < aktuelle Version?
5. JA = MigrationService-Kette chronologisch: v0 → v1 → v2 → ...
6. MigrationService gibt die Envelope in aktueller Version zurück
   (wirft bei Fehlern: Kette unvollständig / Version nicht erhöht / zu neue Version)
7. storageService speichert erst NACH Erfolg die neue Struktur
8. Daten gehen an die Anwendung zurück
9. Nutzer arbeitet mit aktuellem Datenmodell
```

**Sicherheitsregeln (im Code erzwungen)**:
```text
- Migration fehlschlagen → Originale bleiben unangetastet, App erhält die
  Rohdaten best-effort, KEIN Schreibzugriff
- gespeicherte Version NEUER als die App → nur lesen, nie überschreiben
  (gilt auch beim Speichern: eine neuere version wird nie heruntergeschrieben)
- Speichern nach Migration fehlgeschlagen → Originale bleiben liegen,
  migrierte Daten gelten zumindest für diese Sitzung
- Neue Migration bauen: versions/vx-to-v(x+1).js anlegen,
  in migrationService.js an die Kette ANHÄNGEN, CURRENT_SCHEMA_VERSION erhöhen.
  Niemals alte Ketteneinträge ändern oder entfernen.
```

**Schema-Migration ≠ Seed-Migration**:
```text
Schema-Migration (dieses System) → Hülle/Struktur der gespeicherten Daten
                                   (z.B. nackt → Envelope, neue Pflichtfelder)

Store-Interne Seed-Logik          → WELCHE Daten geliefert werden:
(im jeweiligen Store)               Skilltree migrateState(), Video-Library
                                    Array-Backwards-Compat, Seed-Merges.
                                    Bleibt im Store, wird NICHT hierher gezogen.
```

**Migrationsablauf-Kontext für Migrationen**:
```text
migrate(value, { deviceId, now, key })
- value:    frisches parse-Ergebnis
- context:  Device-ID und Zeitstempel für Migrationen,
            die Sync-Meta brauchen (v0 → v1 setzt deviceId/updatedAt)
- key:      Storage-Key des Bereichs. Nötig, damit eine GLOBALE Migration
            die Store-spezifischen Änderungen zuordnen kann
            (v1 → v2 hebt z.B. nur hgc-nutrition an). Alle Aufrufer
            (storageService, syncService, fullBackupService) reichen ihn durch.
```
