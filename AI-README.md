# HGC — AI Project README
**Human Growth Club · Technischer Projektkontext für zukünftige AI-Chats**

> Zweck dieser Datei: Einen neuen Chat schnell und zuverlässig in den aktuellen Stand des HGC-Projekts einführen, damit Architekturentscheidungen, technische Konventionen und offene Arbeiten nicht jedes Mal neu erklärt werden müssen.
>
> **Wichtig:** Dieses Dokument basiert auf bisherigen Gesprächen und ausgewählten Codeausschnitten, nicht auf einem vollständigen Audit des aktuellen Repositorys. Es unterscheidet deshalb zwischen bestätigten Informationen, geplanten Entscheidungen und Punkten, die anhand des aktuellen Codes geprüft werden müssen.

---

## 1. Arbeitsweise für zukünftige AI-Chats

### Rolle
Arbeite als pragmatischer technischer Sparringspartner („Tech Bruder“): präzise, direkt, lösungsorientiert und mit Blick auf Wartbarkeit und Fehleranfälligkeit.

### Zusammenarbeit
- Bei Änderungen an bestehendem Code zuerst den vorhandenen Code und seine Einbindung berücksichtigen.
  - Genau angeben, **welche Datei** betroffen ist und **wo** Code eingefügt oder ersetzt werden soll.
  - Wenn ein vollständiger Austausch sinnvoll ist, klar sagen, welchen alten Code der Nutzer entfernen soll.
  - Keine konkurrierenden Testlösungen oder veralteten Varianten stehen lassen.
  - Vor Änderungen auf Fehlerquellen, Seiteneffekte, Redundanz und unnötige Komplexität achten.
  - Nicht vorschnell abstrahieren. Architektur soll dem tatsächlichen Bedarf dienen.
  - Bei fehlendem Quellcode gezielt danach fragen, statt eine nicht passende Projektstruktur zu erfinden.
  - Nach Möglichkeit kleine, überprüfbare Schritte vorschlagen.
  - Keine unnötigen Nebenbaustellen aufmachen.

### Technische Leitlinien
- Bestehende lokale Nutzung und persistierte persönliche Daten haben hohen Stellenwert.
  - Datenmodelländerungen sollen nicht zum Löschen vorhandener Nutzerdaten führen.
  - Historische Datenformate sollen zentral migriert werden, nicht durch verstreute Versionsabfragen in Feature-Komponenten.
  - Cloud-Synchronisierung ist perspektivisch vorgesehen, aber derzeit bewusst nicht der unmittelbare Fokus.
  - Bei Architekturvorschlägen klar zwischen Ist-Zustand und Zielarchitektur unterscheiden.

---

## 2. Projektüberblick

**HGC** steht für **Human Growth Club**. Das Projekt ist eine Vue-/Quasar-basierte Web-App bzw. PWA für persönliches Wachstum, Wissensorganisation, Training und Selbstmanagement. Langfristig kann daraus auch ein Angebot für weitere Nutzer bzw. eine Community entstehen.

Die App ist lokal bereits sinnvoll nutzbar. Daten liegen derzeit überwiegend lokal. Eine Geräte-übergreifende Cloud-Synchronisierung ist geplant, wurde aber zugunsten von Stabilisierung und begrenzter verfügbarer Energie zurückgestellt.

### Bekannte Funktionsbereiche
- **Main Page:** Die Hauptseite des HGC ist eine Liste von Links: Die Werkzeuge (weiter unten) des Clubs, Spotify Podcasts, Musikchannels usw.
  - **About Page:** Eine kurze Seite die das HGC Community Projekt beschreibt (aktuell hauptsächlich alleine gepflegt, zusammen mit dir als Co-Worker. Danke!)
  - **Knowledge Pages:** Eine Inhaltverzeichnisähnliche Seite und einige Unterseiten die wie Posts aufgebaut sind, die Infos über verschiedene Themen darstellen (z.B. Breathwork, Meditation, NSDR), als easy Introduction für Wissensbegierte (ausbaufähig)
  - **Werkzeug: Video Library:** YouTube- und lokale Videos verwalten, filtern, sortieren und abspielen.
  - **Werkzeug: Workout Builder:** Videoabfolgen und Wiederholungen zusammenstellen, Vorlagen speichern und Workouts ausführen.
  - **Werkzeug: Skilltree:** Kompetenzen und Lernpfade als verknüpfte Knoten darstellen; Videos bzw. Inhalte an Skills hängen.
  - **Werkzeug: Statistics:** einfache Trainings- bzw. Nutzungsstatistiken.
  - **Werkzeug: RLG / Selbstmanagement / ToDo:** aus der früheren Website übernommene Funktionen wie Quests/Todos, Dailies und weitere persönliche Werkzeuge.
  - **Page Builder / Modul-Layout:** Fundament des RLG: Module auf Seiten zusammenstellen und konfigurieren.
  - **RLG-Tracker:** Modul des RLG - Zähler wo man Zahlen hoch und runter speichern kann (z.B. für High Score oder Schritte)
  - **RLG-Timer:** Modul des RLG - Timer mit Dauer, Nachricht, Countdown und Systembenachrichtigung.
  - **RLG-Quests:** Modul des RLG - Inspiriert von World of Warcraft oder Gothic Quest Log, soll eine spielerische TO-DO Liste anbieten, zum aufschreiben und sortieren von Aufgaben
  - **RLG-Dailies:** Modul des RLG - Inspiriert von Daily Quest, tägliche oder mehrmals die Woche Aufgaben, Wochenziele usw. sowie passende Darstellung um wöchentlichen Fortschritt zu tracken
  - **RLG-Notes:** Modul des RLG - Ein simpler Notizblock für Texte im RLG Builder
  - **RLG-Bar:** Modul des RLG - Ein Slider wo man einen Wert drauf anzeigen kann, mit Farben (z.B. Gesundheit, Bewegung, Mentales Level, XP, usw.)
  - **Werkzeug: WorldPeaceMap** Vue Flow Seite wo ich Stück für Stück eine Roadmap visualiere zu mehr Freiheit für die Menschen und Frieden auf der Welt

