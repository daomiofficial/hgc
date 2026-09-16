# HGC – TODO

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
>>  - [X] initialize backend & test API call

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
   - [ ] mobile: fullscreen auto rotate
   - [ ] mobile: make wrapper full width for maximum space
   - [ ] mobile: check design & clean up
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