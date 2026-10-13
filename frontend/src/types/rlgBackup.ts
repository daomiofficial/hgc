export const RLG_BACKUP_FORMAT = 'hgc-rlg-backup' as const

export const CURRENT_RLG_BACKUP_VERSION = 1 as const

/**
 * Äußerer Aufbau einer RLG-Backup-Datei.
 *
 * Die konkreten Daten innerhalb von sections werden später
 * durch eigene Typen und Zod-Schemas abgesichert.
 */

/**
 * RLG-Einstellungen, die im Backup gespeichert werden.
 * Der Vollbildmodus wird bewusst nicht wiederhergestellt.
 */
export interface RLGBackupSettings {
  mainHeaderActive: boolean
  dense: boolean
  moduleTitleSize: number
  modulesDense: boolean
  tickerModuleDense: boolean
}

/**
 * Backup-Format Version 1.
 */
export interface RLGBackupV1 {
  format: typeof RLG_BACKUP_FORMAT
  version: 1
  createdAt: string
  sections: {
    pages: unknown[]
    settings: RLGBackupSettings
  }
}

/**
 * Aktueller Backup-Typ.
 * Bei einer neuen Version wird dieser Alias angepasst.
 */
export type RLGBackup = RLGBackupV1