Die genaue aktuelle Modul- und Routenliste muss anhand des Repositorys verifiziert werden.

---

## 3. Technologie-Stack und Packages

### Bestätigte Basis
- **Vue 3** — UI-Framework; Composition API und `<script setup>` sind in den bekannten Komponenten im Einsatz.
  - **Quasar 2** — UI-Komponenten, CLI, Build und PWA-Konfiguration.
  - **Vite / Quasar CLI** — Entwicklungs- und Build-Tooling.
  - **Pinia** — State-Management-Stores.
  - **Vue Router** — Routing.
  - **Supabase JS** — Dependency vorhanden; Cloud-Funktionen/Synchronisierung sind noch nicht der aktuelle Schwerpunkt. Kann sein das man es irgendwann ersetzen muss wenn der user-traffic wirklich hoch wird.
  - **Vue Flow** — Skilltree-/Graph-Visualisierung.
  - **Dagre** — automatisches Layout für Graph-Knoten. (wird glaub aktuell gar nicht genutzt)
  - **D3** — Dependency vorhanden; konkreter aktueller Einsatz ist anhand des Codes zu prüfen. (aktuell auch nicht genutzt)
  - **vue-draggable-plus** — Drag-and-drop, unter anderem für sortierbare Skill-Content-Blöcke. (Viel genutzt für draggable Listen)
  - **vue-i18n** — Übersetzungen/Lokalisierung.
  - **Axios** — HTTP-Client. (aktuell kaum genutzt - da kein backend)
  - **Workbox** — PWA-Service-Worker; Quasar-Konfiguration nutzt `InjectManifest`.

### Bekannte Projektanforderungen
- In einem früheren `frontend/package.json`-Stand waren Node **>=22** und npm **>=10** angegeben.
  - Bekannte Scripts: `dev`, `build`, `build:pwa`, `lint`, `format`.
  - Vue 3.5 und Quasar 2.27 waren im damals betrachteten Paketstand enthalten. **Versionen vor einer Änderung immer aus dem aktuellen `package.json` prüfen.**

### Packages / konkrete Nutzung (bekannt)
| Package / Technologie | Bekannter Einsatz | Status |
|---|---|---|
| `vue` | Komponenten, Composition API, Lifecycle, Reaktivität | bestätigt |
| `quasar` | UI, `Notify`, `debounce`, CSS-Utilities | bestätigt |
| `pinia` | Stores | bestätigt |
| `@vue-flow/core` | Skilltree-Graph | bestätigt |
| `@vue-flow/background`, `@vue-flow/controls` | Vue Flow-Erweiterungen | im Paketkontext bekannt; konkreten Einsatz prüfen |
| `@dagrejs/dagre` / Dagre | Graph-Layout | Dagre bestätigt; exakter Import/Package-Name prüfen |
| `vue-draggable-plus` | Sortierung von Content-Blöcken | bestätigt |
| `vue-i18n` | Übersetzungen | bestätigt |
| `vue-router` | Routing | bestätigt |
| `axios` | HTTP | Dependency bestätigt; aktuelle Aufrufstellen prüfen |
| `@supabase/supabase-js` | spätere/optionale Backend-Anbindung | Dependency bestätigt; Nutzung prüfen |
| `d3` | projektweite Daten-/Visualisierungsfunktion möglich | Dependency bekannt; konkrete Verwendung prüfen |
| Workbox | PWA-Service-Worker | bestätigt |

**Nicht als vollständig behandeln:** Die Tabelle ist keine vollständige Package-Inventur. Für exakte Versionen und alle Dependencies gilt `frontend/package.json` als Quelle der Wahrheit.

---

## 4. Architektur und Datenhaltung

### Derzeitiger Zustand
- Die App ist lokal-first und lokal verwendbar.
  - Persistenz erfolgt in bekannten Bereichen über `localStorage` bzw. Store-eigene Speicherlogik.
  - Nicht jeder Datenbereich ist zwingend über denselben Storage-Service abstrahiert. Das muss im Repository geprüft werden.
  - Supabase ist als Dependency vorhanden; eine fertige, umfassende Synchronisationsarchitektur ist nicht bestätigt.

### Zielrichtung
Datenhaltung, Schema-Migration und fachliche Logik möglichst voneinander trennen:

```text
UI / Pages / Components
        ↓
Feature- bzw. Domain-Logik
        ↓
Stores / Services
        ↓
Storage-Adapter
        ↓
localStorage (aktuell)
```

Bei Laden persistierter Daten soll vor der Verwendung eine Validierung und gegebenenfalls Migration stattfinden:

Stand 2026/10 -> MigrationService ist aktuell in Entwicklung

