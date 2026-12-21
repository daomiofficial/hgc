/**
 * Liest reine Datei-Infos (Größe, Änderungs-/Erstellungszeit) aus einem
 * vorhandenen FileSystemFileHandle. Löst nie eine Berechtigungsabfrage aus;
 * der Aufrufer prüft die Berechtigung vorher ohne Prompt.
 */
import {fileSystemService} from '@/services/files/fileSystemService'

function firstFiniteNumber(...values) {
  for (const value of values) {
    if (value instanceof Date) {
      const time = value.getTime()

      if (Number.isFinite(time)) {
        return time
      }

      continue
    }

    if (value === null || value === undefined || value === '') {
      continue
    }

    const number = Number(value)

    if (Number.isFinite(number) && number > 0) {
      return number
    }
  }

  return null
}

export async function readFileInfo(handle) {
  if (!handle) {
    return null
  }

  try {
    const file = await fileSystemService.readFile(handle)

    if (!file) {
      return null
    }

    return {
      size: firstFiniteNumber(file.size),
      modifiedAt: firstFiniteNumber(file.lastModified),
      // Browser liefern eine Erstellungszeit nicht einheitlich – nur echte
      // vorhandene Werte übernehmen, sonst bleibt das Feld leer/ausgeblendet.
      createdAt: firstFiniteNumber(
        file.birthtimeMs,
        file.birthtime,
        file.creationTime,
        file.createdAt,
        file.created
      )
    }
  } catch {
    return null
  }
}
