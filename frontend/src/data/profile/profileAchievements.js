/**
 * -------------------------------------------------------------------------
 * Charakter-Profil – Erfolge
 *
 * Reine Demo-Bibliothek: Jeder Erfolg hängt an einer Metrik aus
 * `useCharacterStats`. `target` ist die Schwelle, ab der der Erfolg offen
 * ist. Es werden keine zusätzlichen Daten gespeichert – der Fortschritt
 * wird immer aus den echten Stores berechnet.
 * -------------------------------------------------------------------------
 */

export const PROFILE_ACHIEVEMENTS = [
  {
    id: 'first-steps',
    title: 'Erste Schritte',
    description: 'An einem Tag aktiv gewesen.',
    icon: 'mdi-foot-print',
    metric: 'activeDays',
    target: 1,
    unit: 'Tage'
  },
  {
    id: 'quest-collector',
    title: 'Quest-Sammler',
    description: '25 Quests erledigt.',
    icon: 'mdi-check-decagram-outline',
    metric: 'quests',
    target: 25,
    unit: 'Quests'
  },
  {
    id: 'momentum',
    title: 'Dranbleiber',
    description: 'An 10 Tagen aktiv gewesen.',
    icon: 'mdi-calendar-check-outline',
    metric: 'activeDays',
    target: 10,
    unit: 'Tage'
  },
  {
    id: 'iron-body',
    title: 'Eisenkörper',
    description: '500 Skill-Reps gesammelt.',
    icon: 'mdi-dumbbell',
    metric: 'reps',
    target: 500,
    unit: 'Reps'
  },
  {
    id: 'skill-smith',
    title: 'Skill-Schmied',
    description: 'Den ersten Skill gemeistert.',
    icon: 'mdi-star-four-points-outline',
    metric: 'masteredSkills',
    target: 1,
    unit: 'Skills'
  },
  {
    id: 'tree-gardener',
    title: 'Baumgärtner',
    description: 'Fünf Skills gemeistert.',
    icon: 'mdi-tree-outline',
    metric: 'masteredSkills',
    target: 5,
    unit: 'Skills'
  },
  {
    id: 'training-hour',
    title: 'Eine Stunde für dich',
    description: '60 Minuten Training gesammelt.',
    icon: 'mdi-timer-sand',
    metric: 'trainingMinutes',
    target: 60,
    unit: 'Minuten'
  },
  {
    id: 'nutrition-aware',
    title: 'Bewusst gegessen',
    description: 'An 7 Tagen Ernährung getrackt.',
    icon: 'mdi-food-apple-outline',
    metric: 'nutritionDays',
    target: 7,
    unit: 'Tage'
  }
]