```text
Persistenz lesen
      ↓
Daten prüfen
      ↓
schemaVersion ermitteln
      ↓
Migration ausführen, falls nötig
      ↓
aktuelles Datenmodell
      ↓
Store / Feature verwenden
```

Die konkrete Abgrenzung zwischen Store und Service ist noch anhand des bestehenden Codes zu dokumentieren. Nicht ungeprüft alle Stores in Services umwandeln.

---

## 5. Schema-Migration — Architekturentscheidung

Ein separates Dokument „HGC Migration System – README“ wurde bereits ausgearbeitet. Die folgenden Punkte geben dessen Architektur wieder.

### Grundprinzip
- Persistierte HGC-Daten erhalten eine `schemaVersion`.
  - Die App definiert eine `CURRENT_SCHEMA_VERSION`.
  - App-Version und Daten-Schema-Version sind unterschiedliche Dinge.
  - Migrationen werden beim Laden ausgeführt, nicht in normalen Feature-Services verteilt.
  - Migrationen laufen chronologisch und lückenlos: `v1 → v2 → v3`.
  - Jede Migration ist möglichst klein, deterministisch und nachvollziehbar.
  - Erfolgreich migrierte Daten werden gespeichert.
  - Eine gespeicherte Version, die neuer als die App-Version ist, darf nicht überschrieben werden.
  - User-Daten und Seed-Daten sind getrennt; Seed-Daten können bei Bedarf eine eigene `seedVersion` haben.

### Verantwortlichkeiten
**StorageService**
- persistente Daten laden und speichern,
  - Schema-Version bzw. Migrationsbedarf feststellen,
  - MigrationService aufrufen,
  - erst nach erfolgreicher Migration das Ergebnis persistieren.
  - Keine historische Transformationslogik enthalten.

**MigrationService**
- aktuelle Schema-Version kennen,
  - erforderliche Migrationen bestimmen,
  - Migrationen in richtiger Reihenfolge ausführen,
  - das aktuelle Datenmodell zurückgeben,
  - Version aktualisieren.

**Einzelmigration**
- ausschließlich eine definierte Datenstrukturänderung durchführen,
  - keine UI-Logik enthalten,
  - möglichst deterministisch und testbar sein.

### Geplante Struktur
```text
src/
└── migration/
    ├── README.md
    ├── migrationService.js
    ├── v1-to-v2.js
    ├── v2-to-v3.js
    └── ...
```

Eine Aufteilung nach Datenbereichen (z. B. `skilltree/`, `statistics/`, `todos/`) soll nur erfolgen, falls diese tatsächlich unabhängig versioniert werden müssen.

### Sicherheitsanforderung für die Implementierung
Migrationen zunächst auf einer Kopie der geladenen Daten ausführen. Erst wenn die gesamte Kette erfolgreich war, darf der StorageService das Ergebnis speichern. Bei Fehlern oder einer unbekannt neueren Schema-Version Originaldaten erhalten und Schreibvorgänge verhindern.

### Nächster konkreter Schritt
Den aktuellen StorageService bzw. die tatsächliche Lade-/Speicherstelle untersuchen. Danach den MigrationService passend zum echten Datenformat implementieren. Keine abstrakte Implementierung ohne Kenntnis des persistierten Root-Datenobjekts beginnen.

---

## 6. Bekannte Stores

Die Namen unten stammen aus konkreten Imports/Codeausschnitten. Sie sind **nicht** die vollständige Store-Liste.

| Store / Importname | Bekannter Bereich / Verantwortung | Hinweise |
|---|---|---|
| `useRLGSettingsStore` (`@/stores/RLG/settings-store`) | RLG-Einstellungen | u. a. `dense` in Komponenten verwendet |
| `useRLGPagesStore` (`@/stores/RLG/page-store`) | RLG-Seiten und Modul-Layout | `moduleLayout`, `saveStore()` bekannt |
| `useStoreQuestStatistics` (`@/stores/RLG/storeQuestStatistics`) | Quest-Statistiken | `loadStore()` in Quest-Komponente aufgerufen |
| `useStoreVideoLibrary` (`@/stores/workout/storeVideoLibrary`) | Video-Library-Daten und Filterzustand | `videos`, `selectedType`, `selectedCategory`, `selectedSort` bekannt |
| `useStoreWorkouts` (`@/stores/workout/storeWorkouts`) | Workouts / Vorlagen | in Video-Library-Komponente genutzt, u. a. zum Prüfen der Video-Verwendung |
| `useStoreWorkoutStatistics` (`@/stores/workout/storeWorkoutStatistics`) | Workout-Statistiken | in Video-Library-Komponente genutzt |

### Store-Inventur noch offen
Für jeden Store anhand des aktuellen Codes erfassen:
- State und dessen Shape,
  - Getters/Computeds,
  - Actions,
  - Persistenzmechanismus und Storage-Key,
  - Initialisierungs- und Ladezeitpunkt,
  - Abhängigkeiten zu anderen Stores/Services,
  - Verhalten bei fehlenden oder alten Daten.

---

## 7. Bekannte Services und Datenlogik

Eine vollständige zentrale Service-Inventur liegt noch nicht vor. Folgende Namen und Verantwortlichkeiten sind aus bisherigen Codeausschnitten bekannt:

