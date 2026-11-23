/**
 * -------------------------------------------------------------------------
 * Reward-Chips für Questline-Zusammenfassungen
 *
 * Wandelt das Delta aus `useQuestlineRewards()` in kompakte Chips für
 * Narrator-Footer und Storyline-Verlauf. Nur positive Werte erscheinen;
 * `level` zeigt nur echte Aufstiege, `triggers` (Trainingsart + Kategorie)
 * erscheinen als eigene Chips.
 * -------------------------------------------------------------------------
 */

function pointChip(key, icon, text, tone) {
  return {key, icon, text, tone}
}

const numberFormat = new Intl.NumberFormat('de-DE', {
  maximumFractionDigits: 2
})

/**
 * Dev-Aufschlüsselung: „Quelle: count × factor = xp" und Mastery je
 * Trainingsart/Kategorie. Leere Basis fällt auf den Gesamtwert zurück.
 */
export function buildQuestlineRewardBreakdown(delta) {
  if (!delta) {
    return {xp: [], mastery: []}
  }

  const xp = (delta.xpBreakdown ?? []).map(row => (
    `${row.label}: ${numberFormat.format(row.count)} × ` +
    `${numberFormat.format(row.factor)} = ${numberFormat.format(row.xp)} XP`
  ))

  const mastery = (delta.masteryBreakdown ?? []).map(row => (
    `${row.axis} · ${row.category}: +${numberFormat.format(row.mastery)} Mastery`
  ))

  if (xp.length === 0 && delta.xp > 0) {
    xp.push(`XP gesamt: +${numberFormat.format(delta.xp)}`)
  }

  if (mastery.length === 0 && delta.mastery > 0) {
    mastery.push(
      `Skill-Buchungen: +${numberFormat.format(delta.mastery)} Mastery`
    )
  }

  return {xp, mastery}
}

export function buildQuestlineRewardChips(delta) {
  if (!delta) {
    return []
  }

  const chips = []

  if (delta.xp > 0) {
    chips.push(pointChip('xp', 'mdi-star-four-points', `+${delta.xp} XP`, 'xp'))
  }

  if (delta.mastery > 0) {
    chips.push(
      pointChip('mastery', 'mdi-dumbbell', `+${delta.mastery} Mastery`, 'mastery')
    )
  }

  if (delta.skillXp > 0) {
    chips.push(
      pointChip('skill-xp', 'mdi-brain', `+${delta.skillXp} Skill-XP`, 'skill')
    )
  }

  if (delta.levelTo > delta.levelFrom) {
    chips.push(
      pointChip(
        'level',
        'mdi-arrow-up-bold',
        `Level ${delta.levelFrom} → ${delta.levelTo}`,
        'level'
      )
    )
  }

  for (const trigger of delta.triggers ?? []) {
    chips.push({
      key: `trigger-${trigger.key}`,
      tone: 'trigger',
      icon: 'mdi-tag-outline',
      text: `${trigger.axis} · ${trigger.category} +${trigger.points}`
    })
  }

  if (delta.reps > 0) {
    chips.push(pointChip('reps', 'mdi-repeat', `+${delta.reps} Reps`, 'reps'))
  }

  if (delta.minutes > 0) {
    chips.push(
      pointChip('minutes', 'mdi-timer-outline', `+${delta.minutes} Min`, 'minutes')
    )
  }

  if (delta.foodEntries > 0) {
    chips.push(
      pointChip('food', 'mdi-food-apple-outline', `+${delta.foodEntries} Lebensmittel`, 'food')
    )
  }

  if (delta.recipeEntries > 0) {
    chips.push(
      pointChip('recipes', 'mdi-silverware-fork-knife', `+${delta.recipeEntries} Rezepte`, 'food')
    )
  }

  if (delta.mastered > 0) {
    chips.push(
      pointChip('mastered', 'mdi-trophy-outline', `+${delta.mastered} gemeistert`, 'mastered')
    )
  }

  if (delta.points > 0) {
    chips.push(
      pointChip('points', 'mdi-hexagon-multiple-outline', `+${delta.points} Punkte`, 'points')
    )
  }

  if (delta.quests > 0) {
    chips.push(
      pointChip('quests', 'mdi-format-list-checks', `+${delta.quests} Quests`, 'quests')
    )
  }

  return chips
}
