
import type { RLGBackup } from '@/types/rlgBackup'
import { validateRLGBackupV1 } from '@/services/backup/rlgBackupValidation'

interface RLGPagesImportTarget {
  moduleLayout: unknown[]
  saveStore(): void | Promise<void>
}

interface RLGSettingsImportTarget {
  settings: RLGBackup['sections']['settings'] & {
    fullscreen: boolean
  }
  saveStore(): void | Promise<void>
  setFullscreen(): void
}

/**
 * Liest und validiert eine Backup-Datei,
 * ohne bestehende Daten zu verändern.
 */
export async function readRLGBackupFile(
  file: File,
): Promise<RLGBackup> {
  let input: unknown

  try {
    input = JSON.parse(await file.text())
  } catch {
    throw new Error('Die Datei enthält kein gültiges JSON.')
  }

  const result = validateRLGBackupV1(input)

  if (!result.success) {
    throw new Error(
      `Ungültiges RLG-Backup: ${
        result.error.issues
        .map(issue => `${issue.path.join('.')}: ${issue.message}`)
        .join('; ')
      }`,
    )
  }

  return result.data
}

/**
 * Stellt ein zuvor validiertes Backup wieder her.
 * Bei einem Fehler werden die bisherigen Daten bestmöglich
 * wiederhergestellt.
 */
export async function importRLGBackup(
  backup: RLGBackup,
  pagesStore: RLGPagesImportTarget,
  settingsStore: RLGSettingsImportTarget,
): Promise<void> {
  // Sicherheitskopien des aktuellen Zustands
  const oldPages = JSON.parse(
    JSON.stringify(pagesStore.moduleLayout),
  )

  const oldSettings = JSON.parse(
    JSON.stringify(settingsStore.settings),
  )

  const oldPageStorage = localStorage.getItem('rlg.page')
  const oldSettingsStorage = localStorage.getItem('rlg.settings')

  try {
    // Backup-Daten übernehmen
    pagesStore.moduleLayout = JSON.parse(
      JSON.stringify(backup.sections.pages),
    )

    Object.assign(
      settingsStore.settings,
      backup.sections.settings,
      { fullscreen: false },
    )

    // Persistieren
    await pagesStore.saveStore()
    await settingsStore.saveStore()
  } catch (error) {
    // Laufenden Zustand zurücksetzen
    pagesStore.moduleLayout = oldPages
    Object.assign(settingsStore.settings, oldSettings)

    // Persistierte Daten zurücksetzen
    try {
      if (oldPageStorage === null) {
        localStorage.removeItem('rlg.page')
      } else {
        localStorage.setItem('rlg.page', oldPageStorage)
      }

      if (oldSettingsStorage === null) {
        localStorage.removeItem('rlg.settings')
      } else {
        localStorage.setItem('rlg.settings', oldSettingsStorage)
      }
    } catch (rollbackError) {
      console.error(
        'Fehler beim Zurücksetzen der Backup-Daten:',
        rollbackError,
      )
    }

    throw error
  }

  // Tatsächlichen Vollbildmodus beenden
  settingsStore.setFullscreen()
}