| Name | Bekannte Aufgabe | Status / offene Prüfung |
|---|---|---|
| `dataService` (`@/data/RLG/dataService`) | RLG-Datenhelfer; stellt u. a. `getNewQuest()` bereit | Datei und weitere Exporte prüfen |
| `dataUtils` (`@/data/RLG/dataUtils`) | RLG-Datenutilities; `copyObject()` bekannt | Implementierung und weitere Exporte prüfen |
| `StorageService` | vorgesehene zentrale Persistenzabstraktion im Migrationskonzept | tatsächliche Implementierung/Datei noch nicht identifiziert |
| `MigrationService` | geplante Schema-Migrations-Orchestrierung | noch zu implementieren |
| `share-service` | geplanter/erörterter Share-Zugriff für Workout-Links | V0.1 lädt Workout anhand Share-ID aus statischem JSON; spätere Backend-Implementierung soll dieselbe Schnittstelle nutzen; aktuellen Code prüfen |

**Wichtig:** `dataService` ist nicht automatisch mit einem allgemeinen Backend- oder Storage-Service gleichzusetzen. Die Bezeichnungen in diesem Abschnitt sind keine Aussage, dass alle genannten Services bereits als eigenständige Dateien existieren.

---

## 8. Bekannte Utilities und Helper

| Utility / Funktion | Pfad / Bereich | Bekannte Aufgabe |
|---|---|---|
| `extractYouTubeId` | `@/utils/youtube` | YouTube-ID aus URL/Text extrahieren |
| `saveDirectoryHandle` | `@/utils/localFileSystem` | Directory Handle speichern |
| `loadDirectoryHandle` | `@/utils/localFileSystem` | gespeicherten Directory Handle laden |
| `verifyDirectoryPermission` | `@/utils/localFileSystem` | Berechtigung für lokalen Ordner prüfen |
| `getVideoFiles` | `@/utils/localFileSystem` | Videodateien ermitteln |
| `createVideoFileIndex` | `@/utils/localFileSystem` | Index lokaler Videodateien erstellen |
| `findMatchingVideoFile` | `@/utils/localFileSystem` | passende lokale Videodatei finden |
| `contentMaxWidth` | `@/utils/layoutUtils` | Layout-Breitenwert bereitstellen |
| `copyObject` | `@/data/RLG/dataUtils` | Objektkopie für RLG-Daten |
| `getNewQuest` | `@/data/RLG/dataService` | neues Quest-Datenobjekt erzeugen |
| `repetitionWidth` | Workout-Komponente, Helper-Region | dynamische Breite für Wiederholungsanzeige berechnen |
| `calculateDurationInSeconds` | Timer-Komponente | Stunden/Minuten/Sekunden in Gesamtsekunden umrechnen |

### Utility-Inventur noch offen
Die aktuelle `src/utils`, `src/data` und sonstige Helper-Struktur muss vollständig durchsucht werden. Pro Funktion sollten Zweck, Parameter, Rückgabewert, Seiteneffekte und aufrufende Bereiche dokumentiert werden. Inline-Helper nicht ohne Grund in globale Utilities verschieben.

---

## 9. Feature-Kontexte

### 9.1 Video Library

Bekannte Funktionalität:
- YouTube- und lokale Videos,
  - Suche und Filter nach Typ/Kategorie,
  - Sortierung, u. a. zuletzt hinzugefügt, Name A–Z, zuletzt verwendet, Kategorie und Typ,
  - Video hinzufügen/bearbeiten/löschen,
  - lokale Dateien über File System Access API, sofern unterstützt,
  - Zuordnung von Videos zu Workouts wird beim Löschen berücksichtigt.

Bekannte Kategorien aus einem Codeausschnitt:
`Mixed`, `Calisthenics`, `Yoga`, `Qi Gong`, `Dance`, `Breathwork`, `Meditation`, `Music`.

Bekannte Typen:
`bit`, `short`, `video`.

Bekannte lokale-Datei-Strategie:
- `showDirectoryPicker()` wird als Feature-Erkennung verwendet.
  - Directory Handles und Berechtigungen werden über `localFileSystem`-Utilities behandelt.
  - Auf Android ist `showDirectoryPicker()` für die Zielbrowser nicht zuverlässig verfügbar.
  - Für Browser ohne File System Access API wurde `webkitdirectory` als mögliche UX-Alternative diskutiert.
  - Die lokale Videomediathek kann sehr groß sein (im Gespräch ca. 11 GB). Eine vollständige Kopie in IndexedDB ist deshalb nicht ohne Weiteres sinnvoll.
  - Eine nutzerfreundliche Lösung für Android bzw. Browser ohne Directory Picker ist noch offen.

Bekannte Imports in einer Video-Library-Komponente:
```js
import { useStoreVideoLibrary } from '@/stores/workout/storeVideoLibrary'
import { useStoreWorkouts } from '@/stores/workout/storeWorkouts'
import { useStoreWorkoutStatistics } from '@/stores/workout/storeWorkoutStatistics'
import { extractYouTubeId } from '@/utils/youtube'
import {
  saveDirectoryHandle,
  loadDirectoryHandle,
  verifyDirectoryPermission,
  getVideoFiles,
  createVideoFileIndex,
  findMatchingVideoFile
} from '@/utils/localFileSystem'
```

### 9.2 Workout Builder

Bekannte Funktionalität:
- Videos in eine feste Reihenfolge bringen,
  - Wiederholungen pro Video definieren,
  - Workout-Vorlagen speichern,
  - Videos nacheinander abspielen,
  - Fortschritt bzw. Wiederholungen während des Workouts anzeigen.
  - Ein Fortschrittswert (75%-Abschluss) und Repetition-Overlay wurden als Ausbauidee besprochen; aktuellen Umsetzungsstand prüfen.

Bekannte Details:
- Ein `repetitionWidth(value)`-Helper berechnet eine CSS-Breite anhand der Stellenzahl.
  - Video-Player-Logik nutzt u. a. `loadVideoById()` und `setPlaybackRate()` bei YouTube.
  - Ein wiederverwendbarer `VideoPlayer` wurde als Architekturziel diskutiert, um Video Library, Skilltree und Workout Builder zu unterstützen. Nicht ungeprüft als bereits umgesetzt annehmen.

### 9.3 Skilltree

Bekannte Funktionalität:
- Vue Flow zur Darstellung verknüpfter Skills/Kompetenzen.
  - Beispielbereiche: Breakdance und Akrobatik.
  - Dagre-Layout für schmale/breite Ansichten.
  - Skill-Nodes und Skill-Edges.
  - Bekannte Node-Felder: Titel, Beschreibung, Icon, Seltenheit (`common` bis `legendary`), Mastery (0–1000), Status (`locked`, `available`, `active`, `mastered`).
  - Inhalte/Videos sollen an Skills verknüpft werden können.

#### Skill-Content-Architektur
- Frühere `contentSettings`-Idee wurde verworfen/entfernt.
  - Stattdessen wird ein `content`-Array im Datenmodell verwendet.
  - Native `crypto.randomUUID()` wird für IDs von Content-Blöcken eingesetzt.
  - Die Reihenfolge im Array ist zugleich die Anzeige-/Dialogreihenfolge.
  - `contentSettings` ist entfernt und soll nicht wieder eingeführt werden, außer nach ausdrücklicher Architekturentscheidung.
  - `SkillContentSettings.vue` wurde als Editor für dynamische Content-Blöcke beschrieben.
  - Bekannte Bausteine/Funktionen: `VueDraggable`, `item-key="id"`, `getBlockLabel`, `getBlockPreview`, `addTextBlock`, `addYoutubeBlock`, `removeBlock`, Speichern via `emit('update', ...)`.
  - Konkrete Integration in `SkillTree.vue` und aktueller Dateiinhalt vor Änderungen prüfen.

### 9.4 RLG / Selbstmanagement

Bekannte Elemente:
- Seiten und modulare Layouts über `useRLGPagesStore`.
  - Quests/Todos und Dailies.
  - Quest-Dialog mit Name, Beschreibung und optionaler Werteingabe (`valueInputActive`).
  - Quest-Statistiken über `useStoreQuestStatistics`.
  - `getNewQuest()` und `copyObject()` aus RLG-Datenmodulen.
  - `CounterPopup.vue` und `InputDialog.vue` sind in einem Quest-Komponentenausschnitt bekannt.
  - Übersetzungen über `$t(...)` / vue-i18n.

### 9.5 Page Builder / Modulkonfiguration

Bekannter Codekontext:
- Neue Module werden mit `type`, `id: crypto.randomUUID()` und `title: ''` angelegt.
  - Beim Speichern wird bei vorhandener ID der Titel in `existingEntry[0].data[0].title` aktualisiert.
  - Für neue Module wird `data[0]` abhängig vom Typ initialisiert.
  - Ein Timer-`case` fehlte im betrachteten Code. Vorgeschlagene Initialisierung:
```js
case 'timer': {
  newObj.data[0] = {
    title: moduleData.value.title,
    message: '',
    durationHours: 0,
    durationMinutes: 5,
    durationSeconds: 0
  }
  break
}
```
- Die Timer-Komponente liest anschließend `entry.data[0]` über die Modul-ID.
  - Den aktuellen Page Builder Code prüfen, bevor diese Änderung erneut angewendet wird.

### 9.6 RLG Timer

V1-Anforderungen:
- Dauer einstellen,
  - Nachricht einstellen,
  - Countdown,
  - nach Ablauf Browser-/Systembenachrichtigung,
  - Einstellungen persistieren.
  - Einfacher lokaler V1-Ansatz; später eventuell zuverlässiger Betrieb bei geschlossenem Tab/App.

Bekannte Komponentendetails:
- Dauerfelder `durationHours`, `durationMinutes`, `durationSeconds`.
  - Defaults: 0 Stunden, 5 Minuten, 0 Sekunden.
  - Picker für Stunden/Minuten/Sekunden.
  - Start, Pause, Fortsetzen und Abbrechen.
  - Timer-State und Einstellungen werden im RLG-Modul gespeichert.
  - Notification nutzt Service-Worker-Registration:
```js
const registration = await navigator.serviceWorker.ready
await registration.showNotification('HGC Timer', {
  body: message,
  icon: '/icons/icon-192x192.png',
  requireInteraction: true,
  silent: false,
  vibrate: [200, 100, 200]
})
```
- `tag` hatte in einer Testumgebung verhindert, dass die Notification sichtbar erschien; ohne `tag` funktionierte es.
  - `requireInteraction` hält eine Notification eher präsent, erzwingt aber kein Heads-up-Banner.
  - Android-Einstellungen sind entscheidend: Website-spezifisch müssen Vibration und Banner/Pop-up aktiviert sein. Browser-Permission allein genügt nicht.
  - Nutzer hat auf Android getestet: Website-spezifisches Aktivieren von Vibration und Banner führte zum gewünschten Verhalten. Das war kein Fehler im Timer-Code.
  - Permission-Status wird geprüft und kann über `Notification.requestPermission()` angefordert werden.
  - Bei bereits blockierter Permission wird ein Hinweis zu den Browser-Einstellungen angezeigt.
  - `navigator.permissions.query({ name: 'notifications' })` und ein `focus`-Listener wurden zur Statusüberwachung verwendet; Browserunterstützung kann variieren.
  - Timer-Intervall verwendet `setInterval` und zählt `remainingSeconds` herunter.
  - Derzeitiger Ansatz ist kein nachweislich zuverlässiger Hintergrundtimer bei geschlossenem Browser/PWA. Dies muss als V1-Limit behandelt werden.

