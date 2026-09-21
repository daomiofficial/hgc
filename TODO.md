# HGC – TODO

## Important Notes

- Workout Builder needs *instructional dialog*:
- Idea: Build Workout Playlist & Save Templates (+ use your own videos)
- lock button = lock/unlock playlist
- added videos are saved in cache (deleted when cache deleted)
- "connect folder" - chrome/edge -> uses direct connection
- "connect folder" - brave/safari/ecosia -> uses file upload (needs to be repeated)

# Roadmap
> - [ ] Build "Video Library" Page  
>> 06.09.2026
>>  - [X] create initial video library page
>>  - [X] implement simple video player for YouTube
>>  - [X] sort options (Bit/Short/Video, Kategorie, Suchoption)
>>  - [X] updated homepage & drawer
>
>> 07.09.2026
>>  - [X] add "dance" and "qi gong" to "categories"
>>  - [X] create statistics section (per day → set of workouts)
>>  - [X] make statistics draggable (+ lock/unlock)
>>  - [X] create storeWorkoutStatistics.js
>>  - [X] add delete & add text entry to statistics
>>  - [X] add "track" button to videoLibrary entries → adds to statistics
>
>> 14.09.2026
>>  - [X] initialize backend & test API call
>
>> 16.09.2026
>>  - [X] mobile: fullscreen auto rotate
>>  - [X] mobile/UI/UX design update & clean up
>>  - [X] deploy website as PWA for offline capabilities
>>  - [X] fix statistics frontend (cache)
>>  - [X] count ended videos in builder to statistics
>>  - [X] added +/- to statistic entries
>
>> 18.09.2026
>>  - [X] compressed video library seed data titles / descriptions
>
>> 20.09.2026
>>  - [X] initial commit of functional skilltree page with vue flow! :) (using static data)
>>  - [X] Added toolbar too skilltree for switching skilltrees, added reorder, added designs
>
>> 21.09.2026
>>  - [X] Integration of RLG into HGC !!! <3 LET'S GOOOO!
>>  - [X] Fixed layout, css, references, etc. for RLG in HGC
>   - 

Bugfixes
   - [ ] arrow keys left and right during video (activate youtube UI?)
   - [ ] track video (even when not "ended", what logic to use? last 80% of video?)
   - [ ] think up strategy for persistence (when seed data changes -> i need to delete cache to show it, persistence gone) maybe button (add new seed)

DAILIES MODULE REWORK:
🧭 Dailies – TODO

Phase 1 – Persistente Daten

Daily-Daten von statischer Woche auf datumsbasierte Historie umstellen
Erfüllung pro Tag dauerhaft speichern
Alte Wochen bleiben erhalten
Kein manueller Wochen-Reset mehr
Daily/Weekly-Frequenz als Eigenschaft der Quest definieren

Phase 2 – Weekly View

Aktuelle Woche anzeigen
← → Navigation zwischen Kalenderwochen
„Heute“-Button zum Zurückspringen
kurze Slide-Animation beim Wochenwechsel
aktuellen Tag hervorheben

Phase 3 – Monthly View

Umschalter: Weekly / Monthly / Yearly
Monatsansicht
Monatsnavigation ← →
erste Heatmap-/Intensitätsdarstellung

Phase 4 – Yearly Statistics

Jahresansicht als Statistik
GitHub-artige Heatmap
Intensität = Erfüllungsgrad
Basisstatistiken: Erfüllung, aktive Tage, Streak etc.

Später

quantitative Dailies sinnvoll auswerten
Weeklies / Monthly / Yearly Targets
Trends und Zusammenhänge
schönere Analytics/Visualisierungen


OTHER PROJECT POINTS:
   - [ ] create local folder with videos
   - [ ] implement "connect folder" with chrome/edge
   - [ ] test with chrome (most important step)

   - [ ] implement "upload folder" for brave/safari/ecosia
   - [ ] test handling
   - [ ] create user info (corner popup or sth.)

   - [ ] capacitor app
   - [ ] implement "connect folder" with capacitor
   - [ ] "arcane" design option for skill tree "futuristic" nennen (arcane anlegen = solid corners)
   - [ ] skilltree background design settings: Simple: komplett clean , Fantasy: dezentes Raster/Punkte , Arcane: sehr feines magisches Grid , Arcane Glow: Grid + Glow


remember: supabase "anon" user grant unrestricted acess to DB zurücknehmen nach implementation auth users
next:
   - [ ] test backend persistence
   - [ ] add simple auth (login) -> 1 data set per user
   - [ ] versioning of changes for backend (sync-logic)
   - [ ] offline-persistence -> pending changes sync logic
   - [ ] sync-conflict UX dialog
   - [ ] add +/- to statistics
   - [ ] add statistics tracking for workout builder (ended)
   - [ ] add backend OR export/import to statistics tracking, for persistence

   - [ ] make fullscreen btn appear and disappear like controls
   - [ ] mobile: make wrapper full width for maximum space
   - [ ] add "ascending/descending" to sort option
   - [ ] YouTube Playlist Import
   - [ ] pull "categories", "options" and such, from a central point (store or sth.)
   - [ ] add "description" (e.g.: down dog, cat cow, etc.) and "creator" (headspace) fields
   - [ ] add thumbnails to video library

 >  - [ ] local files integration
 >>  - [ ] simple video player for local on video library (corner?)
 >>  - [ ] "+" Button "Add" with Dialog Options: YouTube Video, YouTube Playlist, Local Library
 >>  - [ ] Local Video / Library Import
 >>  - [ ] Sort options (YouTube/Lokal)
 >>  - [ ] Label for Local Files/YouTube (q-label)