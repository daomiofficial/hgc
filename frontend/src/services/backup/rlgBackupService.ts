import type {
  RLGBackup,
  RLGBackupSettings,
} from '@/types/rlgBackup'

import {RLG_BACKUP_FORMAT} from '@/types/rlgBackup'

import {validateRLGBackupV1} from '@/services/backup/rlgBackupValidation'

interface RLGPagesSource {
  moduleLayout: unknown[]
}

interface RLGSettingsSource {
  settings: RLGBackupSettings
}

/**
 * Erstellt einen Snapshot der RLG-Daten.
 * Verändert weder die Stores noch deren gespeicherte Daten.
 */
export function createRLGBackup(
  pagesStore: RLGPagesSource,
  settingsStore: RLGSettingsSource,
): RLGBackup {
  return {
    format: RLG_BACKUP_FORMAT,
    version: 1,
    createdAt: new Date().toISOString(),
    sections: {
      pages: structuredClone(
        JSON.parse(JSON.stringify(pagesStore.moduleLayout)),
      ),
      settings: {
        mainHeaderActive: settingsStore.settings.mainHeaderActive,
        dense: settingsStore.settings.dense,
        moduleTitleSize: settingsStore.settings.moduleTitleSize,
        modulesDense: settingsStore.settings.modulesDense,
        tickerModuleDense: settingsStore.settings.tickerModuleDense,
      },
    },
  }
}

/**
 * Erstellt und validiert einen RLG-Backup-Snapshot.
 * Gibt ausschließlich validierte Daten zurück.
 */
export function createValidatedRLGBackup(
  pagesStore: RLGPagesSource,
  settingsStore: RLGSettingsSource,
): RLGBackup {
  const backup = createRLGBackup(pagesStore, settingsStore)
  const result = validateRLGBackupV1(backup)

  if (!result.success) {
    throw new Error(
      `RLG-Backup-Validierung fehlgeschlagen: ${
        result.error.issues
        .map(issue => `${issue.path.join('.')}: ${issue.message}`)
        .join('; ')
      }`,
    )
  }

  return result.data
}


/**
 * Exportiert ein validiertes RLG-Backup als JSON-Datei.
 */
export function downloadRLGBackup(
  pagesStore: RLGPagesSource,
  settingsStore: RLGSettingsSource,
): void {
  const backup = createValidatedRLGBackup(pagesStore, settingsStore)

  const json = JSON.stringify(backup, null, 2)
  const blob = new Blob([json], {
    type: 'application/json;charset=utf-8',
  })

  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')

  link.href = url
  link.download = 'hgc-rlg-backup-v1.json'
  link.style.display = 'none'

  document.body.appendChild(link)

  try {
    link.click()
  } finally {
    link.remove()

    // Dem Browser Zeit geben, den Download zu übernehmen.
    window.setTimeout(() => {
      URL.revokeObjectURL(url)
    }, 1000)
  }
}