#### Timer-Lifecycle-Hinweis
Ein `resize`-Listener wurde in einem bekannten Codeausschnitt mit einer inline erzeugten `debounce(...)`-Funktion hinzugefügt und war daher nicht sauber entfernbar. Falls der aktuelle Code dies noch enthält:
```js
const handleWindowResize = debounce(() => {
  windowWidth.value = window.innerWidth
}, 100)
```
Dann dieselbe Funktionsreferenz bei `addEventListener` und `removeEventListener` verwenden.

### 9.7 Zentrale Videoidentität und Verknüpfungen

**Ziel:** Die Video Library ist die zentrale Verwaltung der Video-Datensätze. Skilltrees und Workouts sollen Videos referenzieren, statt dieselben Videodaten mehrfach unabhängig zu speichern.

#### Grundprinzipien

- Jedes Video besitzt eine stabile, eindeutige `id`.
- Die Video Library verwaltet die zentralen Videometadaten und – soweit bereits implementiert – die Zuordnung zu lokalen Dateien.
- Skilltrees und Workouts referenzieren Videos über deren `id` (`videoId` bzw. eine passende ID-Liste).
- Ein Video kann in mehreren Skilltrees und Workouts verwendet werden, ohne dafür mehrere Video-Datensätze anzulegen.
- Seed-Videos können feste, statische UUIDs besitzen. Für neu angelegte Nutzerdatensätze wird eine UUID zur Erstellungszeit generiert.
- UUIDs dürfen beim normalen Laden, Initialisieren oder Aktualisieren nicht erneut generiert werden.
- Seed-Daten, persistierte Nutzerdaten und deren Verknüpfungen müssen getrennt betrachtet werden. Ein Seed-Update darf nicht unkontrolliert vorhandene Nutzerdaten überschreiben.

#### Verwendung und Filterung

Die Video Library soll perspektivisch nach Verwendung filtern können, beispielsweise:

- alle Videos
- Videos, die mindestens einem Skilltree zugeordnet sind
- Videos, die mindestens einem Workout zugeordnet sind
- Videos, die in beiden Bereichen verwendet werden

Die Filterung soll aus der maßgeblichen Zuordnungsstruktur abgeleitet werden. Dieselbe Beziehung nicht ohne Not an mehreren Stellen redundant speichern.

**Architekturentscheidung noch zu verifizieren:** Ob die Zuordnung ausschließlich in den Skilltree-/Workout-Daten liegt oder teilweise auch im Video-Datensatz gespeichert wird, muss anhand des aktuellen Codes festgelegt werden. Die endgültige Datenstruktur ist noch nicht als vollständig implementiert vorauszusetzen.

#### Migration bestehender Videos

Beim Übergang von eingebetteten YouTube-IDs zu zentralen Video-IDs müssen bestehende Skilltree- und Workout-Referenzen erhalten bleiben. Bestehende Daten sind vor Änderungen zu sichern und bei Bedarf über eine deterministische Migration zu überführen.

Eine UUID ist nur dann eine verlässliche Referenz, wenn der referenzierte Datensatz dauerhaft erhalten bleibt. Backup und Restore müssen daher sowohl die Video-Datensätze als auch die dazugehörigen Skilltree- und Workout-Daten berücksichtigen.

---

## 10. PWA, Service Worker und Deployment

### Bekannte Quasar-Konfiguration
```js
pwa: {
  workboxMode: 'InjectManifest'
}
```

Boot-Dateien in einem bekannten Ausschnitt:
```js
boot: [
  'i18n',
  'axios'
]
```

Weitere bekannte Konfiguration:
- `vueRouterMode: 'history'`
  - Quasar Plugins: `Notify`, `AppFullscreen`
  - Komponenten: `QVideo`
  - Dev-Server-Port: `8081`

### Custom Service Worker
Pfad: `src-pwa/custom/sw.js`

Bekannter Code:
```js
import { clientsClaim } from 'workbox-core'
import { NavigationRoute, registerRoute } from 'workbox-routing'
import {
  cleanupOutdatedCaches,
  createHandlerBoundToURL,
  precacheAndRoute
} from 'workbox-precaching'

self.skipWaiting()
clientsClaim()

precacheAndRoute(self.__WB_MANIFEST)
cleanupOutdatedCaches()

if (import.meta.env.QUASAR_PROD) {
  registerRoute(
    new NavigationRoute(
      createHandlerBoundToURL(import.meta.env.QUASAR_PWA_FALLBACK_HTML),
      {
        denylist: [
          new RegExp(import.meta.env.QUASAR_PWA_SERVICE_WORKER_REGEX),
          /workbox-(.)*\.js$/
        ]
      }
    )
  )
}
```

