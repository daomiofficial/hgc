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
setLocalDataToBrowser
setBrowserDataToLocal
getGlobalLanguage
getLocalStorage
setLocalStorage
setLocalStores
setLocalStoresDefaultValues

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