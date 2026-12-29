/**
 * Bonus-Charakter-XP aus Feuer-Multiplikator-Snapshots an Check-Markern.
 *
 * Die Basis-Charakter-XP wird aus den Statistik-Einträgen abgeleitet; der
 * Feuer-Bonus liegt als Snapshot (`characterXpBonus`) am Commit-Marker, damit
 * Undo/Uncheck ihn automatisch mitentfernt und spätere Änderungen den
 * damaligen Multiplikator nicht rückwirkend verändern.
 */

export function entryCharacterXpBonus(entry) {
  if (!entry || entry.type !== 'video' || !Array.isArray(entry.checks)) {
    return 0
  }

  return entry.checks.reduce((sum, check) => {
    const bonus = Math.max(0, Math.round(Number(check?.characterXpBonus) || 0))

    return sum + bonus
  }, 0)
}