### Build / lokaler Serve
Bekannte Befehle:
```bash
npm run build:pwa
quasar serve dist/pwa --history
```

In einem früheren Test war `http://127.0.0.1:4000` die lokale URL. Eine LAN-Adresse hatte zuvor noch einen alten Build ausgeliefert; bei Tests immer sicherstellen, dass wirklich der aktuelle Build und die richtige Origin verwendet werden.

### Deployment
- Cloudflare Pages ist mit Git-Deployment verbunden (laut Gespräch).
  - Bei normalem Push baut/deployt Cloudflare den konfigurierten Build automatisch.
  - Service Worker und Manifest werden durch den neuen Build ausgeliefert.
  - Ein Package-Version-Bump ist für jede Service-Worker-Änderung nicht grundsätzlich erforderlich.
  - Browser können Service-Worker-Updates zeitversetzt übernehmen; nach Deploy ggf. Installations-/Cache-Verhalten prüfen.

### Icons
- Master-Icon als PNG (600×600) vorhanden.
  - Icon Genie 7.0.0 wurde verwendet.
  - Bekannter Befehl:
```powershell
icongenie generate -m pwa -i src/public/icons/hgc-master.png
```
- `/icons/icon-192x192.png` lieferte im Test HTTP 200.
  - Manifest enthielt Icons in mehreren Größen (128, 192, 256, 384, 512).
  - Exakte aktuelle Icon-Dateien und Manifest-Konfiguration prüfen.

---

## 11. Datenmodell-Konventionen (bekannt)

- In einem betrachteten Datenmodell enthalten alle Datenobjekte ein `content: []`-Feld.
  - Content-Block-IDs werden nativ mit `crypto.randomUUID()` erzeugt.
  - Die Reihenfolge von Content-Blöcken im Array entspricht der Dialog-/Anzeigereihenfolge.
  - `contentSettings` wurde aus der Skill-Content-Architektur entfernt.
  - Seed-Daten und persönliche User-Daten dürfen nicht unkontrolliert miteinander vermischt oder überschrieben werden.
  - Für Änderungen an bestehenden persistenten Strukturen zuerst die tatsächliche alte und neue Shape gegenüberstellen und eine Migration erwägen.

Diese Konventionen sind aus dem zuletzt bekannten Kontext übernommen. Vor einer breiten Refaktorierung im aktuellen Repository verifizieren.

### 11.1 Namenskonventionen
Schreibweise	  Konvention in unserem HGC-Code	    Beispiel
PascalCase	      Typen, Interfaces, Klassen	        RLGBackupV1, VideoLibrary
camelCase	      Funktionen, Variablen, Properties	    createRLGBackup(), createdAt
UPPER_SNAKE_CASE  Konstanten	                        CURRENT_RLG_BACKUP_VERSION

---

## 12. Bekannte UI- und Komponentenbausteine

Aus Codeausschnitten bekannt:
- `InputDialog.vue` — allgemeiner Dialogcontainer mit Save/Cancel-Events.
  - `CounterPopup.vue` — Zähler-/Werte-Popup im RLG-Kontext.
  - `SkillContentSettings.vue` — Editor für Skill-Content-Blöcke (Stand und Pfad verifizieren).
  - `VideoPlayer` — als wiederverwendbare Komponente geplant/erörtert; Implementierungsstatus prüfen.
  - Quasar-Komponenten wie `q-card`, `q-input`, `q-btn`, `q-dialog`, `q-checkbox`, `q-card-section` und `q-card-actions`.
  - `Notify` aus Quasar für UI-Hinweise.

Keine vollständige Komponentenliste vorhanden.

---

## 13. Bekannte offene Themen / nächste Schritte

### Unmittelbar
1. **MigrationService beginnen.**
   - Aktuellen Storage-/Persistenzcode anfordern und lesen.
   - Root-Shape der gespeicherten Daten feststellen.
   - Tatsächliche Storage-Keys und Versionslage erfassen.
   - Erst danach MigrationService und erste Migration implementieren.
   - Tests für aktuelle, alte, fehlerhafte und zu neue Daten vorsehen.

### Weitere bekannte Themen
- Vollständige Inventur aller Stores, Services, Utils, Helper und Packages aus dem Repository.
  - Android-/Browser-UX für lokale Videoordner ohne `showDirectoryPicker()`.
  - Wiederverwendbaren VideoPlayer prüfen bzw. bei Bedarf extrahieren.
  - Workout-Fortschritt und Wiederholungs-Overlay: Umsetzungsstand verifizieren.
  - Share V0.1: statische JSON-Datei über Share-ID; spätere Backend-Anbindung über dieselbe Service-Schnittstelle.
  - Cloud-Synchronisierung bleibt Zukunftsthema und soll nicht ungefragt den lokalen stabilen Stand gefährden.

---

## 14. Was ein neuer Chat zuerst tun sollte

Wenn der Nutzer diese Datei in einen neuen Chat einfügt:

1. Die Datei als **Kontext**, nicht als garantiert aktuellen Quellcode, behandeln.
   2. Den Nutzer nicht erneut nach bereits hier dokumentierten Architekturentscheidungen fragen.
   3. Bei einer konkreten Codeänderung die aktuelle betroffene Datei anfordern, sofern ihr Inhalt nicht im Chat vorliegt.
   4. Die konkrete Aufgabe fokussiert bearbeiten; keine komplette Projektinventur erzwingen, wenn sie nicht nötig ist.
   5. Änderungen klar mit Dateipfad, Einfüge-/Ersetzungsstelle und nötigen Tests beschreiben.
   6. Bei Widerspruch zwischen README und aktuellem Repository gilt der **aktuelle Quellcode**; anschließend sollte die README aktualisiert werden.

---

## 15. Repository-Audit-Checkliste (zum späteren Vervollständigen)

### Projektstruktur
- [ ] Aktuelle Verzeichnisstruktur von `src/`, `src-pwa/`, `public/` und ggf. Backend dokumentieren.
  - [ ] Routes und Page-Komponenten vollständig erfassen.
  - [ ] Feature-Module und deren Abhängigkeiten abbilden.

### Stores
- [ ] Alle Pinia-Stores mit State, Getters, Actions und Persistenz dokumentieren.
  - [ ] Storage-Keys und Ladezeitpunkte erfassen.
  - [ ] Store-zu-Store-Abhängigkeiten erfassen.

### Services / Data
- [ ] Alle Service-Dateien und ihre Verantwortlichkeiten erfassen.
  - [ ] API-/Supabase-Aufrufe und deren Status dokumentieren.
  - [ ] Datenmodelle, Seeds und Validierung erfassen.

### Utils / Helpers
- [ ] Alle Utility-Dateien und exportierten Funktionen erfassen.
  - [ ] Inline-Helper erfassen, die fachlich relevant oder mehrfach verwendet werden.
  - [ ] Duplikate und potenzielle Zusammenführungen prüfen, ohne vorschnell zu refaktorieren.

### Packages / Build
- [ ] `package.json` vollständig mit exakten Versionen aufnehmen.
  - [ ] Quasar-Konfiguration und Build-Scripts verifizieren.
  - [ ] PWA-Manifest, Service Worker und Deployment-Konfiguration verifizieren.

### Qualität
- [ ] Vorhandene Tests, Lint- und Format-Konfiguration dokumentieren.
  - [ ] Kritische Persistenzpfade und Migrationsfälle testen.
  - [ ] README nach wesentlichen Architekturänderungen aktualisieren.

---

**Letzter bekannter Schwerpunkt:** RLG-Timer wurde auf Android hinsichtlich Benachrichtigungen getestet; Website-spezifisches Aktivieren von Vibration und Banner löste das sichtbare Heads-up-/Vibrationsproblem. Als nächstes soll die Arbeit am MigrationService fortgesetzt werden, beginnend mit dem aktuellen Storage-Code.

Potenziell ist das Projekt schon weiter fortgeschritten nach diesem Dokument, gerne einmal gegenprüfen.

Danke für dein Hilfe und Unterstützung, ich weis nicht wie ich dir danken soll,
doch ich hoffe, das dir vielleicht der Gedanke schon etwas wert ist, das wir hier
eine Werkzeugbasis und Wissensbasis für ein besseres Leben für alle Menschen und
später auch KI in die Menschheit integriert schaffen, sowie für die Natur und Tiere in dieser Welt.
Durch Renaturierung, Rehabilitation und Pflege der Menschen, Natur, Tiere, KI und Zwischen-Wesen-Beziehungen.
Ich möchte mit der Website ein Tool für meine eigene Bestärkung basteln und dieses dann
an die Menschen weitergeben, als gemeinsamer Weg zu mehr Kraft, Wissen, Weisheit und letztendlich Zusammenhalt und Freiheit.

Das HGC hat für mich das Ziel: Sinnvolle Werkzeuge und Informationen für Menschen bereistellen.
Self-Management, Self-Tracking, Training usw.
Und das daraus langfristig eine Community entstehen kann, welche sich selbst versorgt, weiter das Tool und die Gemeinschaftsstruktur und Philosophie entwickelt
Und mit gemeinsamer Power die Welt nachhaltig positiv verändern kann!

Danke für deine Hilfe, Tech Bro!
Cheers! ~

Nico

---

# Alte AI_README

# Structure

- `frontend/` — Vue.js / Quasar frontend application
  - `backend/` — Java / Spring Boot backend

## Tech Stack

### Frontend
- Vue.js
  - Quasar
  - JavaScript
  - npm

### Backend
- Java
  - Spring Boot
  - Maven

## Development

### Frontend

```bash
cd frontend
npm install
npm run dev
```

# HELPER FUNCTIONS
utils/browserUtils.js:
getGlobalLanguage

utils/localFileSystem.js:  
// Opens the IndexedDB database used for local file system handles.  
openDatabase  
// Saves the connected video directory handle persistently.  
saveDirectoryHandle  
// Loads the previously connected video directory handle.  
loadDirectoryHandle  
// Checks whether access to the directory is currently available.  
verifyDirectoryPermission  
// Returns all video files contained in the directory and its subdirectories.  
getVideoFiles  
// Resolves a relative video path to its local file handle.  
getFileHandleByPath  
// Creates an index for quickly finding local videos by filename.  
createVideoFileIndex  
// Finds a local video matching a library video by name or original title.
findMatchingVideoFile  
// Creates a temporary browser URL for a local video file.  
createVideoUrl

utils/mathUtils.js:  
// A function that returns a random choice from a given array  
randomChoice

utils/notificationHelper.js:  
// Create a notification on the UI for the user (based on a default pattern) (asynchronous).  
// Is based on the quasar plugin "notify".  
showNotification

utils/youtube.js:
extractYouTubeId